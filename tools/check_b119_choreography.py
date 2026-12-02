#!/usr/bin/env python3
"""Independent real-Chrome choreography, native camera and Studio export checks."""
import argparse, json, shutil, sys, tempfile, subprocess
from urllib.request import build_opener, ProxyHandler
from pathlib import Path
from chrome_run import Page45, find_chrome
from check_b72_assets import evaluate
from check_b116_look import run, ROOT
from check_locale import isolated_server, LocalPage, wait, check

STEPS=[
 {'start':.2,'duration':1,'action':['walk',40]},
 {'start':1.5,'duration':1,'action':['turn','left']},
 {'start':2.5,'duration':1,'action':['walk',-20]},
 {'start':3.8,'duration':1,'action':['signal']},
 {'start':5,'duration':1,'action':['mood','happy']},
 {'start':6,'duration':1,'action':['turn','right']}
]
ORACLE=r"""(()=>{const w=window.__aceWorld,a=w.actors.get('robot'),tl=Object.values(window.__timelines)[0],near=(a,b,t=.00001)=>{if(Math.abs(a-b)>t)throw Error('expected '+b+' got '+a)};const sample=t=>{tl.seek(t,true);w.set.update();const p=a.actor.pose(),anchor=new DOMPoint(p.x,292).matrixTransform(a.actor.svg.getScreenCTM()),expected=w.project([a.spot.x,0,a.spot.z]);if(Math.hypot(anchor.x-expected.x,anchor.y-expected.y)>2)throw Error('ground contact '+JSON.stringify({anchor,expected}));const b=a.actor.svg.getBoundingClientRect();if(!b.width||!b.height)throw Error('missing actor');return {x:a.spot.x,heading:p.turn,wheel:p.wheel,camera:{x:w.set.camera.x,yaw:w.set.camera.yaw,zoom:w.set.camera.zoom},svg:a.actor.svg.innerHTML};};const times=[.01,.7,1.3,1.5,2,2.5,3.5,3.7,4.3,5.5,6,6.5,7],results=times.map(sample);near(results[0].x,120);near(results[2].x,120+40*200/330);near(results[5].heading,-1);near(results[6].x,120+20*200/330);near(results[6].heading,-1);near(results[12].heading,1);near(results[2].camera.x,40*200/330);near(results[6].camera.yaw,0);near(results[8].camera.yaw,9);if(a.actor.definition.profile==='survey_rover')for(const s of results)near(s.wheel*14,(s.x-120)*330/200);for(let i=times.length-1;i>=0;i--)if(JSON.stringify(sample(times[i]))!==JSON.stringify(results[i]))throw Error('reverse mismatch '+times[i]);for(let i=0;i<times.length;i++){const j=i*7%times.length;if(JSON.stringify(sample(times[j]))!==JSON.stringify(results[j]))throw Error('random seek mismatch');}sample(4.3);return {duration:tl.duration(),samples:results.length,ground:true,reverse:true,camera:true,heading:true,finalX:results[12].x};})()"""
def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--chrome',default=find_chrome());parser.add_argument('--out',type=Path,required=True);a=parser.parse_args();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=False)
    report={'status':'FAIL','scenes':[]}
    try:
        with tempfile.TemporaryDirectory() as work:
            work=Path(work);d=json.loads((ROOT/'foundry/collections/b113-people.json').read_text(encoding='utf-8'))[0];definition=work/'native.json';definition.write_text(json.dumps(d),encoding='utf-8');pin=json.loads(run(['node','foundry/b11-cast.mjs','pin',str(definition)]).stdout)
            presets=json.loads((ROOT/'foundry/collections/b82-mechanics.json').read_text(encoding='utf-8'))['presets']
            def camera(id):return json.loads(run(['node','foundry/b117-world.mjs','camera',id]).stdout)
            camera_track=[{'start':.2,'duration':2,'preset':camera('follow_mark'),'target':'robot'},{'start':3,'duration':1,'preset':camera('arc_reveal')},{'start':4.5,'duration':1.5,'preset':camera('dolly_in')}]
            for i,(w,h,aspect) in enumerate([(1920,1080,'16:9'),(1080,1920,'9:16')]):
                definition.write_text(json.dumps(presets[i]),encoding='utf-8');mech=json.loads(run(['node','foundry/b117-world.mjs','pin-mechanical',str(definition)]).stdout)
                env=json.loads(run(['node','foundry/b117-world.mjs','environment','classroom',aspect,'day']).stdout)
                scene={'id':f'choreography-{i}','width':w,'height':h,'foundryEnvironment':env,'characters':[{'name':'hero','foundry':pin,'mark':'center'}],'mechanicalCast':[{'name':'robot','ref':mech,'mark':'partner','height':200,'steps':STEPS}],'cameraTrack':camera_track,'script':[{'who':'hero','do':['wave']}]}
                src=work/'scene.json';src.write_text(json.dumps(scene),encoding='utf-8');out=a.out/str(i)
                run([sys.executable,'tools/scene.py',str(src),'-o',str(out)])
                with Page45((out/'index.html').as_uri(),a.chrome,size=(w,h),wait_js='window.__sceneTimings',timeout=120) as page:
                    data=evaluate(page,ORACLE)
                    if abs(data['duration']-7)>1e-6:raise RuntimeError('wrong timeline duration '+repr(data))
                    (out/'choreography.png').write_bytes(page.capture())
                    if page.errors():raise RuntimeError(str(page.errors()))
                report['scenes'].append({'aspect':aspect,**data})
                for n,patch in enumerate(['digest','overlap','corridor']):
                    bad=json.loads(json.dumps(scene))
                    if patch=='digest':bad['cameraTrack'][0]['preset']['digest']='0'*64
                    elif patch=='overlap':bad['mechanicalCast'][0]['steps'][1]['start']=.8
                    else:
                        bad['mechanicalCast'][0]['mark']='seat'
                        bad['mechanicalCast'][0]['steps'][0]['action']=['walk',-40]
                    src.write_text(json.dumps(bad),encoding='utf-8');invalid=work/f'invalid-{i}-{n}'
                    run([sys.executable,'tools/scene.py',str(src),'-o',str(invalid)],False);assert not invalid.exists()
        with isolated_server() as (root,_,origin):
            for directory in ('foundry','dist'):shutil.copytree(ROOT/directory,root/directory)
            opener=build_opener(ProxyHandler({}))
            for path in ('/studio/world-choreography.mjs','/foundry/b119-choreography.mjs','/runtime/index.js','/vendor/gsap-3.15.1.min.js'):
                with opener.open(origin+path,timeout=10) as response:
                    check(response.status==200 and response.headers.get_content_type()=='text/javascript' and response.headers.get('X-Content-Type-Options')=='nosniff','incorrect local module MIME: '+path+' '+str(response.headers))
            report['moduleMIME']=4
            with LocalPage(origin+'/studio/world-choreography.html',a.chrome,size=(1440,1000),wait_js="document.getElementById('actions').children.length===3") as page:
                page.js("document.getElementById('preview').click()")
                wait(page,"document.getElementById('status').textContent==='Preview ready'")
                check(page.js("!!document.querySelector('[data-ace-mechanical=robot] svg')"),'missing actual robot')
                fragment=page.js("JSON.parse(document.getElementById('output').value)")
                check(len(fragment['mechanicalCast'][0]['steps'])==3 and fragment['cameraTrack'][0]['preset']['id']=='follow_mark','wrong fragment')
                compiled=subprocess.run(['node','foundry/b117-world.mjs','compile'],cwd=ROOT,input=json.dumps({'environment':fragment['foundryEnvironment'],'mechanical':fragment['mechanicalCast'],'cameraTrack':fragment['cameraTrack'],'width':1920,'height':1080}),capture_output=True,text=True,timeout=30)
                check(compiled.returncode==0,'export rejected by production compiler: '+compiled.stderr)
                check(json.loads(compiled.stdout)['mechanical'][0]['sequence']['end']==3,'wrong exported duration')
                page.js("(()=>{const e=document.getElementById('scrub');e.value='700';e.dispatchEvent(new Event('input'));return true})()")
                (a.out/'studio.png').write_bytes(page.capture())
                page.js("(()=>{const e=document.querySelector('[data-start]');e.value='-1';e.dispatchEvent(new Event('input'));return true})()")
                check(page.js("document.getElementById('export').disabled&&document.getElementById('scrub').disabled&&!document.getElementById('output').value"),'stale export enabled')
                page.js("document.getElementById('preview').click()")
                check(page.js("document.getElementById('export').disabled&&!document.querySelector('[data-ace-mechanical=robot] svg')"),'invalid sequence rendered/exported')
                report['studio']={'preview':True,'export':True,'staleInvalidated':True,'invalidRejected':True}
        report['status']='PASS';report['negativeControls']=6
    except Exception as exc:report['error']=str(exc);raise
    finally:(a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report))
if __name__=='__main__':main()
