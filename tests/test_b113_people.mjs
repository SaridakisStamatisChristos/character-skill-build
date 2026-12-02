import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFoundry,createRuntimeAdapter,canonical} from '../foundry/core.mjs';
import {createOriginalLibrary} from '../foundry/b113-library.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),j=p=>JSON.parse(read(p));
const f=createFoundry(j('foundry/asset-manifest.json')),old=j('foundry/collections/b7-people.json'),add=j('foundry/collections/b113-people.json'),m=j('foundry/collections/b113-people-metadata.json'),s=j('foundry/collections/b8-pilots.json'),b=j('foundry/collections/b82-mechanics.json').presets;
const lib=createOriginalLibrary(f,old,add,m,s,b);
test('100 distinct original candidates and exact 20 body profile inventory',()=>{
 assert.equal(lib.list().length,100);assert.equal(lib.profiles().length,20);assert.deepEqual(lib.categories(),{everyday:30,professional:15,historical:15,fantasy:15,science_fiction:15,non_human:10});
 assert.equal(lib.search('historical').length,15);assert.equal(lib.search('non_human').length,10);
 assert.equal(new Set(lib.list().filter(x=>x.geometryKey).map(x=>x.geometryKey)).size,95);
 for(const d of add)assert.deepEqual(lib.definition(d.characterId),d);
});
test('reject duplicate metadata, missing profile, and identity forgery',()=>{
 for(const mutate of [x=>x.entries.pop(),x=>x.entries[1].characterId=x.entries[0].characterId,x=>x.entries[0].bodyProfileId='missing',x=>x.entries[0].alternateOutfit='missing',x=>x.bodyProfiles[0].proportions=x.bodyProfiles[1].proportions]){
  const n=structuredClone(m);mutate(n);assert.throws(()=>createOriginalLibrary(f,old,add,n,s,b));
 }
 const n=structuredClone(add);n[0].visualFingerprint='0'.repeat(64);assert.throws(()=>createOriginalLibrary(f,old,n,m,s,b));
});
for(const kind of ['iife','slim'])test('native '+kind+' 95 definitions and 78 changed wardrobes',()=>{
 const api=new Function(read('dist/character.'+kind+'.js')+'\nreturn VGCharacter;')(),before=api.list(),a=createRuntimeAdapter(f,api);
 for(const d of [...old,...add]){
  const p=a.prepare(d);assert.deepEqual(p.meta.actions,d.capabilities.actions);
  if(d.family==='human'&&add.includes(d)){
   const v=lib.alternate(d.characterId),q=a.prepare(v);assert.equal(v.visualFingerprint,d.visualFingerprint);assert.notEqual(p.registryId,q.registryId);
   const shape=x=>{const g=api.kit.partsOf(x.registryId);return [g.headSize,g.legScale,g.torsoWidth,g.faceShape]};
   assert.deepEqual(shape(p),shape(q));
  }
 }
 assert.deepEqual(Object.fromEntries(Object.keys(before.people).map(k=>[k,api.list().people[k]])),before.people);assert.deepEqual(api.list().pets,before.pets);
});
