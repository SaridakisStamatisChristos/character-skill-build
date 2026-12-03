"""Owner-requested component recovery; never a full Campaign B verdict."""
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BASE = '1187f6e3e6a2b5fa70f122dd123749badcd75b99'
UPSTREAM_RUN = 'https://github.com/SaridakisStamatisChristos/character-skill-build/actions/runs/47128338555'
ALLOWED = {
    '.github/workflows/check.yml', '.github/workflows/campaign-b-integration.yml',
    'tools/serve.py', 'tools/check_locale.py', 'tools/check_b11.py',
    'tools/b12_recovery_scope.py', 'tools/check_b_consolidation.py',
    'tests/test_b11_server.py', 'tests/test_b12_recovery_scope.py',
    'docs/campaign-b/contracts/B12-required-tests.json', 'docs/campaign-b/STATE.md',
    'docs/campaign-b/B12-CI-RECOVERY.md',
}


def accepts(paths):
    return bool(paths) and set(paths) <= ALLOWED


def main():
    head = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()
    git('merge-base', '--is-ancestor', BASE, head)
    paths = git('diff', '--name-only', BASE, head).splitlines()
    if not accepts(paths):
        raise SystemExit('Not a bounded B12 component recovery; full upstream qualification required')
    print(json.dumps({'scope':'component-recovery', 'head':git('rev-parse',head), 'base':BASE,
                      'paths':paths, 'priorFullUpstream':UPSTREAM_RUN,
                      'requiredCurrentGates':'all unit/build checks and all 18 components on both platforms',
                      'notRerun':'full upstream scene/action and HyperFrames sweep',
                      'finalCampaignVerdict':'UNVERIFIED'}))


if __name__ == '__main__':
    main()
