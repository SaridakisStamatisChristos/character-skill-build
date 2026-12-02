#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {canonical,parseDefinition,sha256} from './core.mjs';
import {actingCatalog,actingDemoRows} from './b10-acting.mjs';
import {cameraCatalog} from './b10-camera.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8'),load=p=>parseDefinition(read(p));
const sources=['foundry/core.mjs','foundry/b8-species.mjs','foundry/b9-catalog.mjs','foundry/b9-render.mjs','foundry/b10-acting.mjs','foundry/b10-camera.mjs'];
const enc=s=>Buffer.from(s,'utf8').toString('base64');
const trusted=()=>sources.map(p=>read(p).replace(/^import .*;\n/gm,'').replace(/^export /gm,'')).join('\n')+'\nwindow.ACEB10={createFoundry,createRuntimeAdapter,createSpeciesAdapter,createEnvironmentSet,selectEnvironment,actingCatalog,getActingComposite,installActingCombos,createActingActor,createActingController,cameraCatalog,getCameraPreset,createFlatCamera,createWorldCamera,parseDefinition};';
const script=String.raw`
try{
const api=ACEB10,input=api.parseDefinition(decode(window.B10DATA)),runtime=VGCharacter;
const foundry=api.createFoundry(input.manifest),people=api.createRuntimeAdapter(foundry,runtime),animals=api.createSpeciesAdapter(runtime);
const personIds=input.people.map(d=>people.prepare(d).registryId);
api.installActingCombos(runtime);
const root=document.getElementById('viewport'),caption=document.getElementById('caption'),scrub=document.getElementById('scrub'),status=document.getElementById('status');
let current=null,clock=null,position=0;
function dispose(){
 if(clock)clock.kill();clock=null;
 if(current){current.dispose();current=null;}
 root.replaceChildren();caption.textContent='';caption.style.opacity='1';position=0;scrub.value=0;
}
function createFrame(aspect){
 if(!['16:9','9:16'].includes(aspect))throw Error('unsupported aspect');
 const width=aspect==='16:9'?960:540,height=aspect==='16:9'?540:960;
 Object.assign(root.style,{width:width+'px',height:height+'px'});
 const frame=document.createElement('div');frame.className='frame';Object.assign(frame.style,{width:width+'px',height:height+'px'});root.append(frame);
 return {frame,width,height,aspect};
}
function host(parent,id,cx,floor,w,h,ground){
 const el=document.createElement('div');el.className='actor';el.dataset.actor=id;
 Object.assign(el.style,{position:'absolute',width:w+'px',height:h+'px',left:(cx-w/2)+'px',top:(floor-h*ground)+'px',aspectRatio:w+'/'+h});
 parent.append(el);return el;
}
function planeFor(f){
 const plane=document.createElement('div');plane.className='plane';Object.assign(plane.style,{width:f.width+'px',height:f.height+'px',position:'absolute',left:'0',top:'0'});
 // Deliberately flat illustration: the native shot API expects offset-space,
 // unlike the projected B9 environment. A separate world sample uses set3d.
 plane.style.background='linear-gradient(#dbe7e3 0 78%,#b5a58b 78%)';
 f.frame.append(plane);return plane;
}
// Native captions retain the last text while invisible. Canonicalize only gaps;
// do not clear a line at its exact fade boundary (native show caches its identity).
function seekCaption(timeline,seconds){
 const time=Math.min(timeline.duration(),seconds);
 timeline.time(time);
 if(!timeline.data.lines.some(line=>time>=line.start-.15&&time<=line.end+.3+.15)){
   caption.textContent='';caption.style.translate='none';
 }
}
function acting(id,aspect='16:9',params={}){
 dispose();const e=api.getActingComposite(id),f=createFrame(aspect),plane=planeFor(f),r=e.requirements;
 const scale=aspect==='16:9'?.64:.52,floor=f.height*.81,cx=f.width/2;
 const mainFamily=e.family,mainH=mainFamily==='human'?470:330,mainW=400*scale;
 const gap=r.partner==='human'?125:r.partner?78*scale/.64:0;
 const mainHost=host(plane,'main',cx-gap/2,floor,mainW,mainH*scale,mainFamily==='human'?428/470:292/330);
 const main=api.createActingActor(runtime,mainHost,id,'main',{personId:personIds[0]});
 let partner=null;
 if(r.partner){
   const h=r.partner==='human'?470:330,ps=r.partner==='human'?scale:scale*.5;
   let pf=floor;
   if(r.stageProps.includes('raised_pet_platform')){const rise=44*scale/.64,w=140*scale/.64;pf-=rise;const support=document.createElement('div');support.dataset.stageProp='raised_pet_platform';Object.assign(support.style,{position:'absolute',left:(cx+gap/2-w/2)+'px',top:pf+'px',width:w+'px',height:rise+'px',boxSizing:'border-box',borderTop:'6px solid #735842',background:'linear-gradient(90deg,transparent 7%,#735842 7% 13%,transparent 13% 87%,#735842 87% 93%,transparent 93%)'});plane.append(support);}
   partner=api.createActingActor(runtime,host(plane,'partner',cx+gap/2,pf,400*ps,h*ps,r.partner==='human'?428/470:292/330),id,'partner',{personId:personIds[1]});
 }
 const ctl=api.createActingController(runtime,id,main.rig,params,{partner:partner?.rig,seed:10010,clearance:350,items:r.items,partnerItems:r.partnerItems,stageProps:r.stageProps});
 let captions=null;
 const source=ctl.conversation||ctl.timelines[0],hasSpeech=e.nativeParams.includes('text')||e.steps.some(s=>Array.isArray(s)&&s[0]==='call');
 if(hasSpeech){captions=runtime.captions(source,caption,{readable:true,speaker:false});captions.pause(0);}
 function seek(fraction){ctl.seek(fraction);if(captions)seekCaption(captions,fraction*ctl.duration);else caption.textContent=e.label;position=fraction;scrub.value=Math.round(position*1000);return fraction;}
 const result={kind:'acting',...f,plane,controller:ctl,main,partner,caption,captions,seek,duration:ctl.duration,dispose(){if(captions)captions.kill();ctl.seek(0);ctl.release();}};
 current=result;seek(0);status.textContent=e.purpose;return result;
}
function cameraStage(id,aspect='16:9'){
 dispose();const f=createFrame(aspect),plane=planeFor(f),u=aspect==='16:9'?.48:.40,cy=f.height*.8,cx=f.width/2,offset=aspect==='16:9'?145:105;
 const main=runtime.createCharacter(host(plane,'speaker',cx-offset,cy,400*u,470*u,428/470),{id:personIds[0],config:null});
 const listener=runtime.createCharacter(host(plane,'listener',cx+offset,cy,400*u,470*u,428/470),{id:personIds[1],config:null});
 const pu=u*.8,pet=animals.create(host(plane,'animal',cx,cy,400*pu,330*pu,292/330),input.animals[0]);
 const cast={speaker:main.rig,listener:listener.rig,animal:pet.rig,group:[main.rig,listener.rig,pet.rig]};
 const ctl=api.createFlatCamera(runtime,f.frame,plane,cast,id);
 caption.textContent=ctl.definition.purpose;
 function seek(t){const pose=ctl.seek(t);position=t;scrub.value=Math.round(t*1000);return pose;}
 const result={kind:'camera',...f,plane,cast,controller:ctl,seek,duration:ctl.duration,dispose(){plane.style.transform='';}};
 current=result;seek(0);status.textContent=ctl.definition.purpose;return result;
}
function worldStage(id='follow_mark',aspect='16:9',environment='classroom'){
 dispose();const f=createFrame(aspect),env=api.createEnvironmentSet(f.frame,runtime,api.selectEnvironment({id:environment,aspect,lighting:'day'})),set=env.set;
 const bare=(name,w,h)=>{const el=document.createElement('div');el.dataset.actor=name;Object.assign(el.style,{width:w+'px',height:h+'px',aspectRatio:w+'/'+h});f.frame.append(el);return el;};
 const main=people.create(bare('teacher',400,470),input.people[0]),partner=people.create(bare('student',400,470),input.people[1]),pet=animals.create(bare('fox',400,330),input.animals[0]);
 const h=300,mainMark=env.mark('center'),partnerMark=env.mark('partner');
 set.place(main.rig,{x:mainMark.x,z:mainMark.z,height:h,turn:false});set.place(partner.rig,{x:partnerMark.x,z:partnerMark.z,height:280,turn:false});set.place(pet.rig,{x:260,z:-430,height:145,turn:false});
 // Explicit local cue fixture, not an audio file or claimed synthesized voice.
 const cues={metadata:{duration:2,text:'Observe the shape.'},mouthCues:[{start:0,end:.3,value:'X'},{start:.3,end:.7,value:'D'},{start:.7,end:1,value:'A'},{start:1,end:1.45,value:'C'},{start:1.45,end:1.8,value:'B'},{start:1.8,end:2,value:'X'}]};
 runtime.seed(10100);
 const talk=runtime.conversation([
   [main.rig,['walk',4,40]],
   [main.rig,['speakCues',cues,null,{text:'Observe the shape.',cuChi:false}]],
   [partner.rig,'nod',['speak','I see the difference.',1.8]],
   ...runtime.combo(main.rig,'ace_b10_summarize_lesson','Compare before you conclude.',2),
   [main.rig,['walk',4,-40]]
 ],{overlap:false,waiting:false});
 const petTL=runtime.sequence(pet.rig,[['express','curious',1.3],['idle',2]],{breathe:false});petTL.pause(0);
 const ct=runtime.captions(talk,caption,{readable:true,speaker:false});ct.pause(0);
 const cam=api.createWorldCamera(env,id,{duration:talk.duration,track:()=>main.rig.s.x*h/470});
 function seek(t){
   if(typeof t!=='number'||!Number.isFinite(t)||t<0||t>1)throw Error('invalid world sample progress');
   for(const tl of talk.sequences){tl.pause();tl.time(Math.min(talk.duration*t,tl.duration()));}
   main.rig.render();partner.rig.render();petTL.time(Math.min(petTL.duration(),talk.duration*t));pet.rig.render();seekCaption(ct,talk.duration*t);
   const pose=cam.seek(t);set.update();position=t;scrub.value=Math.round(t*1000);return pose;
 }
 const result={kind:'world',...f,env,main,partner,pet,talk,petTL,captions:ct,cues,controller:cam,seek,duration:talk.duration,dispose(){for(const tl of talk.sequences)tl.kill();petTL.kill();ct.kill();if(talk.camera)talk.camera.kill();}};
 current=result;seek(1);seek(0);status.textContent=cam.definition.purpose;return result;
}
const actions=document.getElementById('action'),cameras=document.getElementById('camera'),aspect=document.getElementById('aspect'),mode=document.getElementById('mode'),environment=document.getElementById('environment'),play=document.getElementById('play');
for(const e of api.actingCatalog()){const o=document.createElement('option');o.value=e.id;o.textContent=e.category+' / '+e.label;actions.append(o);}
for(const e of api.cameraCatalog()){const o=document.createElement('option');o.value=e.id;o.textContent=e.engine+' / '+e.id.replaceAll('_',' ');cameras.append(o);}
for(const id of ['classroom','library','park','ancient_plaza','future_interior']){const o=document.createElement('option');o.value=id;o.textContent=id.replaceAll('_',' ');environment.append(o);}
function update(){
 try{play.textContent='Play';if(mode.value==='acting')acting(actions.value,aspect.value);else{const e=api.getCameraPreset(cameras.value);if(e.engine==='native_shot')cameraStage(e.id,aspect.value);else worldStage(e.id,aspect.value,environment.value);}}catch(e){status.textContent=String(e);throw e;}
}
for(const el of [actions,cameras,aspect,mode,environment])el.onchange=update;
scrub.oninput=()=>{if(clock)clock.kill();play.textContent='Play';current.seek(Number(scrub.value)/1000);};
play.onclick=()=>{if(clock?.isActive()){clock.pause();play.textContent='Play';return;}if(clock)clock.kill();const q={f:position===1?0:position};clock=gsap.to(q,{f:1,duration:Math.max(.05,current.duration*(1-q.f)),ease:'none',onUpdate:()=>current.seek(q.f),onComplete:()=>play.textContent='Play'});play.textContent='Pause';};
window.aceB10={acting,cameraStage,worldStage,current:()=>current,catalog:api.actingCatalog(),cameras:api.cameraCatalog(),personIds,dispose};
update();document.title='DONE';
}catch(e){document.title='ERROR';document.getElementById('status').textContent=String(e);throw e;}
`;
function verify(){
 const a=load('foundry/collections/b10-acting.json'),c=load('foundry/collections/b10-cameras.json');
 if(a.schemaVersion!==1||a.sourceDigest!==sha256(read(sources[4]))||canonical(a.composites)!==canonical(actingCatalog())||c.schemaVersion!==1||c.sourceDigest!==sha256(read(sources[5]))||canonical(c.presets)!==canonical(cameraCatalog()))throw Error('B10 catalog integrity mismatch');
 const d=load('tools/action-catalog.json'),rows=actingDemoRows();
 if(canonical(d.people.filter(r=>r.label.startsWith('B10 ')))!==canonical(rows.people)||canonical(d.pets.filter(r=>r.label.startsWith('B10 ')))!==canonical(rows.pets))throw Error('legacy demo append mismatch');
 const r=spawnSync(process.execPath,['foundry/cli.mjs','verify-assets'],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error('base assets failed verification: '+r.stderr);return {acting:a,cameras:c};
}
function preview(path){
 const people=load('foundry/collections/b7-people.json');
 const data=enc(canonical({manifest:load('foundry/asset-manifest.json'),people:[people.find(x=>x.characterId==='ace_b7_amira'),people.find(x=>x.characterId==='ace_b7_oren')],animals:load('foundry/collections/b8-pilots.json')}));
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
 "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'\">"+
 '<title>ACE Acting and Cinema</title><style>body{margin:18px;background:#f2efe9;color:#292e35;font:16px system-ui}h1{font-size:24px;margin:0}#viewport{position:relative;background:#27343a;overflow:hidden}.frame{position:absolute;inset:0;overflow:hidden}.plane{transform-origin:0 0}.actor{position:absolute}svg{display:block;width:100%;height:100%}#caption{position:absolute;z-index:10001;bottom:2.5%;left:10%;width:80%;background:#17212b;color:#fff;padding:9px 5px;text-align:center;border-radius:6px;box-sizing:border-box;font:600 19px/1.3 system-ui;pointer-events:none}#container{position:relative;display:inline-block}#controls{max-width:1000px}select,button,input{font:inherit;margin:4px}select{max-width:320px}#status{margin:6px 0}</style>'+
 '<h1>ACE Acting and Cinema</h1><div id="controls"><label>Mode <select id="mode"><option value="acting">Acting</option><option value="camera">Cinematography</option></select></label><label>Action <select id="action"></select></label><label>Camera <select id="camera"></select></label><label>Aspect <select id="aspect"><option>16:9</option><option>9:16</option></select></label><label>Set <select id="environment"></select></label><button id="play">Play</button><input id="scrub" aria-label="Timeline position" type="range" min="0" max="1000" value="0"></div><p id="status" role="status">Loading</p><div id="container"><div id="viewport"></div><div id="caption" role="status"></div></div>'+
 '<script>function decode(s){return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))}function script(s){const e=document.createElement("script");e.textContent=decode(s);document.head.append(e)}'+
 'script("'+enc(read('vendor/gsap-3.15.1.min.js'))+'");script("'+enc(read('dist/character.slim.js'))+'");script("'+enc(trusted())+'");window.B10DATA="'+data+'";script("'+enc(script)+'");</script></html>';
 writeFileSync(path,html,{encoding:'utf8',flag:'wx'});
}
try{
 const catalog=verify(),[cmd,...args]=process.argv.slice(2);
 if(cmd==='list'&&args.length===0)console.log(JSON.stringify(catalog,null,2));
 else if(cmd==='preview'&&args.length===1)preview(args[0]);
 else throw Error('Usage: node foundry/b10-cli.mjs list | preview OUTPUT.html');
}catch(error){console.error('B10: '+error.message);process.exitCode=1;}
