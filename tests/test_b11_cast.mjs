import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {canonical,sha256} from '../foundry/core.mjs';
const run=(args,input)=>spawnSync(process.execPath,['foundry/b11-cast.mjs',...args],{input,encoding:'utf8'});
test('immutable core/species pins and deterministic native loader',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ace-cast-'));
 try{
   const pins=[];
   for(const p of ['b7-people','b8-pilots']){
     const def=JSON.parse(readFileSync('foundry/collections/'+p+'.json'))[0];
     const path=join(dir,p+'.json');writeFileSync(path,JSON.stringify(def));
     const result=run(['pin',path]);assert.equal(result.status,0,result.stderr);pins.push(JSON.parse(result.stdout));
   }
   const entries=pins.map((ref,i)=>({name:'actor'+i,ref,steps:[['idle',1]]}));
   const a=run(['compile'],JSON.stringify(entries));assert.equal(a.status,0,a.stderr);
   assert.equal(run(['compile'],JSON.stringify(entries)).stdout,a.stdout);
   const p=JSON.parse(a.stdout);assert.equal(p.rows.length,2);assert.equal(p.digest,sha256(p.loader));
   assert.doesNotThrow(()=>new Function(p.loader));
   const bad=structuredClone(entries);bad[0].ref.digest='0'.repeat(64);assert.notEqual(run(['compile'],JSON.stringify(bad)).status,0);
   const wrong=structuredClone(entries);wrong[1].steps=[['speak','hello']];assert.notEqual(run(['compile'],JSON.stringify(wrong)).status,0);
   const conflict=structuredClone(entries[0]);conflict.name='other';conflict.ref.definition.revision++;
   conflict.ref.revision++;conflict.ref.digest=sha256(canonical(conflict.ref.definition));
   assert.notEqual(run(['compile'],JSON.stringify([...entries,conflict])).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
