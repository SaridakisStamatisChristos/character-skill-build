#!/usr/bin/env python3
"""B9 evidence closure; no manual visual acceptance inferred from test results."""
import argparse,json,hashlib,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(*a):return subprocess.check_output(['git',*a],cwd=ROOT,text=True).strip()
def main():
 p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--candidate',required=True);p.add_argument('--base',required=True)
 for name in ['node','browser','mixed']:p.add_argument('--'+name,required=True)
 a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 try:r=json.loads((a.out/'gallery'/'report.json').read_text())
 except (OSError,ValueError):r={}
 screenshots=r.get('screenshots',{})
 verified=all((a.out/'gallery'/name).is_file() and sha(a.out/'gallery'/name)==digest for name,digest in screenshots.items()) and len(screenshots)==107
 base=git('rev-parse',a.base);head=git('rev-parse',a.candidate)
 paths=git('diff','--name-only',base,head).splitlines()
 legacy=[p for p in paths if p.startswith(('runtime/','dist/','vendor/','examples/'))]
 gates={'R91':a.browser=='success' and len(r.get('scenes',[]))==100 and verified,'R92':a.node=='success' and a.browser=='success','R93':a.browser=='success' and r.get('status')=='PASS','R94':a.browser=='success' and bool(r.get('interaction')) and bool(r.get('transition')),'R95':a.node=='success' and a.browser=='success','R96_technical':a.node=='success' and a.mixed=='success' and not legacy}
 report={'candidate':head,'base':base,'checkout':git('rev-parse','HEAD'),'fileManifest':{p:sha(ROOT/p) for p in paths if (ROOT/p).is_file()},'artifactManifest':{str(p.relative_to(a.out)):sha(p) for p in sorted(a.out.rglob('*')) if p.is_file() and p.name!='closure.json'},'gates':{k:'VERIFIED' if v else 'FAILED_OR_UNVERIFIED' for k,v in gates.items()},'technicalStatus':'PASS' if all(gates.values()) else 'FAIL','visualReview':'PENDING','fullB5_A10_B12':'UNVERIFIED','acceptance':'CONDITIONAL: manual artistic review and full campaign gates outstanding','legacyChanged':legacy}
 (a.out/'closure.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:report[k] for k in ['technicalStatus','gates','acceptance']}));return 0 if all(gates.values()) else 1
if __name__=='__main__':raise SystemExit(main())
