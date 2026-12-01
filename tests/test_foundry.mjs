import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {sha256,canonical,parseDefinition,createFoundry,createRuntimeAdapter} from '../foundry/core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');
const manifest=JSON.parse(read('foundry/asset-manifest.json'));
const pilots=JSON.parse(read('foundry/pilots.json'));
const foundry=createFoundry(manifest);
const adult=pilots.find(d=>d.characterId==='ace_pilot_adult');
const child=pilots.find(d=>d.characterId==='ace_pilot_child');
const pet=pilots.find(d=>d.family==='pet');
const make=(seed,id='ace_seed')=>foundry.generate({seed,characterId:id,displayName:'Seed Test'});
const runtime=kind=>new Function(read('dist/character.'+kind+'.js')+'\nreturn VGCharacter;')();
const withRaw=d=>{const x=structuredClone(d);delete x.assets;delete x.visualFingerprint;return x};

test('SHA-256 uses the same UTF-8 bytes as independent Node crypto',()=>{
  for(const s of ['', 'abc','a'.repeat(1000),'Καλημέρα 世界 🌿', canonical(adult), 'x'.repeat(56),'x'.repeat(64)])
    assert.equal(sha256(s),createHash('sha256').update(s).digest('hex'));
});
test('canonical round trip, key order, migration and seed replay',()=>{
  const fingerprints=new Set();
  for(let seed=0;seed<256;seed++){
    const d=make(seed);
    assert.deepEqual(foundry.importDefinition(foundry.exportDefinition(d)),d);
    assert.equal(canonical(d),canonical(make(seed)));
    fingerprints.add(d.visualFingerprint);
  }
  assert.ok(fingerprints.size>=250);
  const old={...adult,schemaVersion:0,id:adult.characterId,version:adult.revision};
  delete old.characterId;delete old.revision;
  assert.equal(canonical(foundry.validate(old)),canonical(adult));
  assert.equal(canonical({z:2,a:1}),canonical({a:1,z:2}));
});
test('composition is dependency ordered, revision pinned and isolated',()=>{
  const d={schemaVersion:1,characterId:'ace_derived',revision:1,displayName:'Derived',provenance:adult.provenance,seed:1,extends:{characterId:adult.characterId,revision:1},morphology:{bodyPreset:'child',faceShape:{halfWidth:51}}};
  const derived=foundry.validate(d,[adult]);
  assert.equal(derived.morphology.bodyPreset,'child');
  assert.equal(derived.morphology.faceShape.chinLength,adult.morphology.faceShape.chinLength);
  assert.notEqual(derived.visualFingerprint,adult.visualFingerprint);
  assert.equal(foundry.resolveAll([d,adult]).length,2);
  assert.throws(()=>foundry.validate(d),/missing base/);
  assert.throws(()=>foundry.validate({...d,extends:{characterId:adult.characterId,revision:2}},[adult]),/revision mismatch/);
  assert.throws(()=>foundry.resolveAll([d,{...d}]),/duplicate/);
  assert.throws(()=>foundry.resolveAll([{...d,extends:{characterId:d.characterId,revision:1}}]),/cycle/);
  assert.throws(()=>foundry.validate({...d,species:'dog'},[adult]),/cannot switch/);
});
test('malformed, prototype, duplicate, excessive depth, non-finite, markup and digest inputs fail closed',()=>{
  for(const s of ['{"a":1,"a":2}','{"a":1,"\\u0061":2}','{"__proto__":{}}','{"constructor":{}}','{"x":1e999}','{"x":1} false','[1,]','{"a":01}','[ '.repeat(34)+'0'+']'.repeat(34)])
    assert.throws(()=>parseDefinition(s),Error,s);
  const attacks=[
    {...adult,unknown:1},{...adult,displayName:'<svg onload=alert(1)>'},
    {...adult,seed:Infinity},{...adult,seed:-1},{...adult,revision:0},
    {...adult,characterId:'../../escape'},{...adult,characterId:'ace_../escape'},
    {...adult,morphology:{...adult.morphology,colors:{...adult.morphology.colors,skin:'url(https://evil.example)'}}},
    {...adult,morphology:{...adult.morphology,faceShape:{halfWidth:100000}}},
    {...adult,morphology:{...adult.morphology,hairPreset:'<path/>'}},
    {...adult,visualFingerprint:'0'.repeat(64)},
    {...adult,assets:adult.assets.map(a=>({...a,digest:'0'.repeat(64)}))},
    {...adult,wardrobe:{...adult.wardrobe,accessories:[{id:'mask',slot:'face_wear',zOrder:10},{id:'mask',slot:'face_wear',zOrder:10}]}},
    {...adult,capabilities:{...adult.capabilities,actions:['unknownAction']}},
    {...adult,acting:{...adult.acting,motionRanges:{smile:[.8,-.2]}}}
  ];
  for(const v of attacks)assert.throws(()=>foundry.validate(v),Error);
  const getter={...adult};Object.defineProperty(getter,'displayName',{get(){throw new Error('getter executed')},enumerable:true});
  assert.throws(()=>foundry.validate(getter),/accessor/);
  const polluted=JSON.parse('{"__proto__":{"bad":true}}');assert.throws(()=>foundry.validate(polluted),/forbidden/);
  assert.equal({}.bad,undefined);
});
test('costume changes do not mutate stable identity; scene state cannot write identity',()=>{
  const alternate=foundry.withWardrobe(adult,{...adult.wardrobe,outfitId:'suit'});
  assert.equal(alternate.visualFingerprint,adult.visualFingerprint);
  assert.notEqual(canonical(alternate.wardrobe),canonical(adult.wardrobe));
  const state={x:1,y:2,scale:1,facing:1,pose:{smile:.5},mood:'happy',heldObjects:{L:'cup'},costume:'suit',lighting:'day',camera:'wide'};
  assert.deepEqual(foundry.sceneState(state,adult),state);
  assert.throws(()=>foundry.sceneState({...state,characterId:'ace_other'},adult),/unknown/);
  assert.throws(()=>foundry.sceneState({...state,heldObjects:{L:'cup'}},pet),/unknown/);
});
for(const kind of ['iife','slim']){
  test('real '+kind+' registry preserves old IDs and supports pilot definitions',()=>{
    const api=runtime(kind),original=api.list(),adapter=createRuntimeAdapter(foundry,api);
    for(const d of pilots){
      const p=adapter.prepare(d);
      assert.equal(p.d.characterId,d.characterId);
      assert.ok(p.meta.actions.length);
      assert.deepEqual(Object.keys(p.meta.actionContracts).sort(),p.meta.actions);
      if(d.family==='human'){
        assert.equal(api.list().people[p.registryId],d.displayName);
        assert.equal(typeof api.kit.partsOf(p.registryId).hair,'function');
      }else assert.deepEqual(api.validateConfig(p.config,'pet'),[]);
    }
    const a=adapter.prepare(adult),c=adapter.prepare(child);
    assert.notEqual(api.kit.partsOf(a.registryId).headSize,api.kit.partsOf(c.registryId).headSize);
    assert.notEqual(api.kit.partsOf(a.registryId).faceShape.halfWidth,api.kit.partsOf(c.registryId).faceShape.halfWidth);
    const alt=adapter.prepare(foundry.withWardrobe(adult,{...adult.wardrobe,outfitId:'suit'}));
    assert.notEqual(alt.registryId,a.registryId);
    assert.equal(alt.d.visualFingerprint,a.d.visualFingerprint);
    assert.deepEqual(Object.keys(original.people).map(k=>api.list().people[k]),Object.values(original.people));
    assert.deepEqual(api.list().pets,original.pets);
    assert.throws(()=>adapter.prepare({...withRaw(adult),revision:2}),/immutable/);
    const unsupported=withRaw(pet);unsupported.capabilities.actions=['wave'];
    assert.throws(()=>adapter.prepare(unsupported),/unsupported action/);
  });
}
test('local CLI natural invocation, integrity, previews, compile and no overwrite',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'ace-foundry-'));
  try{
    const call=(...args)=>spawnSync(process.execPath,['foundry/cli.mjs',...args],{cwd:root,encoding:'utf8'});
    const ok=(...args)=>{const r=call(...args);assert.equal(r.status,0,r.stderr);return r.stdout};
    assert.ok(JSON.parse(ok('verify-assets')).verified>=50);
    assert.equal(JSON.parse(ok('list')).length,4);
    assert.equal(JSON.parse(ok('search','Mara')).length,1);
    const generated=join(tmp,'new.json'),round=join(tmp,'round.json'),html=join(tmp,'preview.html'),loader=join(tmp,'cast.js');
    ok('create','42','ace_cli','CLI Pilot',generated);
    assert.equal(JSON.parse(ok('validate',generated)).valid,true);
    ok('export',generated,round);assert.equal(readFileSync(generated,'utf8'),readFileSync(round,'utf8'));
    assert.notEqual(call('create','42','ace_cli','CLI Pilot',generated).status,0);
    ok('preview','foundry/pilots.json',html);
    assert.match(readFileSync(html,'utf8'),/Content-Security-Policy/);
    ok('compile','foundry/pilots.json',loader);
    assert.match(readFileSync(loader,'utf8'),/ACEFoundryCast/);
    assert.equal(JSON.parse(ok('metadata','foundry/pilots.json')).length,4);
    const bad=join(tmp,'bad.json');writeFileSync(bad,'{"__proto__":{}}');
    assert.notEqual(call('validate',bad).status,0);
  }finally{rmSync(tmp,{recursive:true,force:true})}
});
