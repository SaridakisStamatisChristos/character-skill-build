// Compile a validated, immutable cast into a local browser loader.
import {readFileSync} from 'node:fs';
import {canonical,cleanData,sha256,parseDefinition,createRuntimeAdapter} from './core.mjs';
import {createSpeciesAdapter,validateSpeciesPreset,validateSpeciesAction} from './b8-species.mjs';
import {loadTrusted} from './b11-trusted.mjs';
const {manifest,foundry,runtime}=loadTrusted();
const core=createRuntimeAdapter(foundry,runtime),species=createSpeciesAdapter(runtime);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function pin(input){
  const kind=own(input,'speciesId')?'species':'core';
  const definition=kind==='core'?foundry.validate(input):validateSpeciesPreset(input);
  const characterId=kind==='core'?definition.characterId:definition.id;
  return {kind,characterId,revision:definition.revision,digest:sha256(canonical(definition)),definition};
}
function action(ref,name,args){
  if(ref.kind==='species')return validateSpeciesAction(ref.definition,name,args);
  const d=ref.definition;
  if(!d.capabilities.actions.includes(name))throw Error('undeclared action '+name);
  const num=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
  if(name==='idle'){if(args.length!==1||!num(args[0],.5,8))throw Error('idle seconds out of range');}
  else if(name==='walk'){if(args.length!==2||!Number.isInteger(args[0])||!num(args[0],2,8)||!num(args[1],-120,120))throw Error('walk bounds');}
  else if(name==='express'){if(args.length!==2||!runtime.list().expressions.includes(args[0])||!num(args[1],.5,3))throw Error('invalid expression');}
  else if(args.length)throw Error('unexpected action arguments');
}
function compile(input){
  if(!Array.isArray(input)||!input.length||input.length>32)throw Error('bounded nonempty cast required');
  const names=new Set(),ids=new Map(),rows=[];
  for(const entry of input){
    if(!entry||Object.keys(entry).sort().join(',')!=='name,ref,steps'||typeof entry.name!=='string'||!/^[A-Za-z_][A-Za-z0-9_]*$/.test(entry.name)||names.has(entry.name))throw Error('invalid or duplicate cast name');
    names.add(entry.name);
    const ref=pin(entry.ref.definition);
    if(canonical(ref)!==canonical(entry.ref))throw Error('pinned definition mismatch');
    if(ids.has(ref.characterId)&&ids.get(ref.characterId)!==ref.digest)throw Error('conflicting identity revisions');
    ids.set(ref.characterId,ref.digest);
    if(!Array.isArray(entry.steps)||entry.steps.length>512)throw Error('invalid action list');
    for(const step of entry.steps){if(!Array.isArray(step)||!step.length||typeof step[0]!=='string')throw Error('explicit action tuple required');action(ref,step[0],step.slice(1));}
    const p=ref.kind==='core'?core.prepare(ref.definition):species.prepare(ref.definition);
    rows.push({name:entry.name,ref,family:ref.kind==='core'?p.d.family:'pet',base:ref.kind==='core'?(p.d.family==='human'?'default':p.d.species):p.metadata.base,visualFingerprint:ref.kind==='core'?p.d.visualFingerprint:p.visualFingerprint});
  }
  const sources=['core.mjs','b8-species.mjs'].map(p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,''));
  const payload=Buffer.from(canonical({manifest,rows}),'utf8').toString('base64');
  const loader='(function(){\n"use strict";\n'+sources.join('\n')+'\nconst payload=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('+JSON.stringify(payload)+'),c=>c.charCodeAt(0))));\nconst f=createFoundry(payload.manifest),a=createRuntimeAdapter(f,window.VGCharacter),b=createSpeciesAdapter(window.VGCharacter);\nconst cast=new Map(payload.rows.map(row=>[row.name,row.ref]));\nfor(const ref of cast.values())(ref.kind==="core"?a:b).prepare(ref.definition);\nwindow.ACEB11Cast=Object.freeze({create(host,name){const ref=cast.get(name);if(!ref)throw Error("unknown pinned cast member");return (ref.kind==="core"?a:b).create(host,ref.definition);}});\n})();\n';
  return {rows,loader,digest:sha256(loader),sources:sources.map(sha256)};
}
try{
  const cmd=process.argv[2],bytes=readFileSync(cmd==='pin'?process.argv[3]:0);
  if(bytes.length>2000000)throw Error('cast input too large');
  const data=parseDefinition(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(cmd==='pin')process.stdout.write(canonical(pin(data))+'\n');
  else if(cmd==='compile')process.stdout.write(JSON.stringify(compile(data))+'\n');
  else throw Error('usage: pin definition.json | compile (stdin)');
}catch(e){console.error(String(e));process.exit(2);}
