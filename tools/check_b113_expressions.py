#!/usr/bin/env python3
"""Actual SVG expression differentiation and reversible seek, all 30 profiles."""
import argparse, hashlib, json, subprocess, tempfile
from pathlib import Path
from chrome_run import Page45
from check_b72_assets import SETUP, evaluate, digest
ROOT=Path(__file__).resolve().parents[1]
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--chrome',required=True)
    p.add_argument('--out',required=True,type=Path)
    a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=False)
    profiles=[x['id'] for x in json.loads((ROOT/'foundry/collections/b72-catalog.json').read_text())['assets'] if x['kind']=='expression']
    if len(profiles)!=30 or len(set(profiles))!=30:raise RuntimeError('expression inventory')
    rows=[]
    with tempfile.TemporaryDirectory() as work:
        page=Path(work)/'expressions.html'
        subprocess.run(['node','foundry/b72-cli.mjs','preview','foundry/collections/b72-pilots.json',str(page)],cwd=ROOT,check=True)
        with Page45(page.as_uri(),a.chrome,size=(1600,1250),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
            evaluate(chrome,SETUP)
            evaluate(chrome,"(()=>{for(const p of aceVisual)p.rest();return true})()")
            for offset in range(0,len(profiles),8):
                ids=profiles[offset:offset+8]
                sample=evaluate(chrome,"(function(){const ids="+json.dumps(ids)+r""";return ids.map((id,i)=>{
                    const p=aceVisual[i];p.rest();const track=ACEVisual.expressionTrack(p.actor,id);
                    const sample=()=>{for(const el of p.actor.rig.svg.querySelectorAll('path[id$="-rang"],path[id$="-luoi"]'))if(el.getAttribute("opacity")==="0")el.setAttribute("d","");return b72.sample(p).geometry};
                    track.seek(0);const start=sample();track.seek(.5);const mid=sample();
                    track.seek(1);const end=sample();track.seek(.5);const again=sample();
                    if(JSON.stringify(start)!==JSON.stringify(end)||JSON.stringify(mid)!==JSON.stringify(again)||JSON.stringify(start)===JSON.stringify(mid))throw Error('expression replay '+id);
                    p.host.parentElement.querySelector('h2').textContent=id.replaceAll('_',' ');
                    return {id,geometry:mid,state:track.seek(.5)};
                })})()""")
                for row in sample:
                    row['geometryDigest']=digest(row.pop('geometry'))
                    rows.append(row)
                data=chrome.capture()
                if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data)<4096:raise RuntimeError('invalid screenshot')
                (a.out/f'expressions-{offset//8+1}.png').write_bytes(data)
            # Same actor comparison avoids counting variation between actors as expression distinction.
            signatures=evaluate(chrome,"(function(){const p=aceVisual[0];return "+json.dumps(profiles)+r""".map(id=>{p.rest();const t=ACEVisual.expressionTrack(p.actor,id);t.seek(.5);for(const el of p.actor.rig.svg.querySelectorAll('path[id$="-rang"],path[id$="-luoi"]'))if(el.getAttribute("opacity")==="0")el.setAttribute("d","");return JSON.stringify(b72.sample(p).geometry)})})()""")
            if len(set(signatures))!=30:raise RuntimeError('same-actor expression geometry collision')
            if chrome.errors():raise RuntimeError(str(chrome.errors()))
    report={'status':'PASS','profiles':rows,'sameActorDistinct':30,'visualReview':'PENDING','screenshots':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in a.out.glob('*.png')}}
    (a.out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(json.dumps({'status':'PASS','profiles':len(rows),'sameActorDistinct':30}))
if __name__=='__main__':main()
