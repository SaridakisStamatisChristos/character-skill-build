// Trusted local publication validator: user data arrives only on stdin.
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createFoundry} from './core.mjs';
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
function trusted(path){
 if(typeof path!=='string'||! /^(runtime|characters|dist|vendor|configs)\//.test(path)||path.split(/[\\/]/).some(s=>s==='.'||s==='..')||isAbsolute(path))throw Error('invalid trusted path');
 const actual=realpathSync(resolve(root,path)),rel=relative(root,actual);
 if(rel==='..'||rel.startsWith('../')||rel.startsWith('..\\')||isAbsolute(rel))throw Error('asset outside checkout');
 return readFileSync(actual);
}
export function loadTrusted(){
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
 const foundry=createFoundry(manifest);
 const runtime=new Function(new TextDecoder('utf-8',{fatal:true}).decode(trusted('dist/character.slim.js'))+'\nreturn VGCharacter;')();
 return {manifest,foundry,runtime};
}
