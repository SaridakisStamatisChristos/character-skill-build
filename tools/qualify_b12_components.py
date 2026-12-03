#!/usr/bin/env python3
"""Run all Campaign B component checks, with explicit execution/skip inventory.

A zero exit certifies these executable components only. It does not accept art,
English completeness, frozen pixel parity, Studio adoption, licenses or release.
Full upstream and HyperFrames gates remain separately required.
"""
from __future__ import annotations

import argparse
from collections import Counter
import json
import os
from pathlib import Path
import platform
import re
import subprocess
import sys
import unittest

from campaign_b_baseline import run, digest

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / 'docs/campaign-b/contracts/B12-required-tests.json'
COMPONENTS = (
    'check_locale', 'check_foundry', 'check_b7_people', 'check_b72_assets',
    'check_b8_species', 'check_b84', 'check_b9', 'check_b10', 'check_b11',
    'check_b11_cast', 'check_b113_expressions', 'check_b113_people',
    'check_b115_visual', 'check_b116_look', 'check_b117_world',
    'check_b118_audio', 'check_b119_choreography', 'check_b1111_acting',
)


def python_problems(result: dict, required: list[str], system: str) -> list[str]:
    errors = []
    seen = result.get('seen', [])
    if result.get('count') != len(seen) or len(seen) != len(set(seen)):
        errors.append('Python execution count/identity inventory disagrees or repeats tests')
    missing = sorted(set(required) - set(seen))
    if missing:
        errors.append('required Python tests omitted: ' + repr(missing))
    for key in ('failures', 'errors', 'expectedFailures', 'unexpectedSuccesses'):
        if result.get(key) != 0:
            errors.append('Python ' + key + ': ' + repr(result.get(key)))
    allowed = ({'test_b11_server.ServerTests.test_symlink_confinement'} if system == 'win32' else
               {'test_b11_server.ServerTests.test_junction_confinement_without_symlink_privilege'} if system == 'linux' else set())
    skipped = [row['test'] for row in result.get('skipped', [])]
    if len(skipped) != len(set(skipped)) or set(skipped) - allowed:
        errors.append('unapproved Python skips: ' + repr(skipped))
    return errors


def node_problems(log: str, required: dict[str, int]) -> list[str]:
    errors = []
    names = Counter(re.findall(r'^\s*# Subtest: (.+)$', log, re.M))
    for name, count in required.items():
        if names[name] < count:
            errors.append('required Node test omitted: ' + name)
    totals = {}
    for key in ('tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
        rows = re.findall(r'^# ' + key + r' (\d+)$', log, re.M)
        if len(rows) != 1:
            errors.append('missing/ambiguous Node total: ' + key)
        else:
            totals[key] = int(rows[0])
    if not errors:
        count = totals['tests']
        if count != sum(names.values()) or totals['pass'] != count or count < sum(required.values()):
            errors.append('Node execution/pass inventory disagrees')
        if any(totals[key] for key in ('fail', 'cancelled', 'skipped', 'todo')):
            errors.append('Node failure, cancellation, skip or todo')
    return errors


def unit_report(path: Path) -> int:
    class Result(unittest.TextTestResult):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self.seen = []

        def startTest(self, test):
            self.seen.append(test.id())
            super().startTest(test)

    result = unittest.TextTestRunner(verbosity=2, resultclass=Result).run(
        unittest.defaultTestLoader.discover(str(ROOT/'tests'), pattern='test_*.py'))
    data = {'count': result.testsRun, 'seen': result.seen,
            'skipped': [{'test': test.id(), 'reason': reason} for test, reason in result.skipped],
            **{key: len(getattr(result, key)) for key in ('failures', 'errors', 'expectedFailures', 'unexpectedSuccesses')}}
    with path.open('x', encoding='utf-8') as stream:
        json.dump(data, stream, indent=2)
    return 0 if result.wasSuccessful() else 1


def git(*args: str) -> str:
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True, encoding='utf-8').strip()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path)
    parser.add_argument('--chrome')
    parser.add_argument('--timeout', type=int, default=1200)
    parser.add_argument('--python-unit-output', type=Path, help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.python_unit_output:
        return unit_report(args.python_unit_output)
    if not args.out or not args.chrome or args.timeout < 1:
        parser.error('--out, --chrome and a positive timeout are required')
    if git('status', '--porcelain', '--untracked-files=all'):
        parser.error('qualification requires a clean checkout, including untracked source')
    out = args.out.resolve()
    if out == ROOT or ROOT in out.parents:
        parser.error('evidence must be outside the checkout')
    out.mkdir(parents=True, exist_ok=False)
    inventory = json.loads(INVENTORY.read_text(encoding='utf-8'))
    head = git('rev-parse', 'HEAD')
    env_chrome = str(Path(args.chrome).resolve())
    if not Path(env_chrome).is_file():
        parser.error('Chrome executable does not exist')
    os.environ.update(CHROME=env_chrome, CHROME_BIN=env_chrome, PYTHONUTF8='1')
    report = {'schemaVersion': 1, 'candidate': head, 'tree': git('rev-parse', 'HEAD^{tree}'),
              'platform': platform.platform(), 'python': sys.version, 'node': subprocess.check_output(['node','--version'],text=True).strip(),
              'chromeExecutableSHA256': digest(Path(env_chrome)), 'inventorySHA256': digest(INVENTORY),
              'checks': {}, 'executableComponents': 'UNVERIFIED', 'finalCampaignVerdict': 'UNVERIFIED',
              'externalGates': ['full upstream', 'HyperFrames lint/check', 'frozen visual parity', 'English/content review',
                                'Studio adoption/offline films', 'license/provenance review', 'owner merge/release decision']}

    def save():
        (out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')

    def check(name: str, argv: list[str]):
        row = run(ROOT, argv, out/(name+'.log'), args.timeout)
        report['checks'][name] = row
        save()
        print(name, row['status'], flush=True)
        return row

    save()
    files = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT/'tests').glob('test_*') if p.suffix in ('.mjs','.py'))
    missing = sorted(set(inventory['testFiles']) - set(files))
    report['checks']['test-files'] = {'status': 'FAIL' if missing else 'PASS', 'missing': missing, 'discovered': files}
    check('checkout-bytes', [sys.executable,'tools/check_checkout_bytes.py'])
    check('dist', [sys.executable,'tools/build.py','--check'])
    py = check('python', [sys.executable,'tools/qualify_b12_components.py','--python-unit-output',str(out/'python.json')])
    py_data = json.loads((out/'python.json').read_text(encoding='utf-8')) if (out/'python.json').is_file() else {}
    py['inventoryProblems'] = python_problems(py_data, inventory['pythonIds'], sys.platform)
    py['counts'] = {key: value for key, value in py_data.items() if key != 'seen'}
    if py['inventoryProblems']:
        py['status'] = 'FAIL'
    node_files = [str(ROOT/p) for p in files if p.endswith('.mjs')]
    node = check('node', ['node','--test','--test-reporter=tap',*node_files])
    node['inventoryProblems'] = node_problems((out/'node.log').read_text(encoding='utf-8',errors='replace'), inventory['nodeNames'])
    if node['inventoryProblems']:
        node['status'] = 'FAIL'
    save()
    for name in COMPONENTS:
        argv = [sys.executable,'tools/'+name+'.py']
        if name not in ('check_b11_cast','check_b118_audio'):
            argv += ['--chrome',env_chrome]
        if name != 'check_locale':
            argv += ['--out',str(out/name)]
        check(name, argv)
    clean = git('rev-parse','HEAD') == head and not git('status','--porcelain','--untracked-files=all')
    report['checks']['clean-head'] = {'status':'PASS' if clean else 'FAIL'}
    passed = all(row['status']=='PASS' for row in report['checks'].values())
    report['executableComponents'] = 'PASS' if passed else 'FAIL'
    save()
    return 0 if passed else 1


if __name__ == '__main__':
    raise SystemExit(main())
