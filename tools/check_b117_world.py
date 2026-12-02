#!/usr/bin/env python3
"""Real scene output and independent mechanical timeline checks."""
import argparse,json,sys,tempfile
from pathlib import Path
from chrome_run import Page45
from check_b72_assets import evaluate
from check_b116_look import run, ROOT

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=False)
    report=[]
    with tempfile.TemporaryDirectory() as work:
        work=Path(work)
        d=json.loads((ROOT/'foundry/collections/b113-people.json').read_text())[0]
        definition=work/'native.json';definition.write_text(json.dumps(d))
        pin=json.loads(run(['node','foundry/b11-cast.mjs','pin',str(definition)]).stdout)
        presets=json.loads((ROOT/'foundry/collections/b82-mechanics.json').read_text())['presets']
        for i,(w,h,aspect) in enumerate([(1920,1080,'16:9'),(1080,1920,'9:16')]):
            definition.write_text(json.dumps(presets[i]))
            mech=json.loads(run(['node','foundry/b117-world.mjs','pin-mechanical',str(definition)]).stdout)
            env=json.loads(run(['node','foundry/b117-world.mjs','environment','classroom',aspect,'day']).stdout)
            scene={'id':f'world-{i}','width':w,'height':h,'foundryEnvironment':env,'characters':[{'name':'hero','foundry':pin,'mark':'center'}],'mechanicalCast':[{'name':'robot','ref':mech,'mark':'partner','height':200,'start':.2,'duration':2,'action':['walk',40]}],'script':[{'who':'hero','do':['wave']}]}
            src=work/'scene.json';src.write_text(json.dumps(scene));out=a.out/str(i)
            run([sys.executable,'tools/scene.py',str(src),'-o',str(out)])
            with Page45((out/'index.html').as_uri(),a.chrome,size=(w,h),wait_js='window.__sceneTimings',timeout=120) as page:
                result=evaluate(page,r"""(()=>{const world=window.__aceWorld,a=world.actors.get('robot'),tl=Object.values(window.__timelines)[0];if(!world||!a||world.props.size<2)throw Error('world absent');const sample=t=>{tl.seek(t,true);const p=a.actor.pose(),anchor=new DOMPoint(p.x,292).matrixTransform(a.actor.svg.getScreenCTM()),expected=world.project([a.spot.x,0,a.spot.z]);if(Math.hypot(anchor.x-expected.x,anchor.y-expected.y)>2)throw Error('ground contact '+JSON.stringify({anchor,expected}));return {x:p.x,spot:a.spot.x,svg:a.actor.svg.innerHTML};};const first=sample(.01),mid=sample(1.2),end=sample(2.2);if(!(first.x<mid.x&&mid.x<end.x)||JSON.stringify(mid)!==JSON.stringify(sample(1.2)))throw Error('mechanical seek mismatch');if(JSON.stringify(first)!==JSON.stringify(sample(.01)))throw Error('reverse start mismatch');sample(1.2);return {props:world.props.size,first:first.x,mid:mid.x,end:end.x,duration:tl.duration(),ground:true,reverse:true};})()""")
                png=page.capture();assert png.startswith(b'\x89PNG\r\n\x1a\n');(out/'world.png').write_bytes(png)
                if page.errors():raise RuntimeError(str(page.errors()))
            report.append({'aspect':aspect,**result})
            scene['mechanicalCast'][0]['ref']['digest']='0'*64;src.write_text(json.dumps(scene));invalid=work/'invalid'
            run([sys.executable,'tools/scene.py',str(src),'-o',str(invalid)],False);assert not invalid.exists()
    (a.out/'report.json').write_text(json.dumps({'status':'PASS','scenes':report},indent=2)+'\n')
    print(json.dumps(report))
if __name__=='__main__':main()
