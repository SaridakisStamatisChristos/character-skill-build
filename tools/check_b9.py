#!/usr/bin/env python3
"""B9: native set3d render, camera and prop contact evidence in actual Chrome."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from chrome_run import Page45

ROOT=Path(__file__).resolve().parents[1]
SETUP=r"""(() => {
 if(document.title!=='DONE'||!window.aceB9)throw Error('preview startup: '+document.getElementById('status')?.textContent);
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function point(el,x,y){const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};}
 function origin(r){const b=r.view.getBoundingClientRect();return {x:b.left+r.view.clientLeft,y:b.top+r.view.clientTop};}
 function screen(r,p){const q=r.env.project(p),o=origin(r);return {x:q.x+o.x,y:q.y+o.y};}
 function visible(e){for(let q=e;q&&q.tagName!=='svg';q=q.parentElement){const s=getComputedStyle(q);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}return !e.closest('defs,clipPath,mask,pattern,marker');}
 function geometry(svg){return [...svg.querySelectorAll('path,line,rect,circle,ellipse,polygon,polyline')].filter(visible).map(e=>{
   const a=['d','cx','cy','rx','ry','r','x','y','x1','y1','x2','y2','width','height','points','fill','stroke','opacity'].map(k=>e.getAttribute(k));
   const t=e.getScreenCTM(),m=[t.a,t.b,t.c,t.d,t.e,t.f];
   if(!m.every(finite)||a.some(x=>x&&/(?:^|[^a-z])(?:NaN|Infinity|undefined)(?:$|[^a-z])/.test(x)))throw Error('non-finite real SVG');
   return [e.tagName,...a,...m];
 });}
 function bbox(el){const b=el.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height};}
 function within(b,v,pad=2){return b.left>=v.left-pad&&b.right<=v.right+pad&&b.top>=v.top-pad&&b.bottom<=v.bottom+pad;}
 function signature(r){
   const actors=[r.main,r.partner,r.pet].map(a=>[a.rig.s.x,a.rig.s.seat,a.rig.s.mo,geometry(a.rig.svg)]);
   const props=[...r.env.props.values()].map(p=>geometry(p.host.querySelector('svg')));
   return JSON.stringify([r.env.set.camera,actors,props,r.robot?geometry(r.robot.svg):null,r.objectHost?geometry(r.objectHost.querySelector('svg')):null]);
 }
 function check(r){
   const view=bbox(r.view),marks=[],objects=[];
   for(const name of ['center','partner','seat','interaction']){
     const m=r.env.mark(name),p=screen(r,[m.x,0,m.z]);
     if(!finite(p.x)||!finite(p.y)||p.x<view.left||p.x>view.right||p.y<view.top||p.y>view.bottom)throw Error(r.selection.id+' inaccessible mark '+name+' '+JSON.stringify(p));
     marks.push({name,x:p.x-view.left,y:p.y-view.top});
   }
   for(const [id,p] of r.env.props){
     const svg=p.host.querySelector('svg'),v=svg.viewBox.baseVal,b=svg.getBBox();
     if(!b.width||!b.height||b.x<-.01||b.y<-.01||b.x+b.width>v.width+.01||b.y+b.height>v.height+.01)throw Error('prop drawing outside declared frame '+id+' '+JSON.stringify([b.x,b.y,b.width,b.height,v.width,v.height]));
     const bottom=point(svg,v.width/2,v.height),expected=screen(r,[p.spot.x,0,p.spot.z]),gap=dist(bottom,expected);
     if(gap>2.5)throw Error('floating prop '+id+' '+gap);
     objects.push({id,prop:p.profile.id,groundError:gap,geometryNodes:geometry(svg).length,anchor:p.anchor});
   }
   for(const [id,a] of [['main',r.main],['partner',r.partner],['pet',r.pet]]){
     const head=a.rig.el.dau?.getBoundingClientRect();
     if(!head||head.width<=0||head.height<=0||!within(head,view,3))throw Error(r.selection.id+' clipped actor head '+id+' '+JSON.stringify(bbox(a.rig.el.dau)));
     if(geometry(a.rig.svg).length<20)throw Error('empty actor '+id);
   }
   const caption=bbox(r.captions),css=getComputedStyle(r.captions);
   if(!within(caption,view)||css.color!=='rgb(255, 255, 255)'||css.backgroundColor!=='rgb(23, 33, 43)'||parseFloat(css.fontSize)<18||r.captions.getAttribute('role')!=='status')throw Error('caption contrast/layout/accessibility');
   return {id:r.selection.id,aspect:r.selection.aspect,mood:r.selection.lighting,marks,objects,actorIdentity:[r.main.definition.visualFingerprint,r.partner.definition.visualFingerprint,r.pet.visualFingerprint],caption:{font:css.fontSize,color:css.color,background:css.backgroundColor}};
 }
 function allProps(){
   const root=document.createElement('div');Object.assign(root.style,{position:'absolute',left:'-10000px',top:'0',width:'500px',height:'500px'});document.body.append(root);
   const failures=[],rows=[];
   try{
     for(const p of aceB9.catalog.props){
       root.innerHTML=ACEB9.renderEnvironmentProp(p.id);
       const svg=root.querySelector('svg'),v=svg.viewBox.baseVal,b=svg.getBBox();
       if(!b.width||!b.height||b.x<-.01||b.y<-.01||b.x+b.width>v.width+.01||b.y+b.height>v.height+.01)failures.push({id:p.id,bounds:[b.x,b.y,b.width,b.height],frame:[v.width,v.height]});
       if(Math.abs(b.y+b.height-v.height)>.01)failures.push({id:p.id,reason:'base does not reach floor'});
       if(p.id==='storage_chest'&&Math.abs(b.y)>.01)failures.push({id:p.id,reason:'grasp top not at declared anchor'});
       rows.push({id:p.id,bounds:[b.x,b.y,b.width,b.height],frame:[v.width,v.height]});
     }
   }finally{root.remove();}
   if(failures.length)throw Error('prop atlas bounds '+JSON.stringify(failures));
   return rows;
 }
 function scene(id,aspect,mood){
   const r=aceB9.create(id,aspect,mood),samples=new Map();let value;
   for(const t of [0,.37,1,.37,0]){
     r.seek(t);const s=signature(r);if(samples.has(t)&&samples.get(t)!==s)throw Error(id+' nondeterministic camera seek '+t);samples.set(t,s);value=check(r);
   }
   r.seek(0);return value;
 }
 function demo(){
   const r=aceB9.create('home','16:9','day',true),samples=new Map();let maxGrip=0,maxFloor=0,hold=0;
   for(const t of [0,.1,.25,.3,.4,.5,.6,.7,.75,.9,1,.5,.25,.75,.1,0]){
     const info=r.seek(t),sig=signature(r);
     if(samples.has(t)&&samples.get(t)!==sig)throw Error('interaction seek mismatch '+t);samples.set(t,sig);
     const o=r.objectHost.querySelector('svg'),v=o.viewBox.baseVal,top=point(o,v.width/2,0),bottom=point(o,v.width/2,v.height);
     const g=r.robot.svg.querySelector('[data-gripper="center"]'),b=g.getBBox(),hand=point(g,b.x+b.width/2,b.y+b.height/2);
     if(info.holding){maxGrip=Math.max(maxGrip,dist(top,hand));hold++;if(dist(top,hand)>2.5)throw Error('grasp contact '+dist(top,hand));}
     else{const expected=screen(r,[info.groundX,0,r.objectSpot.z]);maxFloor=Math.max(maxFloor,dist(bottom,expected));if(dist(bottom,expected)>2.5)throw Error('put-down ground contact '+dist(bottom,expected));}
   }
   // Explicit native step boundary oracles: enter, walk, sit, stand and exit.
   const rows=r.tl.data.steps.map(s=>({name:s.name,start:s.start,duration:s.duration}));
   const required=['enter','walk','sitDown','standUp','exit'];
   for(const name of required)if(!rows.some(s=>s.name===name&&s.duration>0))throw Error('missing native action '+name);
   function end(name){const s=rows.find(x=>x.name===name);r.seek((s.start+s.duration)/r.tl.duration());return {x:r.main.rig.s.x,seat:r.main.rig.s.seat,opacity:r.main.rig.s.mo};}
   const entered=end('enter'),walked=end('walk'),sat=end('sitDown'),stood=end('standUp'),exited=end('exit');
   if(Math.abs(entered.x)>.1||Math.abs(walked.x-r.walkDistance)>.1||sat.seat<.95||stood.seat>.05||exited.opacity>.05)throw Error('native step endpoints '+JSON.stringify({entered,walked,sat,stood,exited}));
   // B9 SVG props use native stand() billboards. The lit native box path
   // has a pre-existing incompatibility: lamp glow actors above the top of
   // the box satisfy its onTop predicate and interrupt box layer insertion.
   // Preserve the actual product path and test legacy solids separately.
   r.seek(.35);
   const body=r.main.rig.shotBox('full'),svgMain=r.main.rig.svg;
   const lower=point(svgMain,body.x+body.width/2,body.y+body.height*.83);
   const z=-100;
   const q0=screen(r,[0,45,z]),q1=screen(r,[100,45,z]);
   const centerX=(lower.x-q0.x)*100/(q1.x-q0.x);
   const foreground=r.env.placeProp('foreground_probe','storage_chest',centerX,z);
   r.env.set.update();
   const actorAt=r.env.project([r.mainSpot.x+r.main.rig.s.x*300/470,0,r.mainSpot.z]),boxAt=r.env.project([centerX,0,z]);
   const personBounds=bbox(svgMain),art=foreground.host.querySelector('svg'),vb=art.viewBox.baseVal;
   const painted=art.getBBox(),p0=point(art,painted.x,painted.y),p1=point(art,painted.x+painted.width,painted.y+painted.height);
   const b={left:Math.min(p0.x,p1.x),right:Math.max(p0.x,p1.x),top:Math.min(p0.y,p1.y),bottom:Math.max(p0.y,p1.y)};
   const overlap=Math.min(b.right,personBounds.right)>Math.max(b.left,personBounds.left)&&Math.min(b.bottom,personBounds.bottom)>Math.max(b.top,personBounds.top);
   if(!overlap||!(boxAt.depth>actorAt.depth))throw Error('foreground fixture lacks screen overlap or nearer camera depth');
   const depth=Number(getComputedStyle(foreground.host).zIndex),actorDepth=Number(getComputedStyle(svgMain.parentElement).zIndex);
   if(!finite(depth)||!finite(actorDepth)||depth<=actorDepth)throw Error('native SVG foreground occlusion ordering '+JSON.stringify({depth,actorDepth}));
   // Verify that the painted foreground prop really wins hit testing at
   // overlapping opaque geometry, not only an abstract z-index comparison.
   let hit=false;
   for(let iy=1;iy<10&&!hit;iy++)for(let ix=1;ix<10&&!hit;ix++){
     const x=b.left+(b.right-b.left)*ix/10,y=b.top+(b.bottom-b.top)*iy/10;
     if(x<personBounds.left||x>personBounds.right||y<personBounds.top||y>personBounds.bottom)continue;
     const stack=document.elementsFromPoint(x,y),front=stack.findIndex(e=>foreground.host.contains(e)),back=stack.findIndex(e=>svgMain.parentElement.contains(e));
     if(front>=0&&back>front)hit=true;
   }
   if(!hit)throw Error('foreground did not win actual screen hit test');
   // Negative control: duplicate and out-of-bounds placements fail before DOM mutation.
   const count=r.env.props.size;
   for(const args of [['foreground_probe','storage_chest',0,0],['outside','storage_chest',1e6,0],['unsafe','<svg>',0,0]]){
     let rejected=false;try{r.env.placeProp(...args)}catch(e){rejected=true}
     if(!rejected||r.env.props.size!==count)throw Error('invalid prop placement mutated scene');
   }
   // Mutation: displacement of a physical prop must be detected by the independent DOM ground oracle.
   r.seek(1);const svg=r.objectHost.querySelector('svg'),v=svg.viewBox.baseVal;
   const good=dist(point(svg,v.width/2,v.height),screen(r,[r.objectSpot.x,0,r.objectSpot.z]));
   r.objectSpot.y=12;r.env.set.update();const bad=dist(point(svg,v.width/2,v.height),screen(r,[r.objectSpot.x,0,r.objectSpot.z]));
   r.seek(1);if(good>2.5||bad<=2.5)throw Error('floating prop negative control survived');
   return {steps:rows,entered,walked,sat,stood,exited,holdSamples:hold,maxGrip,maxFloor,negativeControl:bad,occlusion:{depth,actorDepth,overlap,hit,boxCameraDepth:boxAt.depth,actorCameraDepth:actorAt.depth,mode:'native SVG billboard'}};
 }
 function legacySolid(){
   // Outdoor scene has no elevated lamp sprites; retain native solid box
   // occlusion as an independent compatibility gate, without modifying runtime.
   const r=aceB9.create('park','16:9','day');
   r.seek(0);
   const body=r.main.rig.shotBox('full'),svg=r.main.rig.svg;
   const lower=point(svg,body.x+body.width/2,body.y+body.height*.83);
   const z=-100,h=125,w=160,q0=screen(r,[0,h/2,z]),q1=screen(r,[100,h/2,z]);
   const x=(lower.x-q0.x)*100/(q1.x-q0.x)-w/2;
   const solid=r.env.set.box({x,z,width:w,depth:55,height:h,colors:'#596f68',name:'solid_regression'});
   r.env.set.update();
   const depth=Number(getComputedStyle(solid.group.parentElement).zIndex),actorDepth=Number(getComputedStyle(svg.parentElement).zIndex);
   const rect=bbox(svg),overlap=[...solid.group.children].map(bbox).some(b=>b.width>0&&b.height>0&&Math.min(b.right,rect.right)>Math.max(b.left,rect.left)&&Math.min(b.bottom,rect.bottom)>Math.max(b.top,rect.top));
   if(!overlap||!finite(depth)||!finite(actorDepth)||depth<=actorDepth)throw Error('native outdoor solid foreground '+JSON.stringify({depth,actorDepth,overlap}));
   return {depth,actorDepth,overlap,mode:'native solid without elevated light sprites'};
 }
 function transition(){
   const a=ACEB9.selectEnvironment({id:'home'}),b=ACEB9.selectEnvironment({id:'library'}),samples=new Map();
   for(const t of [0,.25,.5,.75,1,.25,.5,0]){
     const v=aceB9.transition(a,b,t),expected=t<.5?a.id:b.id;
     if(v.id!==expected||Math.abs(v.opacity-Math.abs(2*t-1))>1e-8)throw Error('transition');
     if(samples.has(t)&&samples.get(t)!==JSON.stringify(v))throw Error('transition seek');
     samples.set(t,JSON.stringify(v));
   }return {samples:samples.size,kind:'fade through matte'};
 }
 window.b9={allProps,scene,demo,legacySolid,transition};return true;
})()"""

def evaluate(page, source):
    v=page.evaluate('(() => {try{return {ok:true,value:('+source+')}}catch(e){return {ok:false,error:String(e&&e.stack||e)}}})()')
    if not isinstance(v,dict) or v.get('ok') is not True:raise RuntimeError(f'Browser evidence failed: {v!r}')
    return v['value']

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome',required=True)
    parser.add_argument('--out',required=True,type=Path)
    args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=False)
    report={'schemaVersion':1,'status':'UNVERIFIED','visualReview':'PENDING','scenes':[]}
    def capture(chrome,name):
        data=chrome.capture()
        if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data)<4096:raise RuntimeError('invalid screenshot '+name)
        (args.out/(name+'.png')).write_bytes(data)
    try:
        with tempfile.TemporaryDirectory() as work:
            output=Path(work)/'gallery.html'
            subprocess.run(['node','foundry/b9-cli.mjs','preview','home',str(output)],cwd=ROOT,check=True)
            with Page45(output.as_uri(),args.chrome,size=(1200,1200),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                evaluate(chrome,SETUP)
                report['props']=evaluate(chrome,'b9.allProps()')
                ids=evaluate(chrome,'aceB9.catalog.environments.map(e=>e.id)')
                failures=[]
                for name in ids:
                    for aspect in ['16:9','9:16']:
                        try:
                            result=evaluate(chrome,'b9.scene('+','.join(json.dumps(v) for v in (name,aspect,'day'))+')')
                            report['scenes'].append(result);capture(chrome,name+'-'+aspect.replace(':','x'))
                        except Exception as exc:
                            failures.append({'scene':name,'aspect':aspect,'error':str(exc)})
                identity=report['scenes'][0]['actorIdentity'] if report['scenes'] else None
                if any(r['actorIdentity']!=identity for r in report['scenes']):raise RuntimeError('identity drift')
                report['lighting']=[]
                for mood in ['evening','night']:
                    result=evaluate(chrome,'b9.scene("cafe","16:9",'+json.dumps(mood)+')')
                    if result['actorIdentity']!=identity:raise RuntimeError('lighting identity drift')
                    report['lighting'].append(result);capture(chrome,'cafe-'+mood)
                try:
                    report['interaction']=evaluate(chrome,'b9.demo()')
                    for t in [0,.35,.5,.7,1]:
                        evaluate(chrome,'aceB9.current().seek('+str(t)+')');capture(chrome,'interaction-'+str(t))
                except Exception as exc:
                    failures.append({'gate':'interaction','error':str(exc)})
                try:
                    report['legacySolid']=evaluate(chrome,'b9.legacySolid()')
                except Exception as exc:
                    failures.append({'gate':'legacySolid','error':str(exc)})
                try:
                    report['transition']=evaluate(chrome,'b9.transition()')
                except Exception as exc:
                    failures.append({'gate':'transition','error':str(exc)})
                report['failures']=failures
                if failures:raise RuntimeError('B9 independent gate failures: '+json.dumps(failures))
                if chrome.errors():raise RuntimeError('browser errors: '+'; '.join(chrome.errors()[:5]))
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
        if len(report['scenes'])!=100 or len(report['screenshots'])!=107:raise RuntimeError('incomplete scene evidence')
        report['status']='PASS'
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc);raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'scenes':len(report['scenes']),'screenshots':len(report['screenshots']),'interaction':report['interaction']}))
if __name__=='__main__':main()
