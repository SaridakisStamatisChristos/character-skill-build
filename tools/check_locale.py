#!/usr/bin/env python3
"""B1 focused real-browser authoring test. Runs only in a disposable copy."""
import argparse
from contextlib import contextmanager
import functools
import http.server
import importlib.util
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import threading
import time
from urllib.parse import urlsplit

from chrome_run import Page45

ROOT = Path(__file__).resolve().parents[1]
READY = "!!document.querySelector('#nv svg') && !!document.querySelector('#bang .truot input[type=range]') && document.title.includes('Character Studio')"


class LocalPage(Page45):
    def load(self, scale=None):
        self.call('Network.enable')
        # Block all HTTPS, plus known former HTTP CDN endpoints. Also reject any
        # observed external HTTP request in the evidence inspection below.
        self.call('Network.setBlockedURLs', {'urls': ['https://*', '*://fonts.googleapis.com/*',
            '*://fonts.gstatic.com/*', '*://cdnjs.cloudflare.com/*']})
        super().load(scale)

    def js(self, expression):
        response = self.call('Runtime.evaluate', {'expression': expression, 'returnByValue': True, 'awaitPromise': True})
        if 'exceptionDetails' in response:
            raise RuntimeError(str(response['exceptionDetails']))
        return response.get('result', {}).get('value')


@contextmanager
def isolated_server():
    with tempfile.TemporaryDirectory(prefix='ace-b1-') as folder:
        root = Path(folder)
        for directory in ('runtime', 'characters', 'studio', 'vendor'):
            shutil.copytree(ROOT / directory, root / directory)
        (root / 'tools').mkdir()
        shutil.copy2(ROOT / 'tools' / 'serve.py', root / 'tools' / 'serve.py')
        (root / 'configs').mkdir()
        # A legacy internal-key config and an existing public pet config.
        (root / 'configs' / 'vet.json').write_text(json.dumps({'khuon': {'rong': 46}}), encoding='utf-8')
        (root / 'configs' / 'dog.json').write_text(json.dumps({'shape': {'headSize': 1}}), encoding='utf-8')
        spec = importlib.util.spec_from_file_location('ace_locale_server', root / 'tools' / 'serve.py')
        module = importlib.util.module_from_spec(spec)
        previous = sys.argv
        try:
            sys.argv = ['serve.py']
            spec.loader.exec_module(module)
        finally:
            sys.argv = previous
        faults = {'save': False, 'publication_gate': None}

        class Handler(module.H):
            def do_POST(self):
                gate = faults['publication_gate']
                if gate is not None and self.path.startswith('/api/foundry/definitions/'):
                    entered, release = gate
                    entered.set()
                    if not release.wait(10):
                        self._tra(504, {'error': 'publication test gate timed out'})
                        return
                if faults['save']:
                    self._tra(503, {'error': 'intentional B1 negative control'})
                else:
                    super().do_POST()

        with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(root))) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield root, faults, f'http://127.0.0.1:{server.server_port}'
            finally:
                if faults['publication_gate'] is not None:
                    faults['publication_gate'][1].set()
                server.shutdown()
                thread.join()


def wait(page, condition, timeout=20):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        if page.js(condition):
            return
        time.sleep(0.05)
    raise AssertionError('condition did not become true: ' + condition)


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', default=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chrome'))
    args = parser.parse_args()
    if not args.chrome:
        parser.error('specify --chrome or CHROME_BIN')
    completed = []
    with isolated_server() as (root, faults, origin):
        url = origin + '/studio/?nv=vet'
        with LocalPage(url, args.chrome, size=(1440, 900), wait_js=READY) as page:
            check(page.js("document.documentElement.lang === 'en' && document.title === 'Veterinarian — Character Studio'"), 'English default or title failed')
            check(page.js("document.querySelector('#chonNV option[value=vet]').textContent === 'Veterinarian'"), 'preset label/ID mismatch')
            check(page.js("document.querySelector('#hoanTac').getAttribute('aria-label') === 'Undo'"), 'undo accessibility label missing')
            slider = "document.querySelector('#bang [data-key=rong] input[type=range]')"
            check(page.js(f'Number({slider}.value) === 46'), 'legacy config did not restore face width')
            completed.append('open, English, accessible labels, legacy config')
            page.js(f"(() => {{const s={slider}; s.value='48'; s.dispatchEvent(new Event('input',{{bubbles:true}})); s.dispatchEvent(new Event('change',{{bubbles:true}})); return true;}})()")
            wait(page, "document.getElementById('trangThai').textContent === 'Unsaved'")
            page.js("document.getElementById('hoanTac').click()")
            wait(page, f'Number({slider}.value) === 46')
            page.js("document.getElementById('lamLai').click()")
            wait(page, f'Number({slider}.value) === 48')
            page.js("document.getElementById('datLai').click()")
            wait(page, f'Number({slider}.value) !== 48')
            page.js("document.getElementById('hoanTac').click()")
            wait(page, f'Number({slider}.value) === 48')
            completed.append('edit, undo, redo, reset, undo reset')
            # Long, non-English user text is never rewritten by localization.
            check(page.js("(() => {const e=document.getElementById('loi'); e.value='Καλημέρα 世界 '+ 'x'.repeat(500); document.getElementById('khucNhin').querySelector('[data-n=than]').click(); return e.value === 'Καλημέρα 世界 '+ 'x'.repeat(500);})()"), 'user speech changed')
            faults['save'] = True
            page.js("document.getElementById('luu').click()")
            wait(page, "document.getElementById('toast').textContent.includes('Could not save') && !document.getElementById('luu').disabled")
            check(json.loads((root / 'configs' / 'vet.json').read_text(encoding='utf-8')) == {'khuon': {'rong': 46}}, 'failed save altered persisted config')
            check(page.js("document.getElementById('trangThai').textContent === 'Unsaved'"), 'failed save lost draft')
            faults['save'] = False
            page.js("document.getElementById('luu').click()")
            wait(page, "document.getElementById('trangThai').textContent === 'Saved' && !document.getElementById('luu').disabled")
            saved = json.loads((root / 'configs' / 'vet.json').read_text(encoding='utf-8'))
            check(saved.get('faceShape', {}).get('halfWidth') == 48, 'save did not preserve public config contract')
            # Intercept just the download transport, not the editor's export code.
            exported = page.js("""(async () => {
              const create=URL.createObjectURL, revoke=URL.revokeObjectURL, click=HTMLAnchorElement.prototype.click;
              let blob, name;
              try {
                URL.createObjectURL=b=>{blob=b;return 'blob:ace-localization-test';};
                URL.revokeObjectURL=()=>{};
                HTMLAnchorElement.prototype.click=function(){name=this.download;};
                document.getElementById('taiJson').click();
                return {name,config:JSON.parse(await blob.text())};
              } finally {URL.createObjectURL=create;URL.revokeObjectURL=revoke;HTMLAnchorElement.prototype.click=click;}
            })()""")
            check(exported['name'] == 'vet.json' and exported['config'] == saved, 'export diverged from saved config')
            page.load()
            wait(page, f'Number({slider}.value) === 48')
            completed.append('failed save, successful save, export, reload, user speech')
            page.js("(() => {const e=document.getElementById('chonNV'); e.value='dog';e.dispatchEvent(new Event('change',{bubbles:true}));})()")
            wait(page, "document.title === 'Dog — Character Studio'")
            check(page.js("!!document.querySelector('#bang [data-key=headSize]')"), 'pet shape editor missing')
            check(page.js("Array.from(document.querySelectorAll('#dongTac button')).some(b=>b.textContent === 'Wag tail')"), 'pet action label missing')
            completed.append('pet preset selection and English action labels')
            # Runtime requests, including blocked requests, must stay inside the local origin.
            requests = [e.get('params', {}).get('request', {}).get('url', '') for e in page.tools.events
                        if e.get('method') == 'Network.requestWillBeSent']
            external = [u for u in requests if urlsplit(u).scheme in ('http', 'https') and not u.startswith(origin + '/')]
            check(bool(requests) and not external, 'unexpected network requests: ' + repr(external))
            completed.append('browser request audit')
    print(json.dumps({'status':'PASS','checks':completed,'scope':'focused B1 browser workflow; not OS-enforced offline or B0 render parity'}, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
