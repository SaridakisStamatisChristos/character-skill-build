import test from 'node:test';
import assert from 'node:assert/strict';
import {compileWorld,pinMechanical} from '../foundry/b117-world.mjs';
import {selectEnvironment,environmentCatalog} from '../foundry/b9-catalog.mjs';
import {mechanicalPresets} from '../foundry/b82-mechanics.mjs';
import {sha256} from '../foundry/core.mjs';
const request={environment:selectEnvironment({id:'classroom'}),width:1920,height:1080,mechanical:[{name:'atlas',ref:pinMechanical(mechanicalPresets()[0]),mark:'partner',height:200,start:0,duration:2,action:['walk',40]}]};
test('all 50 environment pins compile both aspect ratios',()=>{
 for(const e of environmentCatalog().environments)for(const aspect of ['16:9','9:16']){
   const q=compileWorld({...request,environment:selectEnvironment({id:e.id,aspect}),width:aspect==='16:9'?1920:1080,height:aspect==='16:9'?1080:1920,mechanical:[]});
   assert.equal(q.digest,sha256(q.loader));assert.equal(q.selection.id,e.id);new Function(q.loader);
 }
});
test('mechanical compiler deterministic and fail closed',()=>{
 const a=compileWorld(request),b=compileWorld(request);assert.deepEqual(a,b);new Function(a.loader);
 for(const mutate of [q=>q.environment.assetDigest='0'.repeat(64),q=>q.mechanical[0].ref.digest='0'.repeat(64),q=>q.mechanical[0].action=['walk',1000],q=>q.mechanical[0].action=['reach',{x:0,y:0}],q=>q.mechanical[0].mark='exit',q=>q.width=1080,q=>q.mechanical.push(q.mechanical[0])]){
   const q=structuredClone(request);mutate(q);assert.throws(()=>compileWorld(q));
 }
});
