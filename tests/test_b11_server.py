"""HTTP security, persistence and actual Node publication validator."""
import concurrent.futures
from contextlib import closing
import functools
import http.client
import http.server
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('ace_b11_server', ROOT / 'tools' / 'serve.py')
server_module = importlib.util.module_from_spec(spec)
with patch.object(sys, 'argv', ['serve.py']):
    spec.loader.exec_module(server_module)

class ServerTests(unittest.TestCase):
    def test_six_catalog_connections_survive_accept_delay(self):
        """Exercise the real socket queue while the serving thread is paused.

        Six connections model the browser's parallel Foundry catalog requests;
        this reproduces the Windows failure with the former five-entry queue.
        """
        expected = b'{"khuon":{"rong":46}}'
        (self.root / 'configs' / 'vet.json').write_bytes(expected)
        handler = functools.partial(server_module.H, directory=str(self.root))
        server = server_module.StudioServer(('127.0.0.1', 0), handler)
        connections, thread = [], None
        try:
            for _ in range(6):
                client = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=.5)
                connections.append(client)
                client.request('GET', self.url)
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            for client in connections:
                client.sock.settimeout(5)
                response = client.getresponse()
                self.assertEqual((response.status, response.read()), (200, expected))
        finally:
            for client in connections:
                client.close()
            if thread is not None:
                server.shutdown()
                thread.join()
            server.server_close()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / 'configs').mkdir()
        self.root_patch = patch.object(server_module, 'GOC', str(self.root))
        self.root_patch.start()
        self.addCleanup(self.root_patch.stop)
        handler = functools.partial(server_module.H, directory=str(self.root))
        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.stop)
        self.url = '/api/character/config/vet'
        self.config = {'faceShape': {'halfWidth': 48}}
        self.origin = 'http://127.0.0.1:' + str(self.server.server_port)

    def stop(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def request(self, method, path, body=None, headers=None):
        h = {'Content-Type':'application/json'} if body is not None else {}
        h.update(headers or {})
        if isinstance(body, dict):
            body = json.dumps(body).encode()
        with closing(http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=30)) as c:
            c.request(method, path, body=body, headers=h)
            response = c.getresponse()
            return response.status, dict(response.getheaders()), response.read()

    def test_legacy_read_save_rollback_and_conditional_writers(self):
        path = self.root / 'configs' / 'vet.json'
        old = b'{"khuon":{"rong":46}}'
        path.write_bytes(old)
        code, h, body = self.request('GET', self.url)
        self.assertEqual((code, body), (200, old))
        tag = h['ETag']
        def write(width):
            return self.request('POST', self.url, {'faceShape':{'halfWidth':width}}, {'If-Match':tag,'Origin':self.origin})[0]
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            self.assertEqual(sorted(pool.map(write,[48,50])),[200,412])
        self.assertEqual(path.with_suffix('.json.bak').read_bytes(),old)
        self.assertIn(json.loads(path.read_text())['faceShape']['halfWidth'],[48,50])
        self.assertEqual(self.request('GET',self.url)[2],path.read_bytes())
        self.assertEqual(self.request('POST',self.url,self.config,{'If-None-Match':'*'})[0],412)

    def test_reject_invalid_requests_without_writes(self):
        for body in [b'{"faceShape":{"halfWidth":1,"halfWidth":2}}', b'{"__proto__":{}}',
                     b'{"faceShape":{"halfWidth":NaN}}',b'{"faceShape":{"halfWidth":1e309}}',
                     b'{"faceShape":{"halfWidth":true}}',b'{"faceShape":{"unknown":4}}',
                     b'{"colors":{"skin":"<svg onload=alert(1)>"}}',b'{"unknown":{}}',b'[]',b'{']:
            with self.subTest(body=body):
                self.assertEqual(self.request('POST',self.url,body)[0],400)
        for headers in [{'Origin':'https://evil.invalid'},{'Host':'evil.invalid'},
                        {'Sec-Fetch-Site':'cross-site'}]:
            self.assertEqual(self.request('POST',self.url,self.config,headers)[0],403)
        self.assertEqual(self.request('POST',self.url,self.config,{'Content-Type':'text/plain'})[0],415)
        self.assertEqual(self.request('POST',self.url,b' '*200001)[0],413)
        self.assertEqual(self.request('POST','/api/character/config/../outside',self.config)[0],404)
        self.assertEqual(self.request('POST','/api/character/config/%2e%2e',self.config)[0],404)
        self.assertEqual(list((self.root/'configs').iterdir()),[])
        self.assertNotIn('Access-Control-Allow-Origin',self.request('OPTIONS',self.url)[1])

    def test_interrupted_replace_preserves_previous(self):
        path=self.root/'configs'/'vet.json'
        original=b'{"faceShape":{"halfWidth":46}}'
        path.write_bytes(original)
        real_replace=server_module.os.replace
        def fail_target(src,dst,**kwargs):
            if Path(dst).name=='vet.json':
                raise OSError('injected interrupted save')
            return real_replace(src,dst,**kwargs)
        with patch.object(server_module.os,'replace',side_effect=fail_target):
            self.assertEqual(self.request('POST',self.url,self.config)[0],500)
        self.assertEqual(path.read_bytes(),original)
        self.assertEqual(list((self.root/'configs').glob('.ace-*.tmp')),[])

    def test_symlink_confinement(self):
        outside=self.root/'outside.json'
        outside.write_bytes(b'unchanged')
        path=self.root/'configs'/'vet.json'
        try:
            path.symlink_to(outside)
        except (OSError,NotImplementedError):
            if sys.platform=='win32':
                self.skipTest('File symlink privilege unavailable; directory junction confinement is tested separately')
            raise
        self.assertEqual(self.request('POST',self.url,self.config)[0],403)
        self.assertEqual(outside.read_bytes(),b'unchanged')
        path.unlink()
        (self.root/'configs').rmdir()
        outside_dir=self.root/'outside'
        outside_dir.mkdir()
        (self.root/'configs').symlink_to(outside_dir,target_is_directory=True)
        self.assertEqual(self.request('POST',self.url,self.config)[0],403)
        self.assertEqual(list(outside_dir.iterdir()),[])

    @unittest.skipUnless(sys.platform == 'win32', 'NTFS junction boundary is Windows-specific')
    def test_junction_confinement_without_symlink_privilege(self):
        configs = self.root / 'configs'
        outside = self.root / 'outside'
        outside.mkdir()
        original = b'{"faceShape":{"halfWidth":46}}'
        (outside / 'vet.json').write_bytes(original)
        configs.rmdir()  # empty, synthetic test directory only
        subprocess.run(['cmd', '/c', 'mklink', '/J', str(configs), str(outside)],
                       check=True, capture_output=True)
        self.assertEqual(self.request('GET', self.url)[0], 403)
        self.assertEqual(self.request('POST', self.url, self.config)[0], 403)
        self.assertEqual((outside / 'vet.json').read_bytes(), original)
        self.assertEqual(sorted(p.name for p in outside.iterdir()), ['vet.json'])

    def test_actual_definition_validator_and_immutable_versions(self):
        for directory in ('foundry','runtime','characters','dist','vendor'):
            shutil.copytree(ROOT/directory,self.root/directory)
        d=json.loads((ROOT/'foundry'/'collections'/'b7-people.json').read_text(encoding='utf-8'))[0]
        d['characterId']='ace_local_security'
        d['displayName']='Security test'
        endpoint='/api/foundry/definitions/'+d['characterId']+'/'
        self.assertEqual(self.request('POST',endpoint+'2',dict(d,revision=2))[0],409)
        code,h,body=self.request('POST',endpoint+'1',d)
        self.assertEqual(code,201,body)
        self.assertEqual(self.request('POST',endpoint+'1',d)[0],409)
        stored=self.request('GET',endpoint+'1')[2]
        self.assertEqual(json.loads(stored)['characterId'],d['characterId'])
        next_d=json.loads(stored)
        next_d['revision']=2
        next_d['wardrobe']['outfitId']='hoodie'
        next_d.pop('assets')
        self.assertEqual(self.request('POST',endpoint+'2',next_d)[0],201)
        self.assertEqual(self.request('GET',endpoint+'1')[2],stored)
        bad=dict(next_d,revision=3,unexpected='script')
        self.assertEqual(self.request('POST',endpoint+'3',bad)[0],400)
        entries=json.loads(self.request('GET','/api/foundry/definitions')[2])['definitions']
        self.assertEqual([x['revision'] for x in entries],[1,2])
        self.assertEqual(json.loads(self.request('GET',endpoint+'2')[2])['visualFingerprint'],json.loads(stored)['visualFingerprint'])

if __name__=='__main__':
    unittest.main()
