#!/usr/bin/env python3
"""Verify the frozen stack and fail closed on out-of-scope cumulative changes."""
import json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ANCHOR='f9b4b8aa90b4b494993c1ecdc59969e017e8a57f'
BASE='8e4cfee8e416d79d740202bf0e1d7aa8225b4be3'
TREE='62bfb76198e3c6eca517bc95b3a355d2b2e7b331'
ALLOWED={
 '.github/workflows/campaign-b-integration.yml',
 'docs/campaign-b/CONSOLIDATION.json',
 'docs/campaign-b/B1111-ACTING-PRODUCTION.md',
 'docs/campaign-b/STATE.md',
 'docs/campaign-b/B12-READINESS.md',
 'foundry/b1111-acting.mjs',
 'foundry/b11-cast.mjs',
 'tools/scenelib/foundry.py',
 'tests/test_b1111_acting.mjs',
 'tools/check_b1111_acting.py',
 'tools/check_b_consolidation.py',
 # Owner-authorized B12 consolidation repairs (2026-12-03); ancestry stays frozen.
 'tests/test_b11_server.py',
 'tests/test_campaign_b_baseline.py',
 'tests/test_campaign_b_localization.mjs',
 'tools/check.sh',
 'requirements-qualification.txt',
 'docs/campaign-b/B12-ENVIRONMENT.md',
 'docs/campaign-b/B12-RECOVERY.json',
 'docs/campaign-b/B12-WINDOWS-FULL.json',
 'docs/campaign-b/contracts/B12-required-tests.json',
 'tools/qualify_b12_components.py',
 'tests/test_b12_inventory.py',
 'docs/campaign-b/B12-QUALIFICATION.md',
 'studio/foundry-studio.mjs',
 'tools/check_locale.py',
 'tools/check_b11.py',
 'docs/campaign-b/B12-AUTHORING.md',
 'tools/serve.py',
 'docs/campaign-b/B12-CI-RECOVERY.md',
 '.github/workflows/check.yml',
 'tools/b12_recovery_scope.py',
 'tests/test_b12_recovery_scope.py',
}
def git(*args):
    return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def main():
    m=json.loads((ROOT/'docs/campaign-b/CONSOLIDATION.json').read_text(encoding='utf-8'))
    assert m['anchor']==ANCHOR and m['baseline']==BASE and m['anchorTree']==TREE
    assert git('rev-parse',ANCHOR+'^{tree}')==TREE
    assert int(git('rev-list','--count',BASE+'..'+ANCHOR))==102
    rows=m['prHeads']
    assert [r['number'] for r in rows]==list(range(1,18))
    previous=BASE
    for row in rows:
        assert row['base']==previous
        git('merge-base','--is-ancestor',previous,row['head'])
        git('merge-base','--is-ancestor',row['head'],'HEAD')
        previous=row['head']
    assert previous==ANCHOR
    changed=set(git('diff','--name-only',ANCHOR,'HEAD').splitlines())
    if not changed or not changed<=ALLOWED:
        raise RuntimeError('unapproved scoped change: '+repr(sorted(changed-ALLOWED)))
    print(json.dumps({'anchor':ANCHOR,'tree':TREE,'inheritedPRs':len(rows),'inheritedCommits':102,'scopePaths':sorted(changed),'head':git('rev-parse','HEAD')}))
if __name__=='__main__':main()
