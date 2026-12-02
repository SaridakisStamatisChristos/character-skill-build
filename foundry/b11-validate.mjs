// Trusted local publication validator: user data arrives only on stdin.
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createFoundry,createRuntimeAdapter,canonical,parseDefinition} from './core.mjs';
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
function trusted(path){
 if(typeof path!=='string'||! /^(runtime|characters|dist|vendor|configs)\//.test(path)||path.split(/[\\/]/).some(s=>s==='.'||s==='..')||isAbsolute(path))throw Error('invalid trusted path');
 const actual=realpathSync(resolve(root,path)),rel=relative(root,actual);
 if(rel==='..'||rel.startsWith('../')||rel.startsWith('..\\')||isAbsolute(rel))throw Error('asset outside checkout');
 return readFileSync(actual);
}
let foundry,runtime;
try{
 const manifest=JSON.parse(readFileSync(resolve(root,'foundry/asset-manifest.json'),'utf8'));
 const integrity=JSON.parse(readFileSync(resolve(root,'foundry/runtime-integrity.json'),'utf8'));
 if(integrity.schemaVersion!==1||!Array.isArray(integrity.files)||!integrity.files.length)throw Error('invalid integrity inventory');
 const checked=new Set();
 for(const row of integrity.files){
   // Mutable local Studio configs do not enter the native executable.
   if(row.path.startsWith('configs/'))continue;
   const b=trusted(row.path);
   if(checked.has(row.path)||b.length!==row.size||createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==row.gitBlob)throw Error('runtime integrity mismatch: '+row.path);
   checked.add(row.path);
 }
 for(const a of Object.values(manifest.assets)){
   if(!checked.has(a.path)||createHash('sha256').update(trusted(a.path)).digest('hex')!==a.digest)throw Error('asset digest mismatch: '+a.path);
 }
 if(!checked.has('dist/character.slim.js'))throw Error('runtime bundle not in inventory');
 foundry=createFoundry(manifest);
 runtime=new Function(new TextDecoder('utf-8',{fatal:true}).decode(trusted('dist/character.slim.js'))+'\nreturn VGCharacter;')();
}catch(e){console.error(String(e));process.exit(3);}
try{
 const bytes=readFileSync(0);
 if(bytes.length>200000)throw Error('definition exceeds size limit');
 const d=foundry.validate(parseDefinition(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
 if(!/^ace_local_[a-z0-9_]{1,48}$/.test(d.characterId))throw Error('local namespace required');
 createRuntimeAdapter(foundry,runtime).prepare(d);
 process.stdout.write(canonical(d)+'\n');
}catch(e){console.error(String(e));process.exit(2);}
