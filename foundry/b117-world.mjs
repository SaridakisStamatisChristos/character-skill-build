import {canonical,cleanData,sha256,parseDefinition} from './core.mjs';
import {environmentCatalog,getEnvironment,selectEnvironment,validateEnvironmentSelection} from './b9-catalog.mjs';
import {mechanicalPresets,mechanicalCatalog,validateMechanical,validateMechanicalAction,mechanicalPose} from './b82-mechanics.mjs';
import {compileMechanicalSequence,pinWorldCamera,compileWorldCameraTrack} from './b119-choreography.mjs';
import {cameraCatalog} from './b10-camera.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===ks.slice().sort().join(',');
const within=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
export function pinMechanical(v){const definition=validateMechanical(v);return {kind:'mechanical',characterId:definition.id,revision:1,digest:sha256(canonical(definition)),definition};}
export function compileWorld(input){
 const q=cleanData(input);
 if(!(exact(q,['environment','mechanical','width','height'])||exact(q,['environment','mechanical','width','height','cameraTrack']))||!Number.isInteger(q.width)||!Number.isInteger(q.height)||!within(q.width,360,3840)||!within(q.height,360,3840)||!Array.isArray(q.mechanical)||q.mechanical.length>8)throw Error('invalid world request');
 const selection=validateEnvironmentSelection(q.environment),d=getEnvironment(selection.id);
 if(q.width/q.height!==(selection.aspect==='16:9'?16/9:9/16))throw Error('environment aspect mismatch');
 const names=new Set(),ids=new Map(),mechanical=q.mechanical.map(m=>{
   const sequenced=exact(m,['name','ref','mark','height','steps']);
   if(!(sequenced||exact(m,['name','ref','mark','height','start','duration','action']))||typeof m.name!=='string'||!/^[A-Za-z_][A-Za-z0-9_]{0,40}$/.test(m.name)||names.has(m.name)||!within(m.height,100,300)||(!sequenced&&(!within(m.start,0,60)||!within(m.duration,.5,8)||!Array.isArray(m.action)||!m.action.length)))throw Error('invalid mechanical track');
   names.add(m.name);const ref=pinMechanical(m.ref?.definition);
   if(canonical(ref)!==canonical(m.ref))throw Error('mechanical pin mismatch');
   if(ids.has(ref.characterId)&&ids.get(ref.characterId)!==ref.digest)throw Error('conflicting mechanical identity');ids.set(ref.characterId,ref.digest);
   const mark=d.marks.find(v=>v.id===m.mark);if(!mark||!['center','partner','seat','interaction'].includes(mark.id))throw Error('unsupported mechanical mark');
   if(sequenced){const sequence=compileMechanicalSequence(ref.definition,m.steps);return {...m,ref,x:mark.x,z:mark.z,sequence};}
   const [action,...args]=validateMechanicalAction(m.action[0],m.action.slice(1));
   if(action==='idle'&&args[0]!==m.duration)throw Error('idle duration mismatch');
   for(let i=0;i<=120;i++){const p=mechanicalPose(ref.definition,action,args,i/120);if(!within(p.x,100,300))throw Error('mechanical travel outside stage envelope');}
   return {...m,ref,x:mark.x,z:mark.z};
 });
 const cameraTrack=compileWorldCameraTrack(d,q.cameraTrack===undefined?[]:q.cameraTrack,mechanical);
 const sources=['core.mjs','b9-catalog.mjs','b9-render.mjs','b82-mechanics.mjs','b10-camera.mjs','b119-choreography.mjs','b117-world-browser.mjs'];
 const raws=sources.map(p=>readFileSync(new URL(p,import.meta.url),'utf8'));
 const stored=JSON.parse(readFileSync(new URL('collections/b9-environments.json',import.meta.url),'utf8')),actual=environmentCatalog();
 if(stored.sourceDigest!==sha256(raws[1])||canonical(stored.environments)!==canonical(actual.environments)||canonical(stored.props)!==canonical(actual.props))throw Error('environment catalog integrity mismatch');
 const mech=JSON.parse(readFileSync(new URL('collections/b82-mechanics.json',import.meta.url),'utf8'));
 if(mech.sourceDigest!==sha256(raws[3])||canonical(mech.profiles)!==canonical(mechanicalCatalog())||canonical(mech.presets)!==canonical(mechanicalPresets()))throw Error('mechanical catalog integrity mismatch');
 const cameraStored=JSON.parse(readFileSync(new URL('collections/b10-cameras.json',import.meta.url),'utf8'));
 if(cameraStored.sourceDigest!==sha256(raws[4])||canonical(cameraStored.presets)!==canonical(cameraCatalog()))throw Error('camera catalog integrity mismatch');
 const payload={selection,mechanical,cameraTrack};
 const loader='(function(){\n"use strict";\n'+raws.map(s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')).join('\n')+'\nwindow.ACEB117World=Object.freeze({create(view,runtime){return createNativeWorld(view,runtime,'+JSON.stringify(payload)+');}});\n})();\n';
 return {selection,marks:d.marks,mechanical,cameraTrack,camera:d.camera,loader,digest:sha256(loader),sources:raws.map(sha256)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
 const cmd=process.argv[2];let result;
 if(cmd==='camera')result=pinWorldCamera(process.argv[3]);
 else if(cmd==='environment')result=selectEnvironment({id:process.argv[3],aspect:process.argv[4],lighting:process.argv[5]});
 else {const bytes=readFileSync(cmd==='pin-mechanical'?process.argv[3]:0);if(bytes.length>2000000)throw Error('world input too large');const v=parseDefinition(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(cmd==='pin-mechanical')result=pinMechanical(v);else if(cmd==='compile')result=compileWorld(v);else throw Error('unknown world command');}
 process.stdout.write(JSON.stringify(result)+'\n');
 }catch(e){console.error(String(e));process.exitCode=2;}
}
