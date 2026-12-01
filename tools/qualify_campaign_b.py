#!/usr/bin/env python3
"""Run the B5 modernization checks at an exact, clean revision.

Linux/POSIX qualification only. No hosted CI or Studio mutation. An exit
status of zero certifies only the executable checks in this runner; final B5
acceptance additionally requires frozen image tolerances, Windows evidence,
independent review, OS-isolated offline rendering and the accepted A10 film.
"""
import argparse
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
FORK_BASELINE = '8e4cfee8e416d79d740202bf0e1d7aa8225b4be3'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--chrome', required=True)
    parser.add_argument('--jobs', default=2, type=int)
    parser.add_argument('--timeout', default=7200, type=int)
    args = parser.parse_args()
    if args.jobs < 1 or args.timeout < 1:
        parser.error('jobs and timeout must be positive')
    if os.name != 'posix':
        parser.error('full B5 runner requires POSIX; Windows smoke is a separate gate')
    if git('status', '--porcelain', '--untracked-files=no'):
        parser.error('tracked source must be clean')
    out = args.out.resolve()
    if out == ROOT or ROOT in out.parents:
        parser.error('evidence directory must be outside the checkout')
    out.mkdir(parents=True, exist_ok=False)
    head = git('rev-parse', 'HEAD')
    env = dict(os.environ, CHROME_BIN=args.chrome)
    report = {
        'schema': 1, 'candidate': head, 'modernizationBaseline': FORK_BASELINE,
        'platform': platform.platform(), 'python': sys.version, 'checks': {},
        'qualification': 'UNVERIFIED',
        'externalGates': {
            'frozenPixelParity': 'UNVERIFIED',
            'windowsSmoke': 'UNVERIFIED',
            'independentReview': 'UNVERIFIED',
            'osOfflineRenderer': 'UNVERIFIED',
            'acceptedA10ReferenceFilm': 'DEFERRED'
        }
    }

    def persist():
        (out / 'report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')

    def run(name, argv):
        start = time.monotonic()
        result = {'argv': argv, 'status': 'FAIL'}
        with (out / (name + '.log')).open('wb') as log:
            try:
                # The baseline harness independently manages its subprocess
                # trees. Other commands run in their own process group.
                import signal
                process = subprocess.Popen(argv, cwd=ROOT, env=env, stdout=log,
                                           stderr=subprocess.STDOUT, start_new_session=True)
                try:
                    code = process.wait(timeout=args.timeout)
                except subprocess.TimeoutExpired:
                    try:
                        os.killpg(process.pid, signal.SIGKILL)
                    except ProcessLookupError:
                        pass
                    process.wait()
                    raise
                result.update(returncode=code, status='PASS' if code == 0 else 'FAIL')
            except (OSError, subprocess.TimeoutExpired) as error:
                result['error'] = str(error)
        result['seconds'] = round(time.monotonic() - start, 3)
        report['checks'][name] = result
        persist()
        return result['status'] == 'PASS'

    persist()
    py = sys.executable
    run('dist', [py, 'tools/build.py', '--check'])
    run('python', [py, '-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_campaign_b_*.py', '-v'])
    run('localization', ['node', '--test', 'tests/test_campaign_b_localization.mjs'])
    run('runtime', ['node', '--test', 'tests/test_campaign_b_runtime.mjs'])
    run('editor', [py, 'tools/check_locale.py', '--chrome', args.chrome])
    if (ROOT / 'tests/test_foundry.mjs').is_file():
        run('foundry', ['node', '--test', 'tests/test_foundry.mjs'])
    captured = run('baseline', [
        py, 'tools/campaign_b_baseline.py', '--baseline', FORK_BASELINE,
        '--candidate', head, '--out', str(out / 'parity'), '--mode', 'full',
        '--jobs', str(args.jobs), '--timeout', str(max(1, args.timeout // 8))
    ])
    parity = False
    if captured:
        data = json.loads((out / 'parity/report.json').read_text(encoding='utf-8'))
        comparison = data.get('cross_revision')
        parity = (data.get('candidate') == head
                  and data.get('baseline') == FORK_BASELINE
                  and bool(comparison) and all(value is True for value in comparison.values())
                  and not data.get('cross_revision_exports', {}).get('removed'))
    report['checks']['cross-revision'] = {'status': 'PASS' if parity else 'FAIL'}
    report['checks']['clean-head'] = {'status': 'PASS' if
        git('rev-parse', 'HEAD') == head and not git('status', '--porcelain', '--untracked-files=no')
        else 'FAIL'}
    passed = all(row['status'] == 'PASS' for row in report['checks'].values())
    report['executableChecks'] = 'PASS' if passed else 'FAIL'
    persist()
    print(out / 'report.json')
    return 0 if passed else 1


if __name__ == '__main__':
    sys.exit(main())
