import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {canonical,sha256} from '../foundry/core.mjs';
import {loadTrusted} from '../foundry/b11-trusted.mjs';
import {actingCatalog} from '../foundry/b10-acting.mjs';
import {productionActingCatalog,pinProductionAct,resolveProductionAct} from '../foundry/b1111-acting.mjs';
const run=(args,input)=>spawnSync(process.execPath,['foundry/b11-cast.mjs',...args],{input,encoding:'utf8',maxBuffer:8*1024*1024});
const load=p=>JSON.parse(readFileSync('foundry/collections/'+p+'.json','utf8'));
test('production admission is explicit, family checked and preserves exact authored steps',()=>{
 const {runtime}=loadTrusted(),all=actingCatalog(),admitted=productionActingCatalog();
 assert.equal(all.length,100);assert.equal(admitted.length,30);
 let accepted=0,rejected=0;
 for(const e of all){
  const pin={id:e.id,digest:e.digest};
  if(admitted.some(x=>x.id===e.id)){
   const v=resolveProductionAct(pin,e.family,runtime);
   assert.deepEqual(v.steps,e.steps.map(s=>typeof s==='string'?[s]:s));
   assert.deepEqual(pinProductionAct(e.id),pin);
   assert.throws(()=>resolveProductionAct({...pin,digest:'0'.repeat(64)},e.family,runtime));
   assert.throws(()=>resolveProductionAct({...pin,steps:[]},e.family,runtime));
   assert.throws(()=>resolveProductionAct(pin,e.family==='human'?'cat':'human',runtime));accepted++;
  }else{
   assert.throws(()=>pinProductionAct(e.id));assert.throws(()=>resolveProductionAct(pin,e.family,runtime));rejected++;
  }
 }
 assert.equal(accepted,30);assert.equal(rejected,70);
});
test('native loader compilation, provenance and ordinary action permissions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ace-acting-'));
 try{
   const d=load('b113-people')[0],file=join(dir,'actor.json');writeFileSync(file,JSON.stringify(d));
   const p=run(['pin',file]);assert.equal(p.status,0,p.stderr);const ref=JSON.parse(p.stdout);
   const pin=pinProductionAct('ace_b10_formal_welcome'),entry={name:'hero',ref,steps:[['aceAct',pin]]};
   const a=run(['compile'],JSON.stringify([entry]));assert.equal(a.status,0,a.stderr);
   const report=JSON.parse(a.stdout);assert.equal(report.digest,sha256(report.loader));new Function(report.loader);
   assert.deepEqual(report.rows[0].acting.steps,[['salute'],['introduce'],['bow']]);
   assert.equal(report.actingSources.catalog,sha256(readFileSync('foundry/b10-acting.mjs','utf8')));
   assert.equal(report.actingSources.admission,sha256(readFileSync('foundry/b1111-acting.mjs','utf8')));
   assert.equal(run(['compile'],JSON.stringify([entry])).stdout,a.stdout);
   for(const steps of [[['salute']],[['aceAct',pin],['wave']],[['aceAct',{...pin,digest:'0'.repeat(64)}]],[['aceAct',pinProductionAct('ace_b10_alert_to_calm')]],[['aceAct',pin,{override:true}]]]){
    assert.notEqual(run(['compile'],JSON.stringify([{...entry,steps}])).status,0);
   }
   const legacy=run(['compile'],JSON.stringify([{...entry,steps:[['idle',1]]}]));assert.equal(legacy.status,0,legacy.stderr);
   const normal=JSON.parse(legacy.stdout);assert.ok(!normal.actingSources&&!normal.rows[0].acting&&!normal.loader.includes('assertActing'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
