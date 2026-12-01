#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {canonical,parseDefinition,sha256} from './core.mjs';
import {environmentCatalog,selectEnvironment} from './b9-catalog.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8'),load=p=>parseDefinition(read(p));
const sources=['foundry/core.mjs','foundry/b9-catalog.mjs','foundry/b9-render.mjs','foundry/b82-mechanics.mjs','foundry/b8-species.mjs'];
const enc=s=>Buffer.from(s,'utf8').toString('base64');
const trusted=()=>sources.map(p=>read(p).replace(/^import .*;\n/gm,'').replace(/^export /gm,'')).join('\n')+'\nwindow.ACEB9={createFoundry,createRuntimeAdapter,createSpeciesAdapter,createMechanicalActor,mechanicalPresets,environmentCatalog,selectEnvironment,createEnvironmentSet,renderEnvironmentProp,parseDefinition};';
const script=String.raw`
try{
const input=ACEB9.parseDefinition(decode(window.B9DATA)),api=ACEB9,root=document.getElementById('view'),catalog=api.environmentCatalog(),foundry=api.createFoundry(input.manifest),humans=api.createRuntimeAdapter(foundry,VGCharacter),animals=api.createSpeciesAdapter(VGCharacter);
let current=null,clock=null,progress=0;
const makeHost=(view,w,h,id)=>{const el=document.createElement('div');el.dataset.actor=id;Object.assign(el.style,{width:w+'px',height:h+'px',aspectRatio:w+'/'+h});view.append(el);return el};
function dispose(){if(clock)clock.kill();clock=null;if(current){for(const tl of current.timelines)tl.kill();current=null}root.replaceChildren();}
function create(id,aspect,mood,demo=false){
 dispose();
 const selection=api.selectEnvironment({id,aspect,lighting:mood}),width=aspect==='16:9'?960:540,height=aspect==='16:9'?540:960;
 Object.assign(root.style,{width:width+'px',height:height+'px'});const view=document.createElement('div');view.className='frame';Object.assign(view.style,{width:width+'px',height:height+'px'});root.append(view);
 const env=api.createEnvironmentSet(view,VGCharacter,selection),set=env.set;
 const main=humans.create(makeHost(view,400,470,'main'),input.people[0]),partner=humans.create(makeHost(view,400,470,'partner'),input.people[1]);
 const center=env.mark('center'),other=env.mark('partner'),H=300,U=H/470;
 const mainSpot=set.place(main.rig,{x:center.x,z:center.z,height:H,turn:false}),partnerSpot=set.place(partner.rig,{x:other.x,z:other.z,height:280,turn:false});
 const pet=animals.create(makeHost(view,400,330,'fox'),input.animals[0]);const petSpot=set.place(pet.rig,{x:260,z:-430,height:145,turn:false});
 const captions=document.createElement('div');captions.className='caption';captions.setAttribute('role','status');captions.textContent=env.definition.label;view.append(captions);
 const timelines=[],record={env,view,main,partner,pet,mainSpot,partnerSpot,petSpot,timelines,captions,demo,selection};
 if(demo){
   // A native chair is aligned to the actor's actual seat geometry. It is an
   // upstream reused prop and is NOT counted in the 12 original prop profiles.
   const chairHost=makeHost(view,400,470,'chair'),chair=VGCharacter.createProp(chairHost,'chair',{for:main.rig,color:'#927655'});
   const seat=env.mark('seat');const walkDistance=(seat.x-center.x)/U;
   // Native walk acts in local frame x. Keep the seat in the same depth plane
   // as the walk; seat mark's safe depth is separately validated by the catalog.
   const chairSpot=set.stand(chairHost,{x:seat.x,z:center.z-8,height:H,ground:458/470,shadow:true});
   const steps=[['enter','left',360],['walk',4,walkDistance],'sitDown',['idle',1.2],'standUp',['exit','right',620]];
   VGCharacter.seed(9001);const tl=VGCharacter.sequence(main.rig,steps,{breathe:false});tl.pause();timelines.push(tl);
   VGCharacter.seed(9002);const pt=VGCharacter.sequence(partner.rig,['wave',['idle',1]],{breathe:false});pt.pause();timelines.push(pt);
   // Original portable chest transferred by an independent mechanical actor.
   // Native set.stand projects both actors and prop; the grasp follows actual
   // mechanical IK and releases to its own world-space ground coordinate.
   const botHost=makeHost(view,400,330,'robot'),robot=api.createMechanicalActor(botHost,api.mechanicalPresets()[0]),B=230,V=B/330;
   const botSpot=set.stand(botHost,{x:280,z:-370,height:B,ground:292/330,shadow:true});
   const objectHost=makeHost(view,145,90,'portable_chest');objectHost.innerHTML=api.renderEnvironmentProp('storage_chest');
   const objectH=30,objectW=145*objectH/90;
   Object.assign(objectHost.style,{width:objectW+'px',height:objectH+'px',aspectRatio:objectW+'/'+objectH});
   const objectSpot=set.stand(objectHost,{x:0,z:botSpot.z,height:objectH,ground:1,shadow:true});
   // Object top at gripper center; target height above floor = object height.
   const groundY=292-objectH/V,from={x:256,y:groundY},to={x:256,y:groundY-34};
   // Preflight every reach path, including the complete lift and lowering.
   for(let i=0;i<=40;i++){const f=i/40;robot.seek('reach',[from],f);robot.seek('reach',[{x:from.x,y:from.y+(to.y-from.y)*f}],1);}
   const groundX=botSpot.x+(from.x-200)*V;
   function pickup(f){
     let target,blend,holding=false;
     if(f<.25){target=from;blend=f/.25;}
     else if(f<=.75){const q=(f-.25)/.5;target={x:from.x,y:from.y-34*Math.sin(Math.PI*q)};blend=1;holding=true;}
     else {target=from;blend=1-(f-.75)/.25;}
     robot.seek('reach',[target],blend);
     const hand=robot.anchor('gripper');
     objectSpot.x=holding?botSpot.x+(hand.x-200)*V:groundX;
     objectSpot.y=holding?Math.max(0,(292-hand.y)*V-objectH):0;
     return {holding,hand,object:{...objectSpot},groundX};
   }
   Object.assign(record,{chair,chairHost,chairSpot,robot,botSpot,objectHost,objectSpot,objectH,pickup,tl,pt,walkDistance});
 }
 function seek(f){
   if(typeof f!=='number'||!Number.isFinite(f)||f<0||f>1)throw Error('invalid scene progress');
   let info=null;
   if(demo){
     record.tl.progress(f);main.rig.render();record.pt.progress(Math.min(1,f*2));partner.rig.render();info=record.pickup(f);
     // Camera uses native projection at bounded pan/zoom values.
     env.look({x:35*Math.sin(2*Math.PI*f),yaw:6*Math.sin(Math.PI*f),zoom:1+.05*Math.sin(Math.PI*f)});
     const name=f<.2?'Arrival':f<.45?'Walk to the seat':f<.7?'Meet and interact':'Departure';
     captions.textContent=name;
   }else env.look({x:35*Math.sin(2*Math.PI*f),yaw:6*Math.sin(Math.PI*f),zoom:1+.05*Math.sin(Math.PI*f)});
   // A deterministic crossfade between two environment selections is implemented
   // separately by transition(); this seek does not change set identity.
   set.update();progress=f;document.getElementById('scrub').value=Math.round(f*1000);return info;
 }
 record.seek=seek;current=record;seek(0);document.getElementById('status').textContent=env.definition.label+' • '+aspect+' • '+mood;return record;
}
function transition(a,b,t){
 if(typeof t!=='number'||!Number.isFinite(t)||t<0||t>1)throw Error('invalid transition progress');
 // Fade through a neutral matte at the midpoint. Both selections are validated
 // and rebuilding only on a cut preserves native scene lifetime.
 const target=t<.5?a:b;if(!current||current.selection.id!==target.id||current.selection.aspect!==target.aspect||current.selection.lighting!==target.lighting)create(target.id,target.aspect,target.lighting);
 current.view.style.opacity=String(Math.abs(2*t-1));return {id:current.selection.id,opacity:Number(current.view.style.opacity)};
}
const select=document.getElementById('environment'),aspect=document.getElementById('aspect'),lighting=document.getElementById('lighting'),scrub=document.getElementById('scrub'),play=document.getElementById('play');
for(const e of catalog.environments){const o=document.createElement('option');o.textContent=e.label;o.value=e.id;select.append(o)}
function update(){play.textContent='Play';create(select.value,aspect.value,lighting.value,document.getElementById('demo').checked)}
for(const el of [select,aspect,lighting,document.getElementById('demo')])el.onchange=update;
scrub.oninput=()=>{if(clock)clock.kill();play.textContent='Play';current.seek(Number(scrub.value)/1000)};
play.onclick=()=>{if(clock?.isActive()){clock.pause();play.textContent='Play';return}if(clock)clock.kill();const q={f:progress>=1?0:progress};clock=gsap.to(q,{f:1,duration:Math.max(.1,10*(1-q.f)),ease:'none',onUpdate:()=>current.seek(q.f),onComplete:()=>play.textContent='Play'});play.textContent='Pause'};
window.aceB9={create,transition,current:()=>current,catalog};
select.value=input.selection.id;aspect.value=input.selection.aspect;lighting.value=input.selection.lighting;update();document.title='DONE';
}catch(error){document.title='ERROR';document.getElementById('status').textContent=String(error);throw error}
`;
function verify(){
 const c=load('foundry/collections/b9-environments.json'),{sourceDigest,...data}=c;
 if(sourceDigest!==sha256(read(sources[1]))||canonical(data)!==canonical(environmentCatalog()))throw Error('environment catalog digest mismatch');
 const r=spawnSync(process.execPath,['foundry/cli.mjs','verify-assets'],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error('base assets failed verification: '+r.stderr);return c;
}
function preview(selection,target){
 const people=load('foundry/collections/b7-people.json'),animals=load('foundry/collections/b8-pilots.json');
 const payload=enc(canonical({selection,manifest:load('foundry/asset-manifest.json'),people:[people.find(x=>x.characterId==='ace_b7_amira'),people.find(x=>x.characterId==='ace_b7_oren')],animals}));
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
 "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'\">"+
 '<title>ACE Environment Foundry</title><style>body{margin:18px;background:#f2efe9;color:#292e35;font:16px system-ui}h1{font-size:25px;margin:0}#view{position:relative;background:#202632;margin-top:8px}.frame{position:absolute;inset:0;overflow:hidden}.caption{position:absolute;z-index:10000;bottom:2.5%;left:10%;width:80%;background:#17212b;color:#fff;padding:9px 5px;text-align:center;border-radius:6px;box-sizing:border-box;font:600 19px/1.3 system-ui}select,input,button{font:inherit;margin:5px}label{white-space:nowrap}svg{display:block;width:100%;height:100%}</style>'+
 '<h1>ACE Environment Foundry</h1><label>Set <select id="environment"></select></label><label>Aspect <select id="aspect"><option>16:9</option><option>9:16</option></select></label><label>Light <select id="lighting"><option>day</option><option>evening</option><option>night</option></select></label><label><input id="demo" type="checkbox">Interaction demo</label><button id="play">Play</button><input id="scrub" aria-label="Timeline position" type="range" min="0" max="1000" value="0"><p id="status">Loading</p><div id="view"></div>'+
 '<script>function decode(s){return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))}function script(s){const e=document.createElement("script");e.textContent=decode(s);document.head.append(e)}'+
 'script("'+enc(read('vendor/gsap-3.15.1.min.js'))+'");script("'+enc(read('dist/character.slim.js'))+'");script("'+enc(trusted())+'");window.B9DATA="'+payload+'";script("'+enc(script)+'");</script></html>';
 writeFileSync(target,html,{encoding:'utf8',flag:'wx'});
}
try{
 const c=verify(),[cmd,...args]=process.argv.slice(2);
 if(cmd==='list'&&args.length===0)console.log(JSON.stringify(c,null,2));
 else if(cmd==='preview'&&(args.length===2||args.length===4))preview(selectEnvironment({id:args[0],aspect:args[2]||'16:9',lighting:args[3]||'day'}),args[1]);
 else throw Error('Usage: node foundry/b9-cli.mjs list | preview SET OUTPUT.html [ASPECT LIGHTING]');
}catch(error){console.error('B9: '+error.message);process.exitCode=1;}
