#!/usr/bin/env node
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {canonical,parseDefinition,sha256} from './core.mjs';
import {createSpeciesAdapter,speciesCatalog,speciesPresets,auditSpeciesRuntime,validateSpeciesPreset} from './b8-species.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8'),load=p=>parseDefinition(read(p));
const coreSource=read('foundry/core.mjs'),speciesSource=read('foundry/b8-species.mjs'),stored=load('foundry/collections/b8-species-catalog.json'),presets=load('foundry/collections/b8-pilots.json');
const runtime=()=>new Function(read('dist/character.slim.js')+'\nreturn VGCharacter;')();
function verify(){
  const api=runtime();
  if(stored.schemaVersion!==1||stored.sourceDigest!==sha256(speciesSource)||canonical(stored.species)!==canonical(speciesCatalog())||canonical(stored.baseline)!==canonical(auditSpeciesRuntime(api))||canonical(presets)!==canonical(speciesPresets()))throw Error('B8 catalog or runtime audit mismatch');
  const check=spawnSync(process.execPath,['foundry/cli.mjs','verify-assets'],{cwd:root,encoding:'utf8'});
  if(check.status!==0)throw Error('base assets failed verification: '+check.stderr);
  return api;
}
function cast(path){
  const filename=resolve(path),stat=statSync(filename);if(!stat.isFile()||stat.size>262144)throw Error('bounded JSON file required');
  const rows=parseDefinition(readFileSync(filename,'utf8'));
  if(!Array.isArray(rows)||!rows.length||rows.length>8)throw Error('cast must contain 1–8 species presets');
  const ids=new Set();
  return rows.map(row=>{const d=validateSpeciesPreset(row);if(ids.has(d.id))throw Error('duplicate character ID');ids.add(d.id);return d;});
}
const encode=s=>Buffer.from(s,'utf8').toString('base64');
const trusted=()=>coreSource.replace(/^export /gm,'')+'\n'+speciesSource.replace(/^import .*;\n/m,'').replace(/^export /gm,'')+'\nwindow.ACESpecies={createSpeciesAdapter,speciesCatalog,validateSpeciesPreset,auditSpeciesRuntime,createFoundry,createRuntimeAdapter,parseDefinition};';
function preview(rows,target){
  const manifest=load('foundry/asset-manifest.json'),people=load('foundry/collections/b7-people.json');
  const payload=encode(canonical({rows,manifest,human:people.find(d=>d.characterId==='ace_b7_amira')||people[0]}));
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'\">"+
  '<title>ACE Species Foundry</title><style>body{margin:18px;background:#f1eee8;color:#292b31;font:16px system-ui,sans-serif}h1{font-size:27px;margin:0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.card{padding:10px;border:1px solid #d5d9de;background:white;border-radius:12px;min-width:0}.host{max-width:380px;margin:auto}.host svg{width:100%;height:auto}.card h2{font-size:18px;margin:4px 0}.card small{color:#56616d}button,select,input{font:inherit;margin:5px;max-width:100%}#scene{position:relative;width:100%;height:440px;background:linear-gradient(#e2e8de 0 84%,#c9b797 84%);border:1px solid #bbb3a5;border-radius:12px;overflow:hidden}.actor{position:absolute}#scene svg{width:100%;height:100%}#legacy{position:absolute;left:-10000px;top:0;width:400px;height:330px}</style>'+
  '<h1>ACE Species Foundry</h1><p>Native quadruped IK · original animal morphology · no external services</p><main></main><h2>Shared ground scene</h2><div id="scene"></div><div id="legacy"></div><p id="status">Loading</p>'+
  '<script>const decode=s=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));function script(s){const e=document.createElement("script");e.textContent=decode(s);document.head.append(e)}'+
  'script("'+encode(read('vendor/gsap-3.15.1.min.js'))+'");script("'+encode(read('dist/character.slim.js'))+'");script("'+encode(trusted())+'");'+
  'try{const input=ACESpecies.parseDefinition(decode("'+payload+'")),adapter=ACESpecies.createSpeciesAdapter(VGCharacter);window.aceB8=[];window.aceB8Mixed=[];window.aceB8Legacy=[];'+
  'const args=(actor,name)=>name==="idle"?[2]:name==="walk"?[4,80]:name==="face"?["left"]:name==="express"?["curious",1.3]:["hop","batToy","eatCarrot"].includes(name)?[2]:[];'+
  'function control(actor,host){let tl;function build(name){if(tl)tl.kill();actor.rig.reset();if(name==="standUp"){const setup=actor.sequence([["sitDown"]]);setup.pause();setup.progress(1);actor.rig.render();setup.kill();if(actor.rig.s.ngoi<.95)throw Error("Stand-up preparation did not sit");}tl=actor.sequence([[name,...args(actor,name)]]);tl.pause(0);actor.rig.render();return tl}function seek(f){if(!Number.isFinite(f)||f<0||f>1)throw Error("Invalid progress");tl.pause();tl.progress(f);actor.rig.render();return tl.duration()}function rest(){if(tl)tl.kill();tl=null;actor.rig.reset();actor.rig.render()}return {actor,host,build,seek,rest}}'+
  'for(const d of input.rows){const card=document.createElement("section");card.className="card";const h=document.createElement("h2");h.textContent=d.displayName;card.append(h);const small=document.createElement("small");small.textContent=d.speciesId;card.append(small);const host=document.createElement("div");host.className="host";card.append(host);document.querySelector("main").append(card);const actor=adapter.create(host,d),p=control(actor,host),select=document.createElement("select"),scrub=document.createElement("input"),play=document.createElement("button");scrub.type="range";scrub.min=0;scrub.max=1000;scrub.value=0;scrub.setAttribute("aria-label","Timeline position");select.setAttribute("aria-label","Action");play.textContent="Play";for(const name of actor.metadata.capabilities){const opt=document.createElement("option");opt.textContent=name;opt.value=name;select.append(opt)}let tl=p.build("idle");select.onchange=()=>{tl=p.build(select.value);scrub.value=0;play.textContent="Play"};scrub.oninput=()=>{p.seek(Number(scrub.value)/1000);play.textContent="Play"};play.onclick=()=>{if(tl.isActive()){tl.pause();play.textContent="Play"}else{if(tl.progress()>=1)tl.progress(0);tl.eventCallback("onUpdate",()=>scrub.value=Math.round(tl.progress()*1000));tl.eventCallback("onComplete",()=>play.textContent="Play");tl.play();play.textContent="Pause"}};card.append(select,scrub,play);aceB8.push(p)}'+
  'const scene=document.getElementById("scene"),floor=370,w=scene.clientWidth;function place(x,width,frame,ground){const host=document.createElement("div");host.className="actor";const scale=width/frame.w;Object.assign(host.style,{width:width+"px",height:(frame.h*scale)+"px",left:x+"px",top:(floor-ground*scale)+"px"});scene.append(host);return host}'+
  'const foundry=ACESpecies.createFoundry(input.manifest),humans=ACESpecies.createRuntimeAdapter(foundry,VGCharacter),hf=VGCharacter.RigSVG.KHUNG;const hw=Math.min(300,w*.23),human=humans.create(place(w*.035,hw,hf,428),input.human);window.aceB8Human=human;'+
  'for(const [i,d] of input.rows.entries()){const pf=VGCharacter.RigThu.KHUNG,pw=Math.min(300,hw*d.scale),x=w*(.27+i*.70/input.rows.length);const host=place(x,pw,pf,292);const a=adapter.create(host,d);a.rig.state.facing=-1;a.rig.render();aceB8Mixed.push({actor:a,host})}window.aceB8Floor=floor;'+
  'for(const id of ["shiba","cat","rabbit"]){const host=document.createElement("div");host.style.width="400px";host.style.height="330px";document.getElementById("legacy").append(host);const a=VGCharacter.createPet(host,{species:id,config:null});aceB8Legacy.push({id,actor:a,host})}document.title="DONE";document.getElementById("status").textContent="Ready"}catch(error){document.title="ERROR";document.getElementById("status").textContent=String(error);throw error}</script></html>';
  writeFileSync(target,html,{encoding:'utf8',flag:'wx'});
}
try{
  const api=verify(),[cmd,...args]=process.argv.slice(2);
  if(cmd==='list'&&args.length===0)console.log(JSON.stringify(stored,null,2));
  else if(cmd==='validate'&&args.length===1){const a=createSpeciesAdapter(api);console.log(JSON.stringify({valid:true,actors:cast(args[0]).map(d=>{const p=a.prepare(d);return {id:d.id,species:d.speciesId,fingerprint:p.visualFingerprint};})},null,2));}
  else if(cmd==='preview'&&args.length===2)preview(cast(args[0]),args[1]);
  else throw Error('Usage: node foundry/b8-cli.mjs list | validate CAST.json | preview CAST.json OUTPUT.html');
}catch(error){console.error('B8: '+error.message);process.exitCode=1;}
