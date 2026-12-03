#!/usr/bin/env python3
"""Capture revision-scoped ACE baseline evidence without touching the working tree."""
import argparse
import hashlib
import json
import os
import platform
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PIN = '59e01db29626fd90a265a8d4b5b30b45a7c4f133'
HEAD = '8e4cfee8e416d79d740202bf0e1d7aa8225b4be3'
BUNDLES = ('dist/character.iife.js', 'dist/character.slim.js')


def git(root, *args):
    return subprocess.check_output(['git', '-C', str(root), *args], stderr=subprocess.PIPE)


def revision(root, value):
    if not re.fullmatch(r'[0-9a-f]{40}', value):
        raise ValueError('Specify an immutable 40-character commit SHA')
    return git(root, 'rev-parse', '--verify', value + '^{commit}').decode().strip()


def manifest(root, ref):
    files = {}
    for entry in git(root, 'ls-tree', '-r', '-z', ref).split(b'\0'):
        if not entry:
            continue
        meta, name = entry.split(b'\t', 1)
        mode, kind, oid = meta.decode('ascii').split()
        files[name.decode('utf-8')] = {'mode': mode, 'kind': kind, 'oid': oid}
    return files


def delta(old, new):
    return {'added': sorted(new.keys() - old.keys()), 'removed': sorted(old.keys() - new.keys()),
            'changed': sorted(k for k in old.keys() & new.keys() if old[k] != new[k])}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + '\n', encoding='utf-8')


@contextmanager
def worktree(root, ref):
    with tempfile.TemporaryDirectory(prefix='ace-b0-') as tmp:
        target = Path(tmp) / 'checkout'
        git(root, 'worktree', 'add', '--detach', str(target), ref)
        try:
            yield target
        finally:
            # This path was created by this invocation, never an existing owner checkout.
            git(root, 'worktree', 'remove', '--force', str(target))


@contextmanager
def serve(root):
    root = root.resolve()

    class ReadOnlyHandler(SimpleHTTPRequestHandler):
        def send_head(self):
            target = Path(self.translate_path(self.path)).resolve()
            if not target.is_relative_to(root) or '.git' in target.relative_to(root).parts:
                self.send_error(403, 'Outside the public probe workspace')
                return None
            return super().send_head()

    handler = partial(ReadOnlyHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()


def run(cwd, args, log, timeout):
    started = time.monotonic()
    result = {'argv': args, 'exit': None, 'status': 'UNVERIFIED'}
    with log.open('wb') as stream:
        try:
            with subprocess.Popen(args, cwd=cwd, stdout=stream, stderr=subprocess.STDOUT,
                                  start_new_session=(os.name == 'posix')) as proc:
                try:
                    code = proc.wait(timeout=timeout)
                except subprocess.TimeoutExpired:
                    # Stop only the process tree created by this command.
                    if os.name == 'posix':
                        try:
                            os.killpg(proc.pid, signal.SIGKILL)
                        except ProcessLookupError:
                            pass
                    elif os.name == 'nt':
                        try:
                            subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'],
                                           stdout=stream, stderr=subprocess.STDOUT, timeout=15, check=False)
                        except (OSError, subprocess.TimeoutExpired):
                            pass
                    if proc.poll() is None:
                        proc.kill()
                    proc.wait()
                    raise
            result.update(exit=code, status='PASS' if code == 0 else 'FAIL')
        except (OSError, subprocess.TimeoutExpired) as exc:
            stream.write((str(exc) + '\n').encode('utf-8', errors='replace'))
    result.update(seconds=round(time.monotonic() - started, 3), log=log.name, sha256=digest(log))
    return result


def compare_probe(a, b):
    # Labels and baked configuration inventories have separate migration contracts.
    # Never normalize geometry, sample times, state, SVG IDs, or action IDs.
    keys = ('exports', 'contract', 'cases')
    return {key: a[key] == b[key] for key in keys}


def capture(root, ref, out, mode, jobs, timeout):
    out.mkdir()
    report = {'revision': ref, 'checks': {}, 'probes': {}}
    source = manifest(root, ref)
    save(out / 'tree.json', source)
    report['tracked_files'] = len(source)
    if mode == 'inventory':
        return report
    with worktree(root, ref) as checkout:
        original = {p: digest(checkout / p) for p in BUNDLES}
        def check(name, argv):
            result = run(checkout, argv, out / (name + '.log'), timeout)
            report['checks'][name] = result
            return result['status'] == 'PASS'
        report['vendor'] = {p: digest(checkout / p) for p in source if p.startswith('vendor/') and p.endswith('.js')}
        if not check('build', [sys.executable, 'tools/build.py']):
            return report
        rebuilt = {p: digest(checkout / p) for p in BUNDLES}
        report['bundles'] = {'original': original, 'rebuilt': rebuilt, 'match': original == rebuilt}
        check('scene-list', [sys.executable, 'tools/check_scene.py', '--list'])
        probe = checkout / 'tools' / 'campaign_b_probe.html'
        probe.write_bytes(Path(__file__).with_name('campaign_b_probe.html').read_bytes())
        with serve(checkout) as url:
            for interface in ('esm', 'iife', 'slim'):
                for repeat in (1, 2):
                    name = f'{interface}-{repeat}'
                    dump = out / (name + '.json')
                    ok = check(name, [sys.executable, 'tools/chrome_run.py',
                        url + '/tools/campaign_b_probe.html?mode=' + interface,
                        '--wait', 'DONE', '--fail-on-error', '--timeout', '120',
                        '--eval', 'JSON.parse(document.getElementById("result").textContent)'])
                    if not ok:
                        continue
                    # chrome_run.py prints the evaluated value as JSON on stdout.
                    lines = (out / (name + '.log')).read_text(encoding='utf-8', errors='replace').splitlines()
                    values = []
                    for line in lines:
                        try:
                            value = json.loads(line)
                        except ValueError:
                            continue
                        if isinstance(value, dict) and value.get('schema') == 1:
                            values.append(value)
                    if len(values) != 1 or values[0].get('ok') is not True or not values[0].get('cases'):
                        report['checks'][name]['status'] = 'FAIL'
                        continue
                    save(dump, values[0])
                    report['probes'][name] = values[0]
                    if not all(c.get('seekConsistent') is True for c in values[0]['cases']):
                        report['checks'][name]['status'] = 'FAIL'
        if mode == 'full':
            check('upstream-full', ['sh', 'tools/check.sh', '-j', str(jobs)])
            check('hyperframes', ['sh', 'tools/lint-examples.sh', '--check'])
    probes = report['probes']
    comparisons = {}
    for left, right in [('esm-1', 'esm-2'), ('iife-1', 'iife-2'), ('slim-1', 'slim-2'),
                        ('esm-1', 'iife-1'), ('iife-1', 'slim-1')]:
        comparisons[left + ':' + right] = compare_probe(probes[left], probes[right]) if left in probes and right in probes else None
    report['comparisons'] = comparisons
    # Raw snapshots are separately persisted; keep the summary compact.
    report['probes'] = sorted(probes)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--baseline', default=PIN)
    parser.add_argument('--candidate', default=HEAD)
    parser.add_argument('--out', type=Path, required=True, help='new directory outside the repository')
    parser.add_argument('--mode', choices=('inventory', 'smoke', 'full'), default='inventory')
    parser.add_argument('--jobs', type=int, default=2)
    parser.add_argument('--timeout', type=int, default=7200, help='maximum seconds per command')
    args = parser.parse_args()
    if args.jobs < 1 or args.timeout < 1:
        parser.error('jobs and timeout must be positive')
    root = Path(git(args.repo, 'rev-parse', '--show-toplevel').decode().strip()).resolve()
    out = args.out.resolve()
    if out == root or root in out.parents:
        parser.error('output must be outside the repository')
    base, head = revision(root, args.baseline), revision(root, args.candidate)
    out.mkdir(parents=True, exist_ok=False)
    report = {'schema': 1, 'mode': args.mode, 'platform': platform.platform(), 'python': sys.version,
              'tools': {name: shutil.which(name) for name in ('git', 'sh', 'node', 'npx', 'ffmpeg', 'chromium', 'google-chrome')},
              'baseline': base, 'candidate': head, 'merge_base': git(root, 'merge-base', base, head).decode().strip(),
              'delta': delta(manifest(root, base), manifest(root, head)), 'qualification': 'UNVERIFIED'}
    for name, ref in [('baseline', base), ('candidate', head)]:
        report[name + '_capture'] = capture(root, ref, out / name, args.mode, args.jobs, args.timeout)
        save(out / 'report.json', report)
    if args.mode != 'inventory':
        first, second = out / 'baseline' / 'iife-1.json', out / 'candidate' / 'iife-1.json'
        if first.is_file() and second.is_file():
            a, b = (json.loads(p.read_text(encoding='utf-8')) for p in (first, second))
            report['cross_revision'] = compare_probe(a, b)
            report['cross_revision_exports'] = {'added': sorted(set(b['exports']) - set(a['exports'])),
                                                'removed': sorted(set(a['exports']) - set(b['exports']))}
        else:
            report['cross_revision'] = None
        save(out / 'report.json', report)
    # A successful run is only a capture result; no automatic B0 acceptance.
    for key in ('baseline_capture', 'candidate_capture'):
        r = report[key]
        if any(c['status'] != 'PASS' for c in r['checks'].values()):
            return 1
        if args.mode != 'inventory' and (not r.get('bundles', {}).get('match') or any(
                v is None or not all(v.values()) for v in r.get('comparisons', {}).values()) or len(r['probes']) != 6):
            return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
