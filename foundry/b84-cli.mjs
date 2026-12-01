#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {parseDefinition,canonical,sha256} from './core.mjs';
import {mechanicalPresets,mechanicalCatalog} from './b82-mechanics.mjs';
import {speciesPresets,speciesCatalog} from './b8-species.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8'),load=p=>parseDefinition(read(p));
const coreSource=read('foundry/core.mjs'),speciesSource=read('foundry/b8-species.mjs'),mechanicalSource=read('foundry/b82-mechanics.mjs'),stageSource=read('foundry/b83-stage.mjs');
function verify(){
  const m=load('foundry/collections/b82-mechanics.json'),s=load('foundry/collections/b8-species-catalog.json');
  if(m.schemaVersion!==1||m.sourceDigest!==sha256(mechanicalSource)||canonical(m.profiles)!==canonical(mechanicalCatalog())||canonical(m.presets)!==canonical(mechanicalPresets())||s.sourceDigest!==sha256(speciesSource)||canonical(s.species)!==canonical(speciesCatalog())||canonical(load('foundry/collections/b8-pilots.json'))!==canonical(speciesPresets()))throw Error('catalog integrity mismatch');
  const r=spawnSync(process.execPath,['foundry/cli.mjs','verify-assets'],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error('base assets failed verification: '+r.stderr);return {mechanical:m,organic:s};
}
const encode=s=>Buffer.from(s,'utf8').toString('base64');
const trusted=()=>[coreSource,speciesSource,mechanicalSource,stageSource].map(s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')).join('\n')+'\nwindow.ACEB84={createFoundry,createRuntimeAdapter,createSpeciesAdapter,createMechanicalActor,mechanicalPose,mechanicalCatalog,stageWorld,stageLocal,stageTransform,placeStage,measureContact,transferAnchor,validateStage,parseDefinition};';
const browser=String.raw`// Fixed, authored demonstration. Actor definitions are data, never script.
try{
  const input=ACEB84.parseDefinition(decode(window.B84DATA)),api=ACEB84,stage=document.getElementById('stage');
  const native=api.createSpeciesAdapter(VGCharacter),humanFoundry=api.createRuntimeAdapter(api.createFoundry(input.manifest),VGCharacter);
  const hosts={};const host=(parent,id)=>{const h=document.createElement('div');h.className='host';h.dataset.actor=id;parent.append(h);return h;};
  for(const id of ['human','atlas','fox','lynx','hare','beacon'])hosts[id]=host(stage,id);
  const fox=native.create(hosts.fox,input.animals[0]),lynx=native.create(hosts.lynx,input.animals[1]),hare=native.create(hosts.hare,input.animals[2]);
  const human=humanFoundry.create(hosts.human,input.human),atlas=api.createMechanicalActor(hosts.atlas,input.robots[0]),beacon=api.createMechanicalActor(hosts.beacon,input.robots[1]);
  const actorMap={human,atlas,fox,lynx,hare,beacon};
  const frame=(rig,ground)=>({w:rig.constructor.KHUNG.w,h:rig.constructor.KHUNG.h,ground});
  const pf={w:400,h:330,ground:292};
  let config={schemaVersion:1,width:1440,height:550,floor:440,actors:[
    {id:'human',frame:frame(human.rig,428),left:15,scale:.82,depth:0},
    {id:'atlas',frame:pf,left:430,scale:.70,depth:0},
    {id:'fox',frame:pf,left:560,scale:.65,depth:0},
    {id:'lynx',frame:pf,left:800,scale:.57,depth:2},
    {id:'hare',frame:pf,left:1010,scale:.55,depth:1},
    {id:'beacon',frame:pf,left:1200,scale:.58,depth:3}
  ]};
  api.placeStage(stage,config,hosts);
  // Real animal motion: place the robot from the declared paw anchor at the
  // start of the hold phase. No mutation of the native actor definition.
  for(const a of [fox,lynx,hare])a.rig.reset();
  fox.rig.state.facing=-1;fox.rig.render();
  const petTL=fox.sequence([['givePaw']]);petTL.pause();
  function paw(f){petTL.progress(f);fox.rig.render();return fox.rig.carePoint('paw');}
  const first=paw(.40),world=api.stageWorld(config,'fox',first);
  config.actors.find(a=>a.id==='atlas').left=world.x-260*.70;
  config=api.placeStage(stage,config,hosts);
  const target0=api.transferAnchor(config,'fox',first,'atlas'),target1=api.transferAnchor(config,'fox',paw(.60),'atlas');
  // Preflight the complete reachable hold interval and the approach/release.
  for(let i=0;i<=40;i++){
    const f=i/40;
    api.mechanicalPose(input.robots[0],'reach',[target0],f);
    api.mechanicalPose(input.robots[0],'reach',[target1],f);
    api.mechanicalPose(input.robots[0],'reach',[api.transferAnchor(config,'fox',paw(.40+.20*f),'atlas')],1);
  }
  human.rig.reset();VGCharacter.seed(8284);const humanTL=VGCharacter.sequence(human.rig,['wave'],{breathe:false});humanTL.pause();
  const lynxTL=lynx.sequence([['express','curious',1.3]]),hareTL=hare.sequence([['idle',2]]);lynxTL.pause();hareTL.pause();
  const scrub=document.getElementById('scrub'),play=document.getElementById('play');
  let progress=0,clock;
  function seek(t){
    if(typeof t!=='number'||!Number.isFinite(t)||t<0||t>1)throw Error('invalid shared scene progress');
    const f=t<.25?.40*t/.25:t<=.75?.40+.20*(t-.25)/.50:.60+.40*(t-.75)/.25;
    const point=paw(f);
    let target,blend;
    if(t<.25){target=target0;blend=t/.25;}
    else if(t<=.75){target=api.transferAnchor(config,'fox',point,'atlas');blend=1;}
    else{target=target1;blend=1-(t-.75)/.25;}
    atlas.seek('reach',[target],blend);
    beacon.seek('signal',[],t);humanTL.progress(t);human.rig.render();lynxTL.progress(t);lynx.rig.render();hareTL.progress(t);hare.rig.render();
    progress=t;scrub.value=Math.round(t*1000);
    const gap=api.measureContact(api.stageWorld(config,'fox',point),api.stageWorld(config,'atlas',atlas.anchor('gripper')));
    document.getElementById('phase').textContent=t<.25?'Approach':t<=.75?'Paw / gripper contact':'Release';
    return {t,paw:point,gripper:atlas.anchor('gripper'),gap:gap.gap,holding:t>=.25&&t<=.75};
  }
  scrub.oninput=()=>{if(clock)clock.kill();play.textContent='Play';seek(Number(scrub.value)/1000);};
  play.onclick=()=>{if(clock?.isActive()){clock.pause();play.textContent='Play';return;}if(clock)clock.kill();const q={f:progress>=1?0:progress};clock=gsap.to(q,{f:1,duration:4*(1-q.f),ease:'none',onUpdate:()=>seek(q.f),onComplete:()=>play.textContent='Play'});play.textContent='Pause';};
  const gallery=document.getElementById('gallery'),robots=[];
  for(const d of input.robots){
    const c=document.createElement('section');c.className='card';const h=document.createElement('h2');h.textContent=d.name;c.append(h);gallery.append(c);
    const a=api.createMechanicalActor(host(c,d.id),d),sel=document.createElement('select'),range=document.createElement('input');range.type='range';range.min=0;range.max=1000;range.value=0;range.setAttribute('aria-label','Mechanical timeline');sel.setAttribute('aria-label','Mechanical action');
    const args={idle:[2],walk:[80],turn:['left'],mood:['alert'],signal:[],reach:[{x:259,y:d.profile==='service_automaton'?202:235}]};
    for(const name of Object.keys(args)){const o=document.createElement('option');o.textContent=name;o.value=name;sel.append(o);}
    sel.onchange=()=>{range.value=0;a.seek(sel.value,args[sel.value],0);};range.oninput=()=>a.seek(sel.value,args[sel.value],Number(range.value)/1000);c.append(sel,range);robots.push({actor:a,args});
  }
  window.aceB84={config,hosts,actors:actorMap,robots,seek};seek(0);document.title='DONE';document.getElementById('status').textContent='Ready';
}catch(error){document.title='ERROR';document.getElementById('status').textContent=String(error);throw error}
`;
function preview(target){
  const payload=encode(canonical({manifest:load('foundry/asset-manifest.json'),human:load('foundry/collections/b7-people.json').find(d=>d.characterId==='ace_b7_amira'),animals:speciesPresets(),robots:mechanicalPresets()}));
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'\">"+
  '<title>ACE Mixed Rig Stage</title><style>body{margin:18px;background:#f2efe9;color:#292d34;font:16px system-ui}h1{font-size:27px;margin:0}h2{font-size:19px;margin:4px}#stage{background:linear-gradient(#e0e8df 0 80%,#c6b59a 80%);border:1px solid #bcb6aa;border-radius:10px}#gallery{display:grid;grid-template-columns:repeat(2,minmax(240px,400px));gap:12px}.card{padding:10px;background:white;border-radius:10px;border:1px solid #d5d9de}.card .host{width:350px;height:288.75px}svg{display:block;width:100%;height:100%}button,input,select{font:inherit;margin:5px}</style>'+
  '<h1>ACE Mixed Rig Stage</h1><p>Human · organic quadrupeds · independent mechanical rigs</p><div id="stage"></div><button id="play">Play</button><input id="scrub" type="range" min="0" max="1000" value="0" aria-label="Shared scene timeline"><span id="phase"></span><h2>Mechanical actor gallery</h2><div id="gallery"></div><p id="status">Loading</p>'+
  '<script>function decode(s){return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))}function script(s){const e=document.createElement("script");e.textContent=decode(s);document.head.append(e)}'+
  'script("'+encode(read('vendor/gsap-3.15.1.min.js'))+'");script("'+encode(read('dist/character.slim.js'))+'");script("'+encode(trusted())+'");window.B84DATA="'+payload+'";script("'+encode(browser)+'");</script></html>';
  writeFileSync(target,html,{encoding:'utf8',flag:'wx'});
}
try{
  const catalog=verify(),[cmd,...args]=process.argv.slice(2);
  if(cmd==='list'&&args.length===0)console.log(JSON.stringify(catalog,null,2));
  else if(cmd==='preview'&&args.length===1)preview(args[0]);
  else throw Error('Usage: node foundry/b84-cli.mjs list | preview OUTPUT.html');
}catch(error){console.error('B8.4: '+error.message);process.exitCode=1;}
