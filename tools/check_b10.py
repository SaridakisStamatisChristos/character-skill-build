#!/usr/bin/env python3
"""Actual Chrome: every B10 composite, every camera, independent state/DOM and cue gates."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from chrome_run import Page45

ROOT=Path(__file__).resolve().parents[1]
SETUP=r"""(() => {
 if(document.title!=='DONE'||!window.aceB10)throw Error('preview startup: '+document.getElementById('status')?.textContent);
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function point(el,x,y){const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};}
 function visible(e){
   for(let q=e;q&&q.tagName!=='svg';q=q.parentElement){const s=getComputedStyle(q);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||Number(s.opacity)===0)return false;}
   return !e.closest('defs,clipPath,mask,pattern,marker');
 }
 function geometry(rig){
   const svg=rig.svg;
   if(!svg||!svg.isConnected)throw Error('detached actor');
   const nodes=[...svg.querySelectorAll('path,line,rect,circle,ellipse,polygon,polyline')].filter(visible);
   if(rig.s.mo>.95&&nodes.length<20)throw Error('empty visible actor');
   return nodes.map(e=>{
     const attrs=['d','cx','cy','rx','ry','r','x','y','x1','y1','x2','y2','width','height','points','fill','stroke','opacity'].map(k=>e.getAttribute(k));
     const m=e.getCTM(),t=[m.a,m.b,m.c,m.d,m.e,m.f];
     if(!t.every(finite)||attrs.some(x=>x&&/(?:^|[^a-z])(?:NaN|Infinity|undefined)(?:$|[^a-z])/.test(x)))throw Error('invalid visible geometry');
     return [e.tagName,...attrs,...t];
   });
 }
 function sample(rig){
   const state=Object.fromEntries(Object.keys(rig.NGHI).map(k=>[k,rig.s[k]]));
   if(Object.values(state).some(x=>typeof x==='number'&&!finite(x)))throw Error('nonfinite state');
   return {state,geometry:geometry(rig)};
 }
 function signature(rigs){return JSON.stringify(rigs.map(sample));}
 function posture(s){return Math.max(0,s.seat||0,s.ngoi||0,s.nam||0,s.lie42e||0,s.kneel||0,s.ride||0,s.floor42e||0);}
 function post(e,r,baseline){
   const s=r.s,p=e.post;
   if(Math.abs(s.x-p.localX)>.25||Math.abs(s.mo-(p.visible?1:0))>.05||posture(s)>.08||Math.abs(s.mieng-baseline.mieng)>.08)throw Error(e.id+' postcondition '+JSON.stringify({x:s.x,mo:s.mo,posture:posture(s),mouth:s.mieng,restMouth:baseline.mieng,expected:p}));
   if(p.itemR&&Math.abs(s.itemR-(p.itemR==='hidden'?0:1))>.05)throw Error(e.id+' item postcondition '+s.itemR);
 }
 function partnerAlignment(r){
   if(!r.partner)return null;
   const ctl=r.controller,id=ctl.id,turns=ctl.conversation?.turns||[];
   if(turns.length<2||!turns.some(a=>turns.some(b=>a.rig!==b.rig&&Math.min(a.end,b.end)-Math.max(a.start,b.start)>.05)))throw Error(id+' missing synchronized partner activity');
   if(!['ace_b10_two_way_handshake','ace_b10_shared_high_five','ace_b10_cup_handoff','ace_b10_pet_reassurance'].includes(id))return {overlap:true};
   function hands(rig){return ['L','R'].map(k=>rig.el['coTay'+k]||rig.el['ban'+k]).filter(x=>x&&visible(x)).map(x=>x.getBoundingClientRect()).filter(x=>x.width>0&&x.height>0);}
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom));
   let minimum=Infinity;
   // Actual screen-space hand/hand or hand/head gap over the first paired beat.
   const last=Math.min(ctl.duration,Math.max(...turns.slice(0,2).map(t=>t.end)));
   for(let i=0;i<=100;i++){
     r.seek(last*i/100/ctl.duration);
     const a=hands(r.main.rig),b=id==='ace_b10_pet_reassurance'?[r.partner.rig.el.dau.getBoundingClientRect()]:hands(r.partner.rig);
     for(const x of a)for(const y of b)minimum=Math.min(minimum,gap(x,y));
   }
   if(!finite(minimum)||minimum>12)throw Error(id+' rendered partner contact gap '+minimum);
   return {overlap:true,minimumGap:minimum};
 }
 function act(id){
   const r=aceB10.acting(id),ctl=r.controller,e=ctl.definition,rigs=ctl.rigs,baseline={...r.main.rig.NGHI};
   if(e.requirements.stageProps.includes('raised_pet_platform')){const platform=r.plane.querySelector('[data-stage-prop=raised_pet_platform]');const svg=r.partner.rig.el.dau.ownerSVGElement;const pt=new DOMPoint(200,292).matrixTransform(svg.getScreenCTM());if(!platform||Math.abs(pt.y-platform.getBoundingClientRect().top)>.5)throw Error('raised platform floor alignment');}
   let initial=null,previous=null,maxDelta=0;const samples=new Map(),frames=new Set();
   // Verify absolute seek through the real native timelines, not a separately
   // generated pose table. Non-monotone ordering stresses seek and reentry.
   for(const t of [0,.17,.37,.73,1,.37,.17,0,.91,.53,.91,1]){
     r.seek(t);const s=signature(rigs);
     if(samples.has(t)&&samples.get(t)!==s)throw Error(id+' nondeterministic seek '+t);
     samples.set(t,s);frames.add(s);
   }
   if(frames.size<3)throw Error(id+' no meaningful acting motion');
   r.seek(1);post(e,r.main.rig,baseline);
   if(r.partner&&e.requirements.partnerItems.R&&e.post.itemR==='hidden'&&r.partner.rig.s.itemR<.95)throw Error(id+' recipient did not retain item');
   // Sample at native temporal step boundaries and across continuous motion.
   // Native entry/exit explicitly allow a transition into/out of the frame.
   for(let i=0;i<=40;i++){
     r.seek(i/40);const x=r.main.rig.s.x;
     if(previous!==null)maxDelta=Math.max(maxDelta,Math.abs(x-previous));
     previous=x;
   }
   const permitted=e.steps.some(s=>Array.isArray(s)&&['enter','exit'].includes(s[0]))?400:100;
   if(maxDelta>permitted)throw Error(id+' excessive discontinuity '+maxDelta);
   const alignment=partnerAlignment(r);
   r.seek(.4);let locked=false,midRelease=false;
   try{ACEB10.createActingController(VGCharacter,id,r.main.rig,{}, {partner:r.partner?.rig,clearance:350,items:e.requirements.items,partnerItems:e.requirements.partnerItems,stageProps:e.requirements.stageProps})}catch(x){locked=/ownership conflict/.test(String(x));}
   try{ctl.release()}catch(x){midRelease=/boundary/.test(String(x));}
   if(!locked||!midRelease||ctl.pause()!==.4)throw Error(id+' interruption ownership contract');
   const paused=signature(rigs);r.seek(.4);if(signature(rigs)!==paused)throw Error(id+' pause/reentry drift');
   r.seek(0);
   // Next actor creation releases at start and restores the original mark.
   return {id,family:e.family,category:e.category,duration:ctl.duration,distinctSamples:frames.size,maxDelta,partner:!!r.partner,alignment,stepCount:e.steps.length};
 }
 function rect(r){return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};}
 function box(svg,b){const p=point(svg,b.x,b.y),q=point(svg,b.x+b.width,b.y+b.height);return {left:Math.min(p.x,q.x),right:Math.max(p.x,q.x),top:Math.min(p.y,q.y),bottom:Math.max(p.y,q.y)};}
 function inside(b,v,pad=3){return b.left>=v.left-pad&&b.right<=v.right+pad&&b.top>=v.top-pad&&b.bottom<=v.bottom+pad;}
 function caption(r){
   const c=document.getElementById('caption'),b=rect(c.getBoundingClientRect()),v=rect(r.frame.getBoundingClientRect()),s=getComputedStyle(c);
   if(c.textContent&&(!inside(b,v,3)||s.color!=='rgb(255, 255, 255)'||s.backgroundColor!=='rgb(23, 33, 43)'||parseFloat(s.fontSize)<18))throw Error('caption bounds/contrast');
   return b;
 }
 function flat(id,aspect='16:9'){
   const r=aceB10.cameraStage(id,aspect),c=r.controller,seen=new Map(),v=rect(r.frame.getBoundingClientRect());
   for(const t of [0,.23,.5,.77,1,.5,.23,0]){
     const p=r.seek(t),sig=JSON.stringify([p,r.plane.style.transform]);
     if(seen.has(t)&&seen.get(t)!==sig)throw Error(id+' camera seek drift');seen.set(t,sig);
     caption(r);
   }
   const keys=c.targets.map((k,i)=>c.targets.length===1?0:c.definition.transition==='cut_sequence'?(i+.5)/c.targets.length:i/(c.targets.length-1));
   for(const [i,t] of keys.entries()){
     r.seek(t);const k=c.targets[i],subjects=k.kind==='wide'?r.cast.group:k.subjects;
     if(!subjects.length)throw Error(id+' no subjects');
     for(const a of subjects){
       const b=box(a.svg,a.shotBox(k.kind==='wide'?'full':k.kind));
       if(!inside(b,v,4))throw Error(id+' subject clipped '+aspect+' '+JSON.stringify(b));
       const head=rect(a.el.dau.getBoundingClientRect());if(!inside(head,v,4)||head.width<=0)throw Error(id+' actual head clipped '+aspect);
     }
   }
   return {id,aspect,targets:c.targets.map(k=>({role:k.role,kind:k.kind,target:k.target,subjects:k.subjects.map(a=>a.publicId)})),distinct: new Set(seen.values()).size};
 }
 function world(id,aspect='16:9',env='classroom'){
   const r=aceB10.worldStage(id,aspect,env),v=rect(r.frame.getBoundingClientRect()),seen=new Map(),poses=[];
   for(const t of [0,.17,.37,.53,.73,1,.37,.17,0]){
     const pose=r.seek(t),snapshot=[pose,[r.main.rig,r.partner.rig,r.pet.rig].map(sample),document.getElementById('caption').textContent],sig=JSON.stringify(snapshot);
     if(seen.has(t)&&seen.get(t)!==sig){function diff(a,b,path='seen.set(t,sig);poses.push(pose);
     for(const a of [r.main,r.partner,r.pet]){
       const h=rect(a.rig.el.dau.getBoundingClientRect());
       if(h.width<=0||h.height<=0||!inside(h,v,4))throw Error(id+' world head clipped '+aspect);
     }
     caption(r);
     if(id==='follow_mark'&&Math.abs(pose.x-r.main.rig.s.x*300/470)>1e-8)throw Error('tracking missed actual moving subject');
   }
   return {id,aspect,environment:env,poses,distinct:new Set(poses.map(JSON.stringify)).size};
 }
 function lips(){
   const r=aceB10.worldStage('follow_mark','16:9','classroom'),lines=r.captions.data.lines,step=r.talk.turns.flatMap(x=>x.steps).find(x=>x.name==='speakCues');
   if(!step||!lines.some(l=>l.text==='Observe the shape.')||!lines.some(l=>l.text==='I see the difference.')||!lines.some(l=>l.text==='Compare before you conclude.'))throw Error('native speech/subtitle metadata incomplete');
   const read=t=>{r.seek((step.start+t)/r.duration);return {mouth:r.main.rig.s.mieng,caption:document.getElementById('caption').textContent,geometry:JSON.stringify(geometry(r.main.rig))};};
   const closed=read(.15),open=read(.52),closed2=read(1.95),repeat=read(.52);
   if(open.mouth<closed.mouth+.2||Math.abs(closed2.mouth-closed.mouth)>.15||open.geometry===closed.geometry||JSON.stringify(open)!==JSON.stringify(repeat)||!open.caption.includes('Observe the shape.'))throw Error('cue/visible mouth/caption timing '+JSON.stringify({closed:closed.mouth,open:open.mouth,closed2:closed2.mouth,caption:open.caption,start:step.start}));
   if(lines.some(l=>!finite(l.start)||!finite(l.end)||l.start<0||l.end<l.start||l.end>r.duration+.35))throw Error('caption timeline bounds');
   r.seek(1);
   if(Math.abs(r.main.rig.s.x)>.25||posture(r.main.rig.s)>.08)throw Error('educational scene final mark');
   return {duration:r.duration,cueStart:step.start,cueDuration:r.cues.metadata.duration,closed:closed.mouth,open:open.mouth,closed2:closed2.mouth,lines:lines.map(({start,end,text})=>({start,end,text}))};
 }
 function negatives(){
   const r=aceB10.acting('ace_b10_sip_then_converse'),e=r.controller.definition;
   const host=document.createElement('div');Object.assign(host.style,{width:'400px',height:'470px',position:'absolute',left:'-10000px'});document.body.append(host);
   r.seek(0);const rig=r.main.rig,other=VGCharacter.createCharacter(host,{id:'default',config:null});
   const tests=[
    ()=>ACEB10.createActingController(VGCharacter,'unknown',rig,{}, {clearance:350}),
    ()=>ACEB10.createActingController(VGCharacter,'ace_b10_sip_then_converse',other.rig,{}, {clearance:350,items:{R:'cup'}}),
    ()=>ACEB10.createActingController(VGCharacter,'ace_b10_two_way_handshake',other.rig,{}, {clearance:350}),
    ()=>ACEB10.createActingController(VGCharacter,e.id,rig,{text:'<svg>'},{clearance:350,items:e.requirements.items}),
    ()=>r.seek(NaN),()=>r.seek(-1)
   ];
   let rejected=0;for(const f of tests){try{f()}catch(e){rejected++;}}
   host.remove();if(rejected!==tests.length)throw Error('adversarial boundary survived');
   return rejected;
 }
 window.b10={act,flat,world,lips,negatives};return true;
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
    report={'schemaVersion':1,'status':'UNVERIFIED','visualReview':'PENDING','actions':[],'cameras':[],'failures':[]}
    def capture(chrome,name):
        data=chrome.capture()
        if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data)<4096:raise RuntimeError('invalid screenshot '+name)
        (args.out/(name+'.png')).write_bytes(data)
    def attempt(gate,fn):
        try:return fn()
        except Exception as exc:
            report['failures'].append({'gate':gate,'error':str(exc)})
            return None
    try:
        with tempfile.TemporaryDirectory() as work:
            output=Path(work)/'atelier.html'
            subprocess.run(['node','foundry/b10-cli.mjs','preview',str(output)],cwd=ROOT,check=True)
            with Page45(output.as_uri(),args.chrome,size=(1200,1200),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                evaluate(chrome,SETUP)
                ids=evaluate(chrome,'aceB10.catalog.map(e=>e.id)')
                capture_ids={'ace_b10_attentive_answer','ace_b10_two_way_handshake','ace_b10_shared_high_five','ace_b10_cup_handoff','ace_b10_pet_reassurance','ace_b10_historical_deference','ace_b10_happy_arrival'}
                for name in ids:
                    row=attempt(name,lambda name=name:evaluate(chrome,'b10.act('+json.dumps(name)+')'))
                    if row:
                        report['actions'].append(row)
                        if name in capture_ids:
                            evaluate(chrome,'aceB10.current().seek(.5)');capture(chrome,name)
                cameras=evaluate(chrome,'aceB10.cameras.map(e=>[e.id,e.engine])')
                for name,engine in cameras:
                    mode='flat' if engine=='native_shot' else 'world'
                    row=attempt(name,lambda name=name,mode=mode:evaluate(chrome,'b10.'+mode+'('+json.dumps(name)+')'))
                    if row:report['cameras'].append(row)
                for name,engine in [('two_shot_dialogue','flat'),('group_tableau','flat'),('speaker_close','flat'),('follow_mark','world'),('dolly_in','world')]:
                    row=attempt(name+'-portrait',lambda name=name,engine=engine:evaluate(chrome,'b10.'+engine+'('+json.dumps(name)+',"9:16")'))
                    if row:
                        report['cameras'].append(row);evaluate(chrome,'aceB10.current().seek(.5)');capture(chrome,name+'-portrait')
                report['speech']=attempt('speech',lambda:evaluate(chrome,'b10.lips()'))
                if report['speech']:
                    evaluate(chrome,'aceB10.current().seek(.4)');capture(chrome,'education-scene')
                report['negativeControls']=attempt('negativeControls',lambda:evaluate(chrome,'b10.negatives()'))
                if chrome.errors():report['failures'].append({'gate':'browserConsole','error':'; '.join(chrome.errors()[:10])})
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
        if report['failures'] or len(report['actions'])!=100 or len(report['cameras'])!=35 or not report['speech'] or report['negativeControls']!=6 or len(report['screenshots'])!=13:
            raise RuntimeError('B10 independent gate failures: '+json.dumps(report['failures']))
        report['status']='PASS'
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc);raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'actions':len(report['actions']),'cameras':len(report['cameras']),'screenshots':len(report['screenshots']),'speech':report['speech']}))
if __name__=='__main__':main()
){if(JSON.stringify(a)===JSON.stringify(b))return null;if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const z=diff(a[k],b[k],path+'.'+k);if(z)return z;}}return {path,before:a,after:b};}throw Error(id+' world seek drift '+t+' '+JSON.stringify(diff(JSON.parse(seen.get(t)),snapshot)));}seen.set(t,sig);poses.push(pose);
     for(const a of [r.main,r.partner,r.pet]){
       const h=rect(a.rig.el.dau.getBoundingClientRect());
       if(h.width<=0||h.height<=0||!inside(h,v,4))throw Error(id+' world head clipped '+aspect);
     }
     caption(r);
     if(id==='follow_mark'&&Math.abs(pose.x-r.main.rig.s.x*300/470)>1e-8)throw Error('tracking missed actual moving subject');
   }
   return {id,aspect,environment:env,poses,distinct:new Set(poses.map(JSON.stringify)).size};
 }
 function lips(){
   const r=aceB10.worldStage('follow_mark','16:9','classroom'),lines=r.captions.data.lines,step=r.talk.turns.flatMap(x=>x.steps).find(x=>x.name==='speakCues');
   if(!step||!lines.some(l=>l.text==='Observe the shape.')||!lines.some(l=>l.text==='I see the difference.')||!lines.some(l=>l.text==='Compare before you conclude.'))throw Error('native speech/subtitle metadata incomplete');
   const read=t=>{r.seek((step.start+t)/r.duration);return {mouth:r.main.rig.s.mieng,caption:document.getElementById('caption').textContent,geometry:JSON.stringify(geometry(r.main.rig))};};
   const closed=read(.15),open=read(.52),closed2=read(1.95),repeat=read(.52);
   if(open.mouth<closed.mouth+.2||Math.abs(closed2.mouth-closed.mouth)>.15||open.geometry===closed.geometry||JSON.stringify(open)!==JSON.stringify(repeat)||!open.caption.includes('Observe the shape.'))throw Error('cue/visible mouth/caption timing '+JSON.stringify({closed:closed.mouth,open:open.mouth,closed2:closed2.mouth,caption:open.caption,start:step.start}));
   if(lines.some(l=>!finite(l.start)||!finite(l.end)||l.start<0||l.end<l.start||l.end>r.duration+.35))throw Error('caption timeline bounds');
   r.seek(1);
   if(Math.abs(r.main.rig.s.x)>.25||posture(r.main.rig.s)>.08)throw Error('educational scene final mark');
   return {duration:r.duration,cueStart:step.start,cueDuration:r.cues.metadata.duration,closed:closed.mouth,open:open.mouth,closed2:closed2.mouth,lines:lines.map(({start,end,text})=>({start,end,text}))};
 }
 function negatives(){
   const r=aceB10.acting('ace_b10_sip_then_converse'),e=r.controller.definition;
   const host=document.createElement('div');Object.assign(host.style,{width:'400px',height:'470px',position:'absolute',left:'-10000px'});document.body.append(host);
   r.seek(0);const rig=r.main.rig,other=VGCharacter.createCharacter(host,{id:'default',config:null});
   const tests=[
    ()=>ACEB10.createActingController(VGCharacter,'unknown',rig,{}, {clearance:350}),
    ()=>ACEB10.createActingController(VGCharacter,'ace_b10_sip_then_converse',other.rig,{}, {clearance:350,items:{R:'cup'}}),
    ()=>ACEB10.createActingController(VGCharacter,'ace_b10_two_way_handshake',other.rig,{}, {clearance:350}),
    ()=>ACEB10.createActingController(VGCharacter,e.id,rig,{text:'<svg>'},{clearance:350,items:e.requirements.items}),
    ()=>r.seek(NaN),()=>r.seek(-1)
   ];
   let rejected=0;for(const f of tests){try{f()}catch(e){rejected++;}}
   host.remove();if(rejected!==tests.length)throw Error('adversarial boundary survived');
   return rejected;
 }
 window.b10={act,flat,world,lips,negatives};return true;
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
    report={'schemaVersion':1,'status':'UNVERIFIED','visualReview':'PENDING','actions':[],'cameras':[],'failures':[]}
    def capture(chrome,name):
        data=chrome.capture()
        if not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data)<4096:raise RuntimeError('invalid screenshot '+name)
        (args.out/(name+'.png')).write_bytes(data)
    def attempt(gate,fn):
        try:return fn()
        except Exception as exc:
            report['failures'].append({'gate':gate,'error':str(exc)})
            return None
    try:
        with tempfile.TemporaryDirectory() as work:
            output=Path(work)/'atelier.html'
            subprocess.run(['node','foundry/b10-cli.mjs','preview',str(output)],cwd=ROOT,check=True)
            with Page45(output.as_uri(),args.chrome,size=(1200,1200),wait_js="['DONE','ERROR'].includes(document.title)",timeout=120) as chrome:
                evaluate(chrome,SETUP)
                ids=evaluate(chrome,'aceB10.catalog.map(e=>e.id)')
                capture_ids={'ace_b10_attentive_answer','ace_b10_two_way_handshake','ace_b10_shared_high_five','ace_b10_cup_handoff','ace_b10_pet_reassurance','ace_b10_historical_deference','ace_b10_happy_arrival'}
                for name in ids:
                    row=attempt(name,lambda name=name:evaluate(chrome,'b10.act('+json.dumps(name)+')'))
                    if row:
                        report['actions'].append(row)
                        if name in capture_ids:
                            evaluate(chrome,'aceB10.current().seek(.5)');capture(chrome,name)
                cameras=evaluate(chrome,'aceB10.cameras.map(e=>[e.id,e.engine])')
                for name,engine in cameras:
                    mode='flat' if engine=='native_shot' else 'world'
                    row=attempt(name,lambda name=name,mode=mode:evaluate(chrome,'b10.'+mode+'('+json.dumps(name)+')'))
                    if row:report['cameras'].append(row)
                for name,engine in [('two_shot_dialogue','flat'),('group_tableau','flat'),('speaker_close','flat'),('follow_mark','world'),('dolly_in','world')]:
                    row=attempt(name+'-portrait',lambda name=name,engine=engine:evaluate(chrome,'b10.'+engine+'('+json.dumps(name)+',"9:16")'))
                    if row:
                        report['cameras'].append(row);evaluate(chrome,'aceB10.current().seek(.5)');capture(chrome,name+'-portrait')
                report['speech']=attempt('speech',lambda:evaluate(chrome,'b10.lips()'))
                if report['speech']:
                    evaluate(chrome,'aceB10.current().seek(.4)');capture(chrome,'education-scene')
                report['negativeControls']=attempt('negativeControls',lambda:evaluate(chrome,'b10.negatives()'))
                if chrome.errors():report['failures'].append({'gate':'browserConsole','error':'; '.join(chrome.errors()[:10])})
        report['screenshots']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(args.out.glob('*.png'))}
        if report['failures'] or len(report['actions'])!=100 or len(report['cameras'])!=35 or not report['speech'] or report['negativeControls']!=6 or len(report['screenshots'])!=13:
            raise RuntimeError('B10 independent gate failures: '+json.dumps(report['failures']))
        report['status']='PASS'
    except Exception as exc:
        report['status']='FAIL';report['error']=str(exc);raise
    finally:
        (args.out/'report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':report['status'],'actions':len(report['actions']),'cameras':len(report['cameras']),'screenshots':len(report['screenshots']),'speech':report['speech']}))
if __name__=='__main__':main()
