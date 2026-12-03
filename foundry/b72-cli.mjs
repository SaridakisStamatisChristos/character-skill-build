#!/usr/bin/env node
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createFoundry,canonical,parseDefinition,sha256} from './core.mjs';
import {catalog,validateSelection,createVisualAdapter} from './b72-assets.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const readData=p=>parseDefinition(read(p));
const coreSource=read('foundry/core.mjs'),visualSource=read('foundry/b72-assets.mjs');
const manifest=readData('foundry/asset-manifest.json'),stored=readData('foundry/collections/b72-catalog.json');
const foundry=createFoundry(manifest),definitions=foundry.resolveAll(readData('foundry/collections/b7-people.json')),byId=new Map(definitions.map(d=>[d.characterId,d]));
function verify(){
  if(stored.schemaVersion!==1||stored.sourceDigest!==sha256(visualSource)||canonical(stored.assets)!==canonical(catalog()))throw Error('B7.2 source/catalog integrity mismatch');
  const r=spawnSync(process.execPath,['foundry/cli.mjs','verify-assets'],{cwd:root,encoding:'utf8'});
  if(r.status!==0)throw Error('base assets failed verification: '+r.stderr);
}
function input(path){
  const filename=resolve(path),st=statSync(filename);if(!st.isFile()||st.size>262144)throw Error('selection file must be a regular file <=256 KiB');
  return parseDefinition(readFileSync(filename,'utf8'));
}
function resolveCast(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>16)throw Error('selection must have 1–16 actors');
  return rows.map(r=>{
    if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).sort().join(',')!=='characterId,selection'||!byId.has(r.characterId))throw Error('unknown pilot or invalid cast entry');
    return {definition:byId.get(r.characterId),selection:validateSelection(r.selection)};
  });
}
const encode=s=>Buffer.from(s,'utf8').toString('base64');
const trustedSource=()=>coreSource.replace(/^export /gm,'')+'\n'+visualSource.replace(/^import .*;\n/m,'').replace(/^export /gm,'')+'\nwindow.ACEVisual={createFoundry,createRuntimeAdapter,createVisualAdapter,expressionTrack,validateSelection,canonical,parseDefinition};';
const runtime=()=>new Function(read('dist/character.slim.js')+'\nreturn VGCharacter;')();
function preview(rows,target){
  const cast=resolveCast(rows),payload=encode(canonical({manifest,cast}));
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'\">"+
  '<title>ACE Visual Atelier</title><style>body{margin:18px;background:#f3f1ec;color:#222a32;font:16px system-ui,sans-serif}h1{font-size:28px;margin:0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.card{padding:10px;border:1px solid #d5d9de;background:white;border-radius:10px;min-width:0}.host{max-width:320px;margin:auto}.host svg{width:100%;height:auto}.card h2{font-size:18px;margin:4px 0}.card small{display:block;color:#54606e}button,select,input{font:inherit;margin:5px;max-width:100%}</style>'+
  '<h1>ACE Visual Atelier</h1><p>Original SVG asset candidates · offline character rigs · motion and expression controls</p><main></main><p id="status">Loading</p>'+
  '<script>const decode=s=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));function script(s){const e=document.createElement("script");e.textContent=decode(s);document.head.append(e)}'+
  'script("'+encode(read('vendor/gsap-3.15.1.min.js'))+'");script("'+encode(read('dist/character.slim.js'))+'");script("'+encode(trustedSource())+'");'+
  'try{const input=ACEVisual.parseDefinition(decode("'+payload+'")),foundry=ACEVisual.createFoundry(input.manifest),adapter=ACEVisual.createVisualAdapter(foundry,VGCharacter);window.aceVisual=[];'+
  'for(const entry of input.cast){const d=entry.definition,s=entry.selection,card=document.createElement("section");card.className="card";const heading=document.createElement("h2");heading.textContent=d.displayName;card.append(heading);const detail=document.createElement("small");detail.textContent=[s.hair?.id,s.clothing?.id,...s.accessories.map(a=>a.id),s.face?.id,s.expression?.id].filter(Boolean).join(" · ");card.append(detail);const host=document.createElement("div");host.className="host";card.append(host);document.querySelector("main").append(card);VGCharacter.seed(d.seed);const actor=adapter.create(host,d,s);'+
  'const action=document.createElement("select"),scrub=document.createElement("input"),play=document.createElement("button");scrub.type="range";scrub.min=0;scrub.max=1000;scrub.value=0;scrub.setAttribute("aria-label","Timeline position");action.setAttribute("aria-label","Action");play.textContent="Play";for(const name of ["idle","wave","walk","nod","sitDown",...(s.expression?["profile"]:[])]){const opt=document.createElement("option");opt.value=name;opt.textContent=name;action.append(opt)}card.append(action,scrub,play);let timeline,track,profileClock;'+
  'function stable(){for(const el of actor.rig.svg.querySelectorAll(\'path[id$="-rang"],path[id$="-luoi"]\'))if(el.getAttribute("opacity")==="0")el.setAttribute("d","");}'+
  'function build(name){if(timeline)timeline.kill();if(profileClock)profileClock.kill();timeline=null;profileClock=null;track=null;actor.rig.reset();VGCharacter.seed(d.seed);if(name==="profile"){if(!s.expression)throw Error("No expression profile");track=ACEVisual.expressionTrack(actor,s.expression.id);track.seek(0);}else{if(!d.capabilities.actions.includes(name))throw Error("Unsupported action");const step=name==="idle"?["idle",2]:name==="walk"?["walk",4,0]:name;timeline=VGCharacter.sequence(actor.rig,[step],{breathe:false});timeline.pause(0);timeline.eventCallback("onUpdate",()=>{stable();scrub.value=Math.round(timeline.progress()*1000)});timeline.eventCallback("onComplete",()=>play.textContent="Play");}actor.rig.render();stable();scrub.value=0;play.textContent="Play";}'+
  'function seek(f){if(!Number.isFinite(f)||f<0||f>1)throw Error("Invalid progress");if(profileClock)profileClock.pause();if(track)track.seek(f);else{timeline.pause();timeline.progress(f);actor.rig.render()}stable();scrub.value=Math.round(f*1000);return track?1:timeline.duration();}'+
  'action.onchange=()=>build(action.value);scrub.oninput=()=>{seek(Number(scrub.value)/1000);play.textContent="Play"};play.onclick=()=>{if(track){if(profileClock&&profileClock.isActive()){profileClock.pause();play.textContent="Play";return}if(profileClock)profileClock.kill();const q={f:Number(scrub.value)/1000};if(q.f>=1)q.f=0;profileClock=gsap.to(q,{f:1,duration:1.6*(1-q.f),ease:"none",onUpdate:()=>{track.seek(q.f);stable();scrub.value=Math.round(q.f*1000)},onComplete:()=>play.textContent="Play"});play.textContent="Pause";}else if(timeline.isActive()){timeline.pause();play.textContent="Play"}else{if(timeline.progress()>=1)timeline.progress(0);timeline.play();play.textContent="Pause"}};'+
  'build("idle");aceVisual.push({actor,host,build,seek,rest(facing=0){build("idle");seek(0);actor.rig.state.facing=facing;actor.rig.render();stable()}})}document.title="DONE";document.getElementById("status").textContent="Ready"}catch(error){document.title="ERROR";document.getElementById("status").textContent=String(error);throw error}</script></html>';
  writeFileSync(target,html,{encoding:'utf8',flag:'wx'});
}
try{
  const [cmd,...args]=process.argv.slice(2);verify();
  if(cmd==='list'&&args.length===0)console.log(JSON.stringify(stored,null,2));
  else if(cmd==='validate'&&args.length===1){const cast=resolveCast(input(args[0])),adapter=createVisualAdapter(foundry,runtime());console.log(JSON.stringify({valid:true,actors:cast.map(e=>{const p=adapter.prepare(e.definition,e.selection);return {id:p.registryId,fingerprint:p.visualFingerprint};})},null,2));}
  else if(cmd==='preview'&&args.length===2)preview(input(args[0]),args[1]);
  else if(cmd==='compile'&&args.length===2){
    const cast=resolveCast(input(args[0])),adapter=createVisualAdapter(foundry,runtime());
    for(const e of cast)adapter.prepare(e.definition,e.selection);
    const payload=encode(canonical({manifest,cast}));
    const script='(function(){"use strict";'+trustedSource()+'\nconst visualInput=ACEVisual.parseDefinition(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob("'+payload+'"),c=>c.charCodeAt(0))));const f=ACEVisual.createFoundry(visualInput.manifest),a=ACEVisual.createVisualAdapter(f,window.VGCharacter);const cast=visualInput.cast.map(e=>({entry:e,prepared:a.prepare(e.definition,e.selection)}));window.ACEVisualCast=Object.freeze({list:()=>cast.map(x=>({characterId:x.entry.definition.characterId,registryId:x.prepared.registryId,visualFingerprint:x.prepared.visualFingerprint})),create(host,index){if(!Number.isInteger(index)||index<0||index>=cast.length)throw Error("Unknown cast index");const e=cast[index].entry;return a.create(host,e.definition,e.selection);}});})();\n';
    writeFileSync(args[1],script,{encoding:'utf8',flag:'wx'});
  }else throw Error('Usage: node foundry/b72-cli.mjs list | validate SELECTION.json | preview SELECTION.json OUTPUT.html | compile SELECTION.json OUTPUT.js');
}catch(error){console.error('B7.2: '+error.message);process.exitCode=1;}
