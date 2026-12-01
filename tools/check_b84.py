#!/usr/bin/env python3
"""Independent real-Chrome B8.2/3 geometry, mixed-contact and seek oracle."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from chrome_run import Page45

ROOT = Path(__file__).resolve().parents[1]
SETUP = r"""(() => {
  if(document.title!=='DONE'||!window.aceB84)throw Error('preview startup: '+document.getElementById('status')?.textContent);
  const scene=aceB84;
  const finite=x=>typeof x==='number'&&Number.isFinite(x);
  const point=(e,x,y)=>{const q=new DOMPoint(x,y).matrixTransform(e.getScreenCTM());return {x:q.x,y:q.y}};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const boxCenter=e=>{const b=e.getBBox();return point(e,b.x+b.width/2,b.y+b.height/2)};
  const stage=document.getElementById('stage');
  const stageOrigin=()=>{const b=stage.getBoundingClientRect();return {x:b.left+stage.clientLeft,y:b.top+stage.clientTop}};
  function visible(e){
    for(let n=e;n&&n.tagName!=='svg';n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}
    return !e.closest('defs,clipPath,mask,pattern,marker');
  }
  function geometry(svg){
    const attrs=['d','cx','cy','rx','ry','r','x','y','x1','y1','x2','y2','width','height','points','fill','stroke','stroke-width','opacity'];
    const nodes=[...svg.querySelectorAll('path,line,rect,circle,ellipse,polygon,polyline')].filter(visible);
    if(nodes.length<15)throw Error('empty SVG');
    return nodes.map(e=>{
      const a=attrs.map(k=>e.getAttribute(k)),t=e.getCTM(),m=[t.a,t.b,t.c,t.d,t.e,t.f];
      if(a.some(x=>x&&/(?:^|[^a-z])(?:NaN|Infinity|undefined)(?:$|[^a-z])/.test(x))||!m.every(finite))throw Error('nonfinite SVG');
      return [e.tagName,...a,...m];
    });
  }
  function stageSignature(){
    return JSON.stringify(Object.values(scene.actors).map(a=>{
      const svg=a.svg||a.rig.svg,state=a.pose?a.pose():Object.fromEntries(Object.keys(a.rig.NGHI).map(k=>[k,a.rig.s[k]]));
      return [state,geometry(svg)];
    }));
  }
  function floorError(){
    let max=0;const o=stageOrigin();
    for(const a of scene.config.actors){
      const host=scene.hosts[a.id],svg=host.querySelector('svg'),t=ACEB84.stageTransform(scene.config,a.id);
      const floor=point(svg,a.frame.w/2,a.frame.ground),want=ACEB84.stageWorld(scene.config,a.id,{x:a.frame.w/2,y:a.frame.ground});
      max=Math.max(max,dist(floor,{x:o.x+want.x,y:o.y+want.y}));
      if(Math.abs(host.getBoundingClientRect().width-t.width)>.05)throw Error(a.id+' stage scale');
      if(floor.y<o.y||floor.y>o.y+scene.config.height)throw Error(a.id+' floor outside stage');
    }
    return max;
  }
  function gap(){
    const pet=scene.actors.fox.rig.el.tnBan,gripper=scene.actors.atlas.svg.querySelector('[data-gripper="center"]');
    if(!pet||!gripper)throw Error('missing real paw/gripper');
    return dist(boxCenter(pet),boxCenter(gripper));
  }
  function mechanicalFrames(){
    const report=[];
    for(const row of scene.robots){
      const a=row.actor,checks=[];let maxContact=0,maxLength=0,maxSlide=0;
      for(const [name,args] of Object.entries(row.args)){
        const samples=new Map(),geom=new Set();
        for(const f of [0,.17,.37,.73,1,.37,.17,0]){
          const p=a.seek(name,args,f),g=geometry(a.svg),signature=JSON.stringify([p,g]);
          if(samples.has(f)&&samples.get(f)!==signature)throw Error(a.definition.id+' nondeterministic '+name);
          samples.set(f,signature);geom.add(JSON.stringify(g));
          const actual=boxCenter(a.svg.querySelector('[data-gripper="center"]')),expected=point(a.svg,p.arm.end.x,p.arm.end.y);
          if(dist(actual,expected)>.01)throw Error('mechanical gripper DOM mismatch');
          for(const j of [...p.legs,p.arm])maxLength=Math.max(maxLength,Math.abs(dist(j.root,j.joint)-j.lengths[0]),Math.abs(dist(j.joint,j.end)-j.lengths[1]));
        }
        if(geom.size<2)throw Error(a.definition.id+' no visible '+name);
        checks.push(name);
      }
      let prior=null;
      for(let i=0;i<=200;i++){
        const p=a.seek('walk',[80],i/200);
        if(p.legs.length){
          if(!p.legs.some(l=>l.planted))throw Error('lost all supports');
          for(const [j,l] of p.legs.entries()){
            const el=a.svg.querySelector('[data-foot="'+j+'"]'),b=el.getBBox(),bottom=b.y+b.height;
            if(l.planted){
              maxContact=Math.max(maxContact,Math.abs(bottom-292));
              if(prior?.legs[j].planted)maxSlide=Math.max(maxSlide,dist(prior.legs[j].end,l.end));
            }else if(bottom>292+1e-8)throw Error('foot penetration');
          }
        }else{
          const b=a.svg.querySelector('[data-track="base"]').getBBox();
          maxContact=Math.max(maxContact,Math.abs(b.y+b.height-292),Math.abs(p.wheel*14-(p.x-200)));
        }
        prior=p;
      }
      if(maxContact>1e-7||maxSlide>1e-8||maxLength>1e-8)throw Error(a.definition.id+' mechanical constraint failure '+JSON.stringify({maxContact,maxSlide,maxLength}));
      const old=a.svg.innerHTML;
      let refused=false;try{a.seek('reach',[{x:1,y:1}],1)}catch(e){refused=true}
      if(!refused||old!==a.svg.innerHTML)throw Error('invalid reach mutated rendered state');
      // Deliberate external mutation of returned definition must not influence the private rendering palette.
      a.definition.palette.shell='"><script>';
      a.seek('idle',[2],0);
      if(a.svg.querySelector('script')||/undefined|NaN|Infinity/.test(a.svg.innerHTML))throw Error('mutable definition injection');
      report.push({id:a.definition.id,actions:checks,maxContact,maxLength,maxSlide});
    }
    return report;
  }
  function mixed(){
    const samples=new Map();let maxGap=0,maxFloor=0,holds=0;
    const zs=scene.config.actors.map(x=>[x.id,x.depth,Number(scene.hosts[x.id].style.zIndex)]).sort((a,b)=>a[2]-b[2]);
    for(let i=1;i<zs.length;i++)if(zs[i][1]<zs[i-1][1])throw Error('z-order regression');
    for(const t of [0,.1,.25,.3,.4,.5,.6,.7,.75,.9,1,.5,.25,.75,.1,0]){
      const info=scene.seek(t),sig=stageSignature();
      if(samples.has(t)&&samples.get(t)!==sig)throw Error('mixed scene nondeterministic at '+t);
      samples.set(t,sig);maxFloor=Math.max(maxFloor,floorError());
      if(info.holding){const independent=gap();maxGap=Math.max(maxGap,independent);holds++;if(independent>.25||info.gap>.25)throw Error('actual paw/gripper gap '+independent);}
    }
    if(maxFloor>.25||holds<7)throw Error('mixed ground/contact missing evidence');
    scene.seek(.5);
    // Falsify the actual DOM oracle independently of the numerical stage planner.
    const grip=scene.actors.atlas.svg.querySelector('[data-gripper="center"]');
    const x=Number(grip.getAttribute('cx'));grip.setAttribute('cx',String(x+10));
    const killedGap=gap();if(killedGap<=.25)throw Error('contact mutation survived');
    scene.seek(.5);if(gap()>.25)throw Error('contact mutation recovery');
    const host=scene.hosts.atlas,top=host.style.top;host.style.top=(parseFloat(top)+8)+'px';
    const killedFloor=floorError();host.style.top=top;
    if(killedFloor<=.25||floorError()>.25)throw Error('floor mutation survived or recovery failed');
    return {actors:Object.keys(scene.actors),holdSamples:holds,maxGap,maxFloor,zOrder:zs,negativeControls:{gripperShift:killedGap,floorShift:killedFloor}};
  }
  window.b84={mechanicalFrames,mixed,sheet(kind,t){
    if(kind==='stage'){scene.seek(t);for(const r of scene.robots)r.actor.seek('idle',[2],0);}
    else for(const row of scene.robots)row.actor.seek(kind,row.args[kind],t);
    document.querySelector('h1').textContent='B8.2–B8.4 / '+kind+' / '+t;
    return true;
  }};
  return true;
})()"""

def evaluate(page, source):
    result=page.evaluate('(() => {try{return {ok:true,value:('+source+')}}catch(e){return {ok:false,error:String(e&&e.stack||e)}}})()')
    if not isinstance(result,dict) or result.get('ok') is not True:raise RuntimeError(f'Browser evidence failed: {result!r}')
    return result['value']

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',required=True,type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    report={'schemaVersion':1,'status':'UNVERIFIED','visualReview':'PENDING'}
    try:
        with tempfile.TemporaryDirectory() as work:
            output=Path(work)/'mixed.html'
            subprocess.run(['node','foundry/b84-cli.mjs','preview',str(output)],cwd=ROOT,check=True)
            with Page45(output.as_uri(),args.chrome,size=(1600,1250),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                evaluate(chrome,SETUP)
                report['mechanical']=evaluate(chrome,'b84.mechanicalFrames()')
                report['mixed']=evaluate(chrome,'b84.mixed()')
                for i,(kind,t) in enumerate([('stage',0),('stage',.5),('stage',1),('walk',.37),('turn',1),('mood',.5),('signal',.5),('reach',1)]):
                    evaluate(chrome,'b84.sheet('+json.dumps(kind)+','+str(t)+')')
                    image=chrome.capture()
                    if not image.startswith(b'\x89PNG\r\n\x1a\n') or len(image)<4096:raise RuntimeError('invalid screenshot')
                    (args.out/(str(i)+'-'+kind+'.png')).write_bytes(image)
                if chrome.errors():raise RuntimeError('browser errors: '+'; '.join(chrome.errors()[:5]))
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
        report['status']='PASS'
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc);raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'mechanicalActions':sum(len(x['actions']) for x in report['mechanical']),'mixed':report['mixed'],'screenshots':len(report['screenshots'])}))

if __name__=='__main__':main()
