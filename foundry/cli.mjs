#!/usr/bin/env node
import {readFileSync,writeFileSync,realpathSync,statSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createFoundry,createRuntimeAdapter,canonical,parseDefinition} from './core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(readFileSync(resolve(root,'foundry/asset-manifest.json'),'utf8'));
const integrity=JSON.parse(readFileSync(resolve(root,'foundry/runtime-integrity.json'),'utf8'));
const foundry=createFoundry(manifest);
const readBounded=path=>{
  const st=statSync(path);if(!st.isFile()||st.size>262144)throw new Error('definition must be a regular file <=256 KiB');
  return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path));
};
const readDefs=path=>{const data=parseDefinition(readBounded(path));return Array.isArray(data)?data:[data]};
function trusted(path){
  if(typeof path!=='string'||isAbsolute(path)||path.split(/[\\/]/).some(s=>s==='..'||s==='.')||! /^(runtime|characters|dist|vendor|configs)\//.test(path))throw new Error('invalid trusted asset path');
  const actual=realpathSync(resolve(root,path)),rel=relative(realpathSync(root),actual);
  if(rel.startsWith('..')||isAbsolute(rel))throw new Error('asset outside repository root');
  return readFileSync(actual);
}
function verifyAssets(){
  if(integrity.schemaVersion!==1||!Array.isArray(integrity.files)||!integrity.files.length)throw new Error('invalid integrity manifest');
  const seen=new Set();
  for(const entry of integrity.files){
    if(seen.has(entry.path))throw new Error('duplicate integrity path');seen.add(entry.path);
    const bytes=trusted(entry.path);
    const gitBlob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if(bytes.length!==entry.size||gitBlob!==entry.gitBlob)throw new Error('runtime integrity mismatch: '+entry.path);
  }
  for(const [id,asset] of Object.entries(manifest.assets)){
    if(!seen.has(asset.path))throw new Error('asset not in runtime integrity manifest: '+id);
    if(createHash('sha256').update(trusted(asset.path)).digest('hex')!==asset.digest)throw new Error('asset digest mismatch: '+id);
  }
  return seen.size;
}
const encode=s=>Buffer.from(s,'utf8').toString('base64');
const asText=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
function preview(defs,target){
  verifyAssets();
  const resolved=foundry.resolveAll(defs);
  if(!resolved.length||resolved.length>16)throw new Error('preview requires 1–16 characters');
  // Only reviewed local runtime/core source becomes executable. User data is
  // separately encoded and revalidated; it is never concatenated into code.
  const source=readFileSync(resolve(root,'foundry/core.mjs'),'utf8').replace(/^export /gm,'');
  const core=source+'\nwindow.ACEFoundry={createFoundry,createRuntimeAdapter,canonical,parseDefinition};';
  const gsap=trusted('vendor/gsap-3.15.1.min.js').toString('base64');
  const runtime=trusted('dist/character.slim.js').toString('base64');
  const payload=encode(canonical({manifest,definitions:resolved}));
  const html='<!doctype html><html lang="en"><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width, initial-scale=1">'+
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'\">"+
    '<title>ACE Foundry preview</title><style>body{font:16px system-ui,sans-serif;background:#f4f2ee;color:#232a34;margin:24px}h1{font-size:26px;margin:0 0 8px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.card{background:white;border:1px solid #d5d9de;border-radius:12px;padding:12px;min-width:0}.host{width:100%;max-width:330px;margin:auto}.host svg{width:100%;height:auto}button,select,input{font:inherit;margin:5px}label{display:block}small{color:#4b5563}</style>'+
    '<h1>ACE Character Foundry</h1><p>Local SVG previews · use the timeline to scrub each action.</p><main id="actors"></main><p id="status" role="status">Loading</p>'+
    '<script>const decode=s=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));'+
    'function trustedScript(s){const el=document.createElement("script");el.textContent=decode(s);document.head.appendChild(el)}'+
    'trustedScript("'+gsap+'");trustedScript("'+runtime+'");trustedScript("'+encode(core)+'");'+
    'const input=ACEFoundry.parseDefinition(decode("'+payload+'"));'+
    'const foundry=ACEFoundry.createFoundry(input.manifest),adapter=ACEFoundry.createRuntimeAdapter(foundry,VGCharacter);'+
    'window.acePreview=[];try{for(const d of input.definitions){const card=document.createElement("section");card.className="card";'+
    'const title=document.createElement("h2");title.textContent=d.displayName;card.append(title);const detail=document.createElement("small");detail.textContent=d.characterId+" · "+d.species;card.append(detail);'+
    'const host=document.createElement("div");host.className="host";card.append(host);document.getElementById("actors").append(card);'+
    'VGCharacter.seed(d.seed);const actor=adapter.preview(host,d);const select=document.createElement("select");select.setAttribute("aria-label","Action");for(const action of actor.metadata.actions){const option=document.createElement("option");option.value=action;option.textContent=action;select.append(option)}'+
    'const scrub=document.createElement("input");scrub.type="range";scrub.min=0;scrub.max=1000;scrub.value=0;scrub.setAttribute("aria-label","Timeline position");'+
    'const button=document.createElement("button");button.textContent="Play";card.append(select,scrub,button);let timeline;'+
    'function actionStep(name){actor.assertAction(name);if(name==="express")return [name,d.acting.expression==="neutral"?"happy":d.acting.expression,1.2];if(name==="idle")return [name,2];if(name==="walk")return [name,4,0];return name}'+
    'function stabilizeHiddenMouth(){if(d.family!=="human")return;for(const el of actor.rig.svg.querySelectorAll(\'path[id$="-rang"],path[id$="-luoi"]\')){if(el.getAttribute("opacity")==="0")el.setAttribute("d","")}}'+
    'function renderFrame(){actor.rig.render();stabilizeHiddenMouth()}'+
    'function build(name){if(timeline)timeline.kill();actor.rig.reset();if(d.family==="pet"){for(const [key,value] of Object.entries(d.acting.defaultPose))actor.rig.state[key]=value;actor.rig.render()}VGCharacter.seed(d.seed);timeline=VGCharacter.sequence(actor.rig,[actionStep(name)],{breathe:false});if(!Number.isFinite(timeline.duration())||timeline.duration()<=0)throw Error("Invalid duration");timeline.pause(0);renderFrame();scrub.value=0;button.textContent="Play";timeline.eventCallback("onUpdate",()=>{stabilizeHiddenMouth();scrub.value=Math.round(timeline.progress()*1000)});timeline.eventCallback("onComplete",()=>{stabilizeHiddenMouth();button.textContent="Play"});return timeline}'+
    'select.onchange=()=>build(select.value);scrub.oninput=()=>{timeline.pause();timeline.progress(Number(scrub.value)/1000);renderFrame();button.textContent="Play"};button.onclick=()=>{if(timeline.isActive()){timeline.pause();button.textContent="Play"}else{if(timeline.progress()>=1)timeline.progress(0);timeline.play();button.textContent="Pause"}};'+
    'const initial=d.family==="human"&&actor.metadata.actions.includes("wave")?"wave":actor.metadata.actions.includes("wagTail")?"wagTail":actor.metadata.actions[0];select.value=initial;build(initial);window.acePreview.push({actor,host,build,seek(f){timeline.pause();timeline.progress(f);renderFrame();return timeline.duration()}})}'+
    'document.getElementById("status").textContent="Ready";document.title="DONE"}catch(error){document.getElementById("status").textContent=String(error);document.title="ERROR";throw error}</script></html>';
  writeFileSync(target,html,{encoding:'utf8',flag:'wx'});
}
function compile(defs,target){
  verifyAssets();
  const resolved=foundry.resolveAll(defs);
  if(!resolved.length)throw Error('empty cast');
  const runtime=new Function(asText(trusted('dist/character.slim.js'))+'\nreturn VGCharacter;')();
  const adapter=createRuntimeAdapter(foundry,runtime);
  for(const d of resolved)adapter.prepare(d);
  const source=readFileSync(resolve(root,'foundry/core.mjs'),'utf8').replace(/^export /gm,'');
  const data=encode(canonical({manifest,definitions:resolved}));
  const loader='/* ACE Foundry validated cast preload. Load after VGCharacter and before composition code. */\n'+
    '(function(){"use strict";\n'+source+'\n'+
    'const input=parseDefinition(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob("'+data+'"),c=>c.charCodeAt(0))));\n'+
    'const foundry=createFoundry(input.manifest),adapter=createRuntimeAdapter(foundry,window.VGCharacter);\n'+
    'const definitions=new Map(input.definitions.map(d=>[d.characterId,d]));\n'+
    'const map=Object.fromEntries(input.definitions.map(d=>{const p=adapter.prepare(d);return [d.characterId,{registryId:p.registryId,family:d.family,species:d.species,config:p.config,wear:p.wear}]}));\n'+
    'window.ACEFoundryCast=Object.freeze({mapping:map,create(host,id){if(!definitions.has(id))throw Error("Unknown Foundry identity");return adapter.create(host,definitions.get(id));}});\n})();\n';
  writeFileSync(target,loader,{encoding:'utf8',flag:'wx'});
}
const usage='Usage: node foundry/cli.mjs list [catalog] | search <query> [catalog] | validate <file> | create <seed> <ace_id> <name> <output> | export <file> <output> | import <file> <output> | metadata <file> | preview <file> <output.html> | compile <file> <output.js> | verify-assets';
const [command,...args]=process.argv.slice(2);
const pilot=resolve(root,'foundry/pilots.json');
const print=value=>console.log(JSON.stringify(value,null,2));
try{
  if(command==='list'&&args.length<=1)print(foundry.resolveAll(readDefs(args[0]||pilot)).map(({characterId,displayName,family,species,revision,visualFingerprint})=>({characterId,displayName,family,species,revision,visualFingerprint})));
  else if(command==='search'&&args.length>=1&&args.length<=2)print(foundry.search(readDefs(args[1]||pilot),args[0]));
  else if(command==='validate'&&args.length===1){const definitions=foundry.resolveAll(readDefs(args[0]));print({valid:true,definitions:definitions.length});}
  else if(command==='create'&&args.length===4){if(!/^(0|[1-9]\d*)$/.test(args[0]))throw Error('seed must be an unsigned integer');const d=foundry.generate({seed:Number(args[0]),characterId:args[1],displayName:args[2]});writeFileSync(args[3],canonical(d)+'\n',{flag:'wx'});}
  else if((command==='export'||command==='import')&&args.length===2){const input=parseDefinition(readBounded(args[0])),defs=foundry.resolveAll(Array.isArray(input)?input:[input]);writeFileSync(args[1],canonical(Array.isArray(input)?defs:defs[0])+'\n',{flag:'wx'});}
  else if(command==='metadata'&&args.length===1){verifyAssets();const runtime=new Function(asText(trusted('dist/character.slim.js'))+'\nreturn VGCharacter;')();print(foundry.resolveAll(readDefs(args[0])).map(d=>foundry.capabilities(d,runtime)));}
  else if(command==='preview'&&args.length===2)preview(readDefs(args[0]),args[1]);
  else if(command==='compile'&&args.length===2)compile(readDefs(args[0]),args[1]);
  else if(command==='verify-assets'&&args.length===0)print({verified:verifyAssets()});
  else throw Error(usage);
}catch(error){console.error('foundry: '+error.message);process.exitCode=1;}
