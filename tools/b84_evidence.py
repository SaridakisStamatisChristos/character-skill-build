#!/usr/bin/env python3
"""Exact revision evidence inventory for B8.2–B8.4; never infer visual acceptance."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
def git(*args):
    return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def load(path):
    try:return json.loads(path.read_text(encoding='utf-8'))
    except (OSError,ValueError):return {}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--candidate',required=True)
    p.add_argument('--base',required=True)
    p.add_argument('--node',required=True)
    p.add_argument('--legacy',required=True)
    p.add_argument('--native',required=True)
    p.add_argument('--mixed',required=True)
    p.add_argument('--parity',required=True)
    a=p.parse_args()
    root=a.out
    root.mkdir(parents=True,exist_ok=True)
    head=git('rev-parse',a.candidate)
    base=git('rev-parse',a.base)
    paths=git('diff','--name-only',base,head).splitlines()
    native=load(root/'native'/'report.json')
    mixed=load(root/'mixed'/'report.json')
    parity=load(root/'parity'/'report.json')
    def ok(outcome):return outcome=='success'
    gates={
        'R82-1/R82-2':ok(a.node) and ok(a.mixed) and mixed.get('status')=='PASS',
        'R83-1/R83-2':ok(a.mixed) and mixed.get('status')=='PASS',
        'R84-1':ok(a.legacy) and ok(a.native) and native.get('status')=='PASS' and ok(a.parity) and bool(parity.get('cross_revision')) and all(v is True for v in parity['cross_revision'].values()) and not parity.get('cross_revision_exports',{}).get('removed'),
    }
    report={'schemaVersion':1,'candidate':head,'testedCheckout':git('rev-parse','HEAD'),'base':base,
            'fileManifest':{p:digest(ROOT/p) for p in paths if (ROOT/p).is_file()},
            'artifactManifest':{str(p.relative_to(root)):digest(p) for p in sorted(root.rglob('*')) if p.is_file() and p.name!='closure.json'},
            'gates':{k:'VERIFIED' if v else 'UNVERIFIED_OR_FAILED' for k,v in gates.items()},
            'R84-2':'PARTIAL','visualReview':'PENDING','frozenFullB0':'UNVERIFIED','fullB5_A10_B12':'UNVERIFIED',
            'technicalStatus':'PASS' if all(gates.values()) else 'FAIL',
            'acceptance':'CONDITIONAL — manual visual review and full frozen baseline qualification outstanding',
            'jobOutcomes':{'node':a.node,'legacy':a.legacy,'native':a.native,'mixed':a.mixed,'parity':a.parity}}
    (root/'closure.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:report[k] for k in ('technicalStatus','gates','R84-2','acceptance')}))
    return 0 if all(gates.values()) else 1
if __name__=='__main__':raise SystemExit(main())
