"""Unit/negative controls for the baseline collector; no renderer required."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import campaign_b_baseline as b


class BaselineTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        b.git(self.repo, 'init', '-q')
        b.git(self.repo, 'config', 'user.name', 'ACE tests')
        b.git(self.repo, 'config', 'user.email', 'ace@example.invalid')
        (self.repo / 'a').write_text('original', encoding='utf-8')
        (self.repo / 'removed').write_text('old', encoding='utf-8')
        self.base = self.commit()
        (self.repo / 'a').write_text('modified', encoding='utf-8')
        (self.repo / 'removed').unlink()
        (self.repo / 'new').write_text('new', encoding='utf-8')
        self.head = self.commit()

    def commit(self):
        b.git(self.repo, 'add', '-A')
        b.git(self.repo, 'commit', '-qm', 'fixture')
        return b.git(self.repo, 'rev-parse', 'HEAD').decode().strip()

    def test_inventory_and_dirty_worktree(self):
        (self.repo / 'a').write_text('owner data', encoding='utf-8')
        self.assertEqual(b.delta(b.manifest(self.repo, self.base), b.manifest(self.repo, self.head)),
                         {'added': ['new'], 'removed': ['removed'], 'changed': ['a']})
        with b.worktree(self.repo, self.base) as path:
            self.assertEqual((path / 'a').read_text(), 'original')
        self.assertFalse(path.exists())
        self.assertEqual((self.repo / 'a').read_text(), 'owner data')
        self.assertEqual(b.git(self.repo, 'rev-parse', 'HEAD').decode().strip(), self.head)

    def test_reject_mutable_ref(self):
        with self.assertRaises(ValueError):
            b.revision(self.repo, 'HEAD')
        self.assertEqual(b.revision(self.repo, self.base), self.base)

    def test_reject_inside_repo_output(self):
        args = [sys.executable, b.__file__, '--repo', str(self.repo), '--baseline', self.base,
                '--candidate', self.head, '--out', str(self.repo / 'unsafe')]
        result = subprocess.run(args, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.repo / 'unsafe').exists())

    def test_report_does_not_claim_acceptance(self):
        out = self.root / 'evidence'
        args = [sys.executable, b.__file__, '--repo', str(self.repo), '--baseline', self.base,
                '--candidate', self.head, '--out', str(out)]
        subprocess.run(args, check=True)
        report = json.loads((out / 'report.json').read_text(encoding='utf-8'))
        self.assertEqual(report['qualification'], 'UNVERIFIED')
        self.assertEqual(report['merge_base'], self.base)
        self.assertEqual(report['baseline_capture']['tracked_files'], 2)
        self.assertNotEqual(subprocess.run(args, capture_output=True).returncode, 0)

    def test_mutations_are_not_normalized_away(self):
        original = {'exports': ['createCharacter'], 'contract': {'personActions': ['wave']},
                    'cases': [{'duration': 1, 'samples': [{'geometry': ['M0 0'], 'state': {'mouthOpen': 0}}]}]}
        for field in ('duration', 'geometry', 'state'):
            mutant = json.loads(json.dumps(original))
            if field == 'duration':
                mutant['cases'][0][field] = 2
            else:
                mutant['cases'][0]['samples'][0][field] = 'changed'
            self.assertFalse(b.compare_probe(original, mutant)['cases'])
        mutant = json.loads(json.dumps(original))
        mutant['contract']['personActions'] = []
        self.assertFalse(b.compare_probe(original, mutant)['contract'])

    def test_nonzero_and_timeout(self):
        for code in (0, 3):
            result = b.run(self.repo, [sys.executable, '-c', f'raise SystemExit({code})'], self.root / 'test.log', 5)
            self.assertEqual(result['status'], 'PASS' if code == 0 else 'FAIL')
        result = b.run(self.repo, [sys.executable, '-c', 'import time; time.sleep(2)'], self.root / 'timeout.log', 0.1)
        self.assertEqual(result['status'], 'UNVERIFIED')
        self.assertIsNone(result['exit'])

    def test_server_confines_reads(self):
        outside = self.root / 'secret'
        outside.write_text('private', encoding='utf-8')
        if os.name == 'posix':
            (self.repo / 'link').symlink_to(outside)
        with b.serve(self.repo) as url:
            with urllib.request.urlopen(url + '/a', timeout=2) as response:
                self.assertEqual(response.read(), b'modified')
            for path in ('/.git', '/link') if os.name == 'posix' else ('/.git',):
                with self.assertRaises(urllib.error.HTTPError) as error:
                    urllib.request.urlopen(url + path, timeout=2)
                self.assertEqual(error.exception.code, 403)

    def test_timeout_terminates_descendants(self):
        marker = self.root / 'orphan'
        child = 'import sys,time;from pathlib import Path;print("CHILD_STARTED",flush=True);time.sleep(1.5);Path(sys.argv[1]).touch()'
        parent = 'import subprocess,sys,time;subprocess.Popen([sys.executable,"-c",sys.argv[1],sys.argv[2]]);time.sleep(10)'
        log = self.root / 'tree.log'
        result = b.run(self.repo, [sys.executable, '-c', parent, child, str(marker)], log, 1.0)
        self.assertEqual(result['status'], 'UNVERIFIED')
        self.assertIn('CHILD_STARTED', log.read_text(encoding='utf-8'), 'child must actually start before cleanup can be proven')
        time.sleep(1.8)
        self.assertFalse(marker.exists(), 'timed-out command left a running descendant')


if __name__ == '__main__':
    unittest.main()
