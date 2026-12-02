import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createFoundry,canonical,sha256} from '../foundry/core.mjs';
import {selectAssets,createVisualAdapter} from '../foundry/b72-assets.mjs';
import {pinVisual,validateVisualPin} from '../foundry/b116-look.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8')),f=createFoundry(read('foundry/asset-manifest.json')),d=read('foundry/collections/b113-people.json')[0],s=selectAssets({hair:'french_twist',clothing:'lantern_robe',accessories:['star_pin'],expression:'hope'});
const pin=pinVisual(f,{family:'human',base:d,selection:s});
const run=(args,input)=>spawnSync(process.execPath,['foundry/b11-cast.mjs',...args],{input,encoding:'utf8'});
test('visual pin exact canonical form and wardrobe identity',()=>{
 assert.deepEqual(validateVisualPin(f,pin),pin);
 for(const patch of [{digest:'0'.repeat(64)},{revision:99},{kind:'core'}])assert.throws(()=>validateVisualPin(f,{...pin,...patch}));
 const bad=structuredClone(pin);bad.definition.selection.hair.digest='0'.repeat(64);assert.throws(()=>validateVisualPin(f,bad));
 const rt=new Function(readFileSync('dist/character.slim.js','utf8')+'\nreturn VGCharacter;')(),a=createVisualAdapter(f,rt);
 const p=a.prepare(d,s),q=a.prepare(d,selectAssets({hair:'french_twist',clothing:'field_jacket',accessories:['moon_pin']}));
 assert.equal(p.visualFingerprint,q.visualFingerprint);assert.notEqual(p.registryId,q.registryId);
});
test('native loader includes visual module only when needed and rejects unsupported profiles',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ace-look-'));
 try{
   const file=join(dir,'look.json');writeFileSync(file,canonical(pin.definition));
   const pinned=run(['pin',file]);assert.equal(pinned.status,0,pinned.stderr);assert.deepEqual(JSON.parse(pinned.stdout),pin);
   const rows=[{name:'hero',ref:pin,steps:[['wave'],['aceProfile',1.2]]}];
   const q=run(['compile'],JSON.stringify(rows));assert.equal(q.status,0,q.stderr);assert.equal(run(['compile'],JSON.stringify(rows)).stdout,q.stdout);
   const out=JSON.parse(q.stdout);assert.equal(out.rows[0].family,'human');assert.equal(out.digest,sha256(out.loader));assert.match(out.loader,/visualModule\.attachVisualProfile/);assert.doesNotThrow(()=>new Function(out.loader));
   for(const args of [[],[.1],[4],['1'],[1,2]]){const bad=structuredClone(rows);bad[0].steps=[['aceProfile',...args]];assert.notEqual(run(['compile'],JSON.stringify(bad)).status,0);}
   const bad=structuredClone(rows);bad[0].ref.definition.selection.expression=null;bad[0].ref.digest=sha256(canonical(bad[0].ref.definition));assert.notEqual(run(['compile'],JSON.stringify(bad)).status,0);
   const core={kind:'core',characterId:d.characterId,revision:d.revision,definition:d,digest:sha256(canonical(d))};assert.notEqual(run(['compile'],JSON.stringify([{name:'hero',ref:core,steps:[['aceProfile',1]]}])).status,0);
   assert.notEqual(run(['compile'],JSON.stringify([...rows,{name:'other',ref:core,steps:[['idle',1]]}])).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
