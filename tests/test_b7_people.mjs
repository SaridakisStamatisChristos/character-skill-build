import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createFoundry,createRuntimeAdapter,canonical} from '../foundry/core.mjs';
import {createPeopleLibrary,loadPeopleLibrary} from '../foundry/b7-library.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const foundry=createFoundry(JSON.parse(read('foundry/asset-manifest.json')));
const definitions=JSON.parse(read('foundry/collections/b7-people.json'));
const metadata=JSON.parse(read('foundry/collections/b7-people-metadata.json'));
const lib=createPeopleLibrary(foundry,definitions,metadata);
test('twelve canonical authored identities and matched reusable profiles',()=>{
  assert.equal(lib.list().length,12);assert.equal(lib.profiles().length,12);
  assert.deepEqual(new Set(lib.list().map(e=>e.age)),new Set(['child','teen','adult','elder']));
  const designs=new Set();
  for(const d of definitions){
    const {colors,...morphology}=d.morphology;
    designs.add(canonical(morphology));
    assert.deepEqual(foundry.importDefinition(foundry.exportDefinition(d)),d);
    assert.deepEqual(lib.get(d.characterId),d);
  }
  assert.equal(designs.size,12);
  assert.equal(loadPeopleLibrary().list().length,12);
  const a=lib.get(definitions[0].characterId),p=lib.profiles()[1];
  const derived=lib.createWithBodyProfile(p.id,a,{characterId:'ace_b7_derived_test',displayName:'Derived Test',seed:42});
  assert.equal(derived.morphology.bodyPreset,p.basePreset);
  assert.deepEqual(derived.morphology.proportions,p.proportions);
  assert.deepEqual(a,lib.get(a.characterId));
  assert.throws(()=>lib.createWithBodyProfile(p.id,a,{characterId:a.characterId,displayName:'Duplicate',seed:42}),/new identity/);
  assert.throws(()=>lib.createWithBodyProfile('missing',a,{characterId:'ace_new',displayName:'New',seed:42}),/unknown/);
});
test('negative catalog controls fail closed',()=>{
  for(const mutation of [
    m=>m.entries.pop(),m=>m.entries[1].characterId=m.entries[0].characterId,
    m=>m.entries[0].alternateOutfit='unknown',
    m=>m.entries[0].bodyProfileId='missing',
    m=>m.bodyProfiles[0].proportions.headSize=999,
    m=>m.bodyProfiles[0].license='unknown',
    m=>m.bodyProfiles[0].family='quadruped',
    m=>m.entries[0].script='evil'
  ]){const m=structuredClone(metadata);mutation(m);assert.throws(()=>createPeopleLibrary(foundry,definitions,m));}
  const bad=structuredClone(definitions);bad[0].visualFingerprint='0'.repeat(64);
  assert.throws(()=>createPeopleLibrary(foundry,bad,metadata),/fingerprint/);
});
for(const kind of ['iife','slim'])test('real '+kind+' registry: 12 identities, alternate costumes, closed shoes, legacy untouched',()=>{
  const api=new Function(read('dist/character.'+kind+'.js')+'\nreturn VGCharacter;')(),before=api.list(),a=createRuntimeAdapter(foundry,api);
  const geometries=new Set(),variants=lib.alternateCast();
  for(const d of definitions){
    const p=a.prepare(d),g=api.kit.partsOf(p.registryId),v=variants.find(x=>x.characterId===d.characterId),alt=a.prepare(v),g2=api.kit.partsOf(alt.registryId);
    assert.equal(v.visualFingerprint,d.visualFingerprint);
    assert.notEqual(p.registryId,alt.registryId);
    assert.equal(typeof g.shoes('probe','L',{giay:'#222222'},400),'string');
    assert.match(g.shoes('probe','L',{giay:'#222222'},400),/probe-banL/);
    const geometry=x=>[x.headSize,x.legScale,x.torsoWidth,x.upperArmLength,x.armThickness,x.handSize,x.stoop,x.legGap,x.faceShape];
    assert.deepEqual(geometry(g),geometry(g2));
    geometries.add(canonical(geometry(g)));
    assert.equal(api.list().people[p.registryId],d.displayName);
    assert.deepEqual(p.meta.actions,d.capabilities.actions);
  }
  assert.equal(geometries.size,12);
  assert.deepEqual(Object.fromEntries(Object.keys(before.people).map(k=>[k,api.list().people[k]])),before.people);
  assert.deepEqual(api.list().pets,before.pets);
});
test('natural CLI commands and exclusive output',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'ace-b7-'));
  try{
    const run=(...args)=>spawnSync(process.execPath,['foundry/b7-library.mjs',...args],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
    const output=join(tmp,'alternate.json');
    assert.equal(JSON.parse(run('list').stdout).length,12);
    assert.equal(JSON.parse(run('profiles').stdout).length,12);
    let r=run('alternate',output);assert.equal(r.status,0,r.stderr);
    assert.deepEqual(JSON.parse(readFileSync(output,'utf8')),lib.alternateCast());
    assert.notEqual(run('alternate',output).status,0);
    assert.notEqual(run('unknown').status,0);
  }finally{rmSync(tmp,{recursive:true,force:true});}
});
