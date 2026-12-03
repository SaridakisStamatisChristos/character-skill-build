#!/usr/bin/env python3
"""B10 exact candidate evidence inventory; no manual art or audio inference."""
import argparse,hashlib,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(*a):return subprocess.check_output(['git',*a],cwd=ROOT,text=True).strip()
def load(p):
    try:return json.loads(p.read_text(encoding='utf-8'))
    except (OSError,ValueError):return {}
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--candidate',required=True)
    parser.add_argument('--base',required=True)
    for k in ['node','browser','legacy','b9']:parser.add_argument('--'+k,required=True)
    a=parser.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    r=load(a.out/'acting'/'report.json')
    b9=load(a.out/'b9'/'report.json')
    head=git('rev-parse',a.candidate);base=git('rev-parse',a.base)
    paths=git('diff','--name-only',base,head).splitlines()
    legacy=[p for p in paths if p.startswith(('runtime/','dist/','vendor/','examples/'))]
    orig=json.loads(git('show',base+':tools/action-catalog.json'))
    new=load(ROOT/'tools/action-catalog.json')
    append_only=all(new.get(k,[])[:len(orig[k])]==orig[k] for k in ['people','pets']) and new.get('_about')==orig['_about']
    action_ids={e['id'] for e in load(ROOT/'foundry/collections/b10-acting.json').get('composites',[])}
    camera_ids={e['id'] for e in load(ROOT/'foundry/collections/b10-cameras.json').get('presets',[])}
    action_rows=r.get('actions',[]);camera_rows=r.get('cameras',[])
    actual_actions={e['id'] for e in action_rows}
    actual_cameras={e['id'] for e in camera_rows if e['aspect']=='16:9'}
    screens=r.get('screenshots',{})
    valid_screens=len(screens)==13 and all((a.out/'acting'/p).is_file() and sha(a.out/'acting'/p)==h for p,h in screens.items())
    browser=a.browser=='success' and r.get('status')=='PASS' and not r.get('failures')
    gates={
      'R101':a.node=='success' and browser and len(action_rows)==100 and actual_actions==action_ids,
      'R102':a.node=='success' and browser and all(e.get('distinctSamples',0)>=3 for e in action_rows),
      'R103':browser and len(camera_rows)==35 and actual_cameras==camera_ids,
      'R104':browser and sum(bool(x.get('alignment')) for x in action_rows)==8 and bool(r.get('speech')),
      'R105':browser and r.get('negativeControls')==6 and valid_screens,
      'R106_technical':a.node=='success' and a.legacy=='success' and a.b9=='success' and b9.get('status')=='PASS' and not legacy and append_only
    }
    file_manifest={p:sha(ROOT/p) for p in paths if (ROOT/p).is_file()}
    exact=all(hashlib.sha256(subprocess.check_output(['git','show',head+':'+p],cwd=ROOT)).hexdigest()==v for p,v in file_manifest.items())
    gates['exact_candidate']=exact
    report={'candidate':head,'base':base,'checkout':git('rev-parse','HEAD'),'fileManifest':file_manifest,'artifactManifest':{str(p.relative_to(a.out)):sha(p) for p in sorted(a.out.rglob('*')) if p.is_file() and p.name!='closure.json'},'gates':{k:'VERIFIED' if v else 'FAILED_OR_UNVERIFIED' for k,v in gates.items()},'technicalStatus':'PASS' if all(gates.values()) else 'FAIL','counts':{'actions':len(action_rows),'cameras':len(camera_rows),'screenshots':len(screens)},'visualReview':'PENDING','actualAudio_A10':'UNVERIFIED','fullB5_A10_B12':'UNVERIFIED','acceptance':'CONDITIONAL: manual artistic review, full frozen baseline and actual English audio/Studio adoption outstanding','legacyChanged':legacy,'appendOnlyActionCatalog':append_only}
    (a.out/'closure.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:report[k] for k in ['technicalStatus','gates','counts','acceptance']}))
    return 0 if all(gates.values()) else 1
if __name__=='__main__':raise SystemExit(main())
