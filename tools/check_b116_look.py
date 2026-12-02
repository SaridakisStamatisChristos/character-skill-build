#!/usr/bin/env python3
"""Real native scene compilation, actual visual pins, absolute profile seeks."""
import argparse, hashlib, json, os, subprocess, sys, tempfile
from pathlib import Path
from chrome_run import Page45
from check_b72_assets import evaluate
ROOT=Path(__file__).resolve().parents[1]
def run(args,ok=True):
    p=subprocess.run(args,cwd=ROOT,capture_output=True,text=True,timeout=120)
    if (p.returncode==0)!=ok:raise RuntimeError(p.stdout+'\n'+p.stderr)
    return p
def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--chrome',required=True);parser.add_argument('--out',required=True,type=Path);a=parser.parse_args();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=False)
    report={'status':'FAIL','scenes':[]}
    try:
        catalog=json.loads((ROOT/'foundry/collections/b72-catalog.json').read_text())['assets']
        def asset(id):
            q=next(x for x in catalog if x['id']==id);return {'id':q['id'],'digest':q['digest']}
        d=json.loads((ROOT/'foundry/collections/b113-people.json').read_text())[0]
        look={'family':'human','base':d,'selection':{'schemaVersion':1,'hair':asset('french_twist'),'clothing':asset('lantern_robe'),'face':asset('freckles'),'accessories':[asset('star_pin')],'expression':asset('hope')}}
        with tempfile.TemporaryDirectory() as work:
            work=Path(work);definition=work/'look.json';definition.write_text(json.dumps(look))
            pin=json.loads(run(['node','foundry/b11-cast.mjs','pin',str(definition)]).stdout)
            for w,h in [(1920,1080),(1080,1920)]:
                scene={'id':f'visual-{w}','width':w,'height':h,'characters':[{'name':'hero','foundry':pin,'x':w*.5}], 'script':[{'who':'hero','do':[['aceProfile',1.6]]},{'who':'hero','do':['wave']}]}
                source=work/'scene.json';source.write_text(json.dumps(scene))
                out=a.out/str(w)
                run([sys.executable,'tools/scene.py',str(source),'-o',str(out)])
                meta=next(out.glob('foundry-cast-*.json'));loader=meta.with_suffix('.js')
                assert hashlib.sha256(loader.read_bytes()).hexdigest()==json.loads(meta.read_text())['digest']
                with Page45((out/'index.html').as_uri(),a.chrome,size=(w,h),wait_js='window.__sceneTimings',timeout=120) as page:
                    data=evaluate(page,r"""(()=>{const tl=Object.values(window.__timelines)[0],steps=window.__sceneTimings.turns,svg=document.querySelector('#stage svg');if(!svg||steps.length!==2)throw Error('missing timeline');const signature=t=>{tl.seek(t,true);return JSON.stringify([...svg.querySelectorAll('path,ellipse,circle')].filter(e=>{for(let p=e;p&&p!==svg;p=p.parentElement){const s=getComputedStyle(p);if(s.visibility==='hidden'||s.display==='none'||Number(s.opacity)===0)return false}return true}).map(e=>[e.getAttribute('d'),e.getAttribute('cx'),e.getAttribute('cy'),e.getAttribute('rx'),e.getAttribute('ry'),e.getAttribute('transform'),e.getCTM().toString()]))};const start=steps[0][0]+.03,mid=(steps[0][0]+steps[0][1])/2,end=steps[0][1]-.03;const a=signature(start),b=signature(mid);signature(end);if(signature(mid)!==b||signature(start)!==a||a===b)throw Error('profile not visible/reversible with callbacks suppressed');tl.seek(mid,true);return {duration:tl.duration(),profileVisible:true,reverse:true,turns:steps}})()""")
                    png=page.capture()
                    if not png.startswith(b'\x89PNG\r\n\x1a\n') or len(png)<4096:raise RuntimeError('invalid screenshot')
                    (out/'profile.png').write_bytes(png)
                    if page.errors():raise RuntimeError(str(page.errors()))
                report['scenes'].append({'width':w,'height':h,**data})
                bad=json.loads(json.dumps(scene));bad['characters'][0]['foundry']['definition']['selection']['hair']['digest']='0'*64;source.write_text(json.dumps(bad))
                invalid=work/'invalid';run([sys.executable,'tools/scene.py',str(source),'-o',str(invalid)],False);assert not invalid.exists()
        report['status']='PASS'
    except Exception as exc:report['error']=str(exc);raise
    finally:(a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report))
if __name__=='__main__':main()
