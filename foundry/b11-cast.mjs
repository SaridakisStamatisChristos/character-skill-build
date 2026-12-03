// Compile a validated, immutable cast into a local browser loader.
import {readFileSync} from 'node:fs';
import {canonical,cleanData,sha256,parseDefinition,createRuntimeAdapter} from './core.mjs';
import {createSpeciesAdapter,validateSpeciesPreset,validateSpeciesAction} from './b8-species.mjs';
import {createVisualAdapter,catalog} from './b72-assets.mjs';
import {pinVisual,attachVisualProfile} from './b116-look.mjs';
import {actingCatalog} from './b10-acting.mjs';
import {pinProductionAct,productionActingCatalog,resolveProductionAct} from './b1111-acting.mjs';
import {loadTrusted} from './b11-trusted.mjs';
const {manifest,foundry,runtime}=loadTrusted();
const core=createRuntimeAdapter(foundry,runtime),species=createSpeciesAdapter(runtime),visual=createVisualAdapter(foundry,runtime,core);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function pin(input){
  if(own(input,'selection')||own(input,'base'))return pinVisual(foundry,input);
  const kind=own(input,'speciesId')?'species':'core';
  const definition=kind==='core'?foundry.validate(input):validateSpeciesPreset(input);
  const characterId=kind==='core'?definition.characterId:definition.id;
  return {kind,characterId,revision:definition.revision,digest:sha256(canonical(definition)),definition};
}
function action(ref,name,args){
  if(ref.kind==='species')return validateSpeciesAction(ref.definition,name,args);
  const d=ref.kind==='visual'?ref.definition.base:ref.definition;
  if(name==='aceProfile'){
    if(ref.kind!=='visual'||!ref.definition.selection.expression||args.length!==1||typeof args[0]!=='number'||!Number.isFinite(args[0])||args[0]<.5||args[0]>3)throw Error('profile not pinned or invalid duration');
    return;
  }
  if(!d.capabilities.actions.includes(name))throw Error('undeclared action '+name);
  const num=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
  if(name==='idle'){if(args.length!==1||!num(args[0],.5,8))throw Error('idle seconds out of range');}
  else if(name==='walk'){if(args.length!==2||!Number.isInteger(args[0])||!num(args[0],2,8)||!num(args[1],-120,120))throw Error('walk bounds');}
  else if(name==='express'){if(args.length!==2||!runtime.list().expressions.includes(args[0])||!num(args[1],.5,3))throw Error('invalid expression');}
  else if(args.length)throw Error('unexpected action arguments');
}
function actingFamily(ref){
  if(ref.kind==='species')return species.prepare(ref.definition).blueprint.loai;
  const d=ref.kind==='visual'?ref.definition.base:ref.definition;
  return d.family==='human'?'human':runtime.RigThu.LOAI[d.species]?.loai;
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
    let acting;
    for(const step of entry.steps){
      if(!Array.isArray(step)||!step.length||typeof step[0]!=='string')throw Error('explicit action tuple required');
      if(step[0]==='aceAct'){
        if(step.length!==2||entry.steps.length!==1)throw Error('acting requires exclusive standalone recipe');
        const d=ref.kind==='visual'?ref.definition.base:ref.definition;
        if(d.acting&&Object.keys(d.acting.defaultPose).some(k=>k!=='smile'))throw Error('acting requires standing rest pose');
        if(d.acting&&Object.entries(d.acting.motionRanges).some(([k,v])=>k!=='smile'||v[0]>-1||v[1]<1))throw Error('acting recipe conflicts with explicit motion range');
        acting=resolveProductionAct(step[1],actingFamily(ref),runtime);
      }else action(ref,step[0],step.slice(1));
    }
    if(ref.kind==='visual'){
      const p=visual.prepare(ref.definition.base,ref.definition.selection);
      rows.push({name:entry.name,ref,family:'human',base:'default',visualFingerprint:p.visualFingerprint});
    }else{
      const p=ref.kind==='core'?core.prepare(ref.definition):species.prepare(ref.definition);
      rows.push({name:entry.name,ref,family:ref.kind==='core'?p.d.family:'pet',base:ref.kind==='core'?(p.d.family==='human'?'default':p.d.species):p.metadata.base,visualFingerprint:ref.kind==='core'?p.d.visualFingerprint:p.visualFingerprint});
    }
    if(acting)rows.at(-1).acting=acting;
  }
  const sources=['core.mjs','b8-species.mjs'].map(p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,''));
  const hasActing=rows.some(r=>r.acting);
  let actingSources;
  if(hasActing){
    const raw=readFileSync(new URL('b10-acting.mjs',import.meta.url),'utf8'),stored=JSON.parse(readFileSync(new URL('collections/b10-acting.json',import.meta.url),'utf8'));
    if(stored.sourceDigest!==sha256(raw)||canonical(stored.composites)!==canonical(actingCatalog()))throw Error('acting catalog integrity mismatch');
    actingSources={catalog:sha256(raw),admission:sha256(readFileSync(new URL('b1111-acting.mjs',import.meta.url),'utf8'))};
  }
  const hasVisual=rows.some(r=>r.ref.kind==='visual');
  if(hasVisual){
    const raw=readFileSync(new URL('b72-assets.mjs',import.meta.url),'utf8'),stored=JSON.parse(readFileSync(new URL('collections/b72-catalog.json',import.meta.url),'utf8'));
    if(stored.sourceDigest!==sha256(raw)||canonical(stored.assets)!==canonical(catalog()))throw Error('visual catalog integrity mismatch');
    const strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
    const look=strip(readFileSync(new URL('b116-look.mjs',import.meta.url),'utf8'));
    sources.push('const visualModule=(()=>{\n'+strip(raw)+'\n'+look+'\nreturn {createVisualAdapter,attachVisualProfile};\n})();');
  }
  const payload=Buffer.from(canonical({manifest,rows,...(hasActing?{actingSources}:{})}),'utf8').toString('base64');
  let loader='(function(){\n"use strict";\n'+sources.join('\n')+'\nconst payload=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('+JSON.stringify(payload)+'),c=>c.charCodeAt(0))));\nconst f=createFoundry(payload.manifest),a=createRuntimeAdapter(f,window.VGCharacter),b=createSpeciesAdapter(window.VGCharacter);\nconst cast=new Map(payload.rows.map(row=>[row.name,row.ref]));\nfor(const ref of cast.values())(ref.kind==="core"?a:b).prepare(ref.definition);\nwindow.ACEB11Cast=Object.freeze({create(host,name){const ref=cast.get(name);if(!ref)throw Error("unknown pinned cast member");return (ref.kind==="core"?a:b).create(host,ref.definition);}});\n})();\n';
  const guard=source=>hasActing?source.replace('window.ACEB11Cast=Object.freeze({create(host,name){','function assertActing(name,created){const s=created.rig.s;if(payload.rows.some(r=>r.name===name&&r.acting)&&(!s||Math.abs(s.x||0)>.05||s.mo<.95||(s.seat||s.ngoi||s.nam||s.lie42e||s.kneel||0)>.05))throw Error("acting requires native standing rest");return created;}\nwindow.ACEB11Cast=Object.freeze({create(host,name){').replace('return (ref.kind==="core"?a:b).create(host,ref.definition);','return assertActing(name,(ref.kind==="core"?a:b).create(host,ref.definition));').replace('return visualModule.attachVisualProfile(v.create(host,ref.definition.base,ref.definition.selection),window.gsap);','return assertActing(name,visualModule.attachVisualProfile(v.create(host,ref.definition.base,ref.definition.selection),window.gsap));'):source;
  if(hasVisual){
    let integrated=loader.replace('const cast=new Map(payload.rows.map(row=>[row.name,row.ref]));','const v=visualModule.createVisualAdapter(f,window.VGCharacter,a);\nconst cast=new Map(payload.rows.map(row=>[row.name,row.ref]));').replace('for(const ref of cast.values())(ref.kind==="core"?a:b).prepare(ref.definition);','for(const ref of cast.values())if(ref.kind==="visual")v.prepare(ref.definition.base,ref.definition.selection);else (ref.kind==="core"?a:b).prepare(ref.definition);').replace('return (ref.kind==="core"?a:b).create(host,ref.definition);','if(ref.kind==="visual")return visualModule.attachVisualProfile(v.create(host,ref.definition.base,ref.definition.selection),window.gsap);return (ref.kind==="core"?a:b).create(host,ref.definition);');
    integrated=guard(integrated);
    return {rows,loader:integrated,digest:sha256(integrated),sources:sources.map(sha256),...(hasActing?{actingSources}:{})};
  }
  loader=guard(loader);
  return {rows,loader,digest:sha256(loader),sources:sources.map(sha256),...(hasActing?{actingSources}:{})};
}
try{
  const cmd=process.argv[2];
  if(cmd==='acting-pin'){process.stdout.write(canonical(pinProductionAct(process.argv[3]))+'\n');process.exit(0);}
  if(cmd==='acting-list'){process.stdout.write(canonical(productionActingCatalog())+'\n');process.exit(0);}
  const bytes=readFileSync(cmd==='pin'?process.argv[3]:0);
  if(bytes.length>2000000)throw Error('cast input too large');
  const data=parseDefinition(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(cmd==='pin')process.stdout.write(canonical(pin(data))+'\n');
  else if(cmd==='compile')process.stdout.write(JSON.stringify(compile(data))+'\n');
  else throw Error('usage: pin definition.json | compile (stdin)');
}catch(e){console.error(String(e));process.exit(2);}
