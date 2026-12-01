import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {canonical} from '../foundry/core.mjs';
import {createSpeciesAdapter,speciesCatalog,speciesPresets,auditSpeciesRuntime,validateSpeciesPreset,validateSpeciesAction} from '../foundry/b8-species.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),load=p=>JSON.parse(read(p));
const defs=load('foundry/collections/b8-pilots.json'),stored=load('foundry/collections/b8-species-catalog.json');
const api=kind=>new Function(read('dist/character.'+kind+'.js')+'\nreturn VGCharacter;')();
test('pinned source catalog, three distinct new morphologies and audited parent registry',()=>{
  assert.equal(stored.sourceDigest,createHash('sha256').update(read('foundry/b8-species.mjs')).digest('hex'));
  assert.deepEqual(stored.species,speciesCatalog());
  assert.deepEqual(defs,speciesPresets());
  assert.equal(new Set(defs.map(d=>d.id)).size,3);
  assert.equal(new Set(defs.map(d=>d.profileDigest)).size,3);
  assert.equal(stored.baseline.species.length,12);
  assert.deepEqual(new Set(stored.species.map(x=>x.motionFamily)),new Set(['diagonal_trot','synchronous_hop']));
  assert.ok(stored.species.every(s=>!s.naturalSpeech&&s.jointTopology.legs.length===4));
});
for(const kind of ['iife','slim'])test('actual '+kind+' native rig morphology, required head anchors and unchanged registries',()=>{
  const runtime=api(kind),before=runtime.list(),a=createSpeciesAdapter(runtime),shapes=new Set(),geometries=new Set();
  assert.deepEqual(a.audit(),stored.baseline);
  for(const d of defs){
    const p=a.prepare(d),b=p.blueprint,parent=runtime.RigThu.LOAI[p.metadata.base];
    assert.notEqual(b,parent);
    assert.equal(b.loai,parent.loai);
    assert.equal(b.gait==='hop',parent.gait==='hop');
    assert.notDeepEqual(b.chanT,parent.chanT);
    assert.notDeepEqual(b.chanS,parent.chanS);
    assert.notDeepEqual(b.duoi,parent.duoi);
    assert.ok(p.metadata.capabilities.every(x=>before.petActions[b.loai].includes(x)));
    const shape=b.veDau('probe',b.mau,b);
    for(const suffix of ['taiL','taiR','matL','matR','nguoiL','nguoiR','ham','moi','luoi','jaw'])assert.equal(shape.split('id="probe-'+suffix+'"').length,2,suffix);
    assert.doesNotMatch(shape,/undefined|NaN|Infinity|<script|https?:|onload=/);
    const normalized=x=>x.replace(/#[0-9a-f]{6}/ig,'#color');
    assert.notEqual(normalized(shape),normalized(parent.veDau('probe',b.mau,parent)));
    shapes.add(normalized(shape));geometries.add(canonical({front:b.chanT,hind:b.chanS,tail:b.duoi,head:b.dau}));
    assert.equal(a.prepare(d).visualFingerprint,p.visualFingerprint);
    const changed={...d,palette:{...d.palette,fur:'#abcdef'}};
    assert.throws(()=>a.prepare(changed),/immutable/);
  }
  assert.equal(shapes.size,3);assert.equal(geometries.size,3);
  assert.deepEqual(runtime.list(),before);
  assert.deepEqual(auditSpeciesRuntime(runtime),stored.baseline);
});
test('declarative species and action validation rejects unsafe or incompatible requests',()=>{
  const fox=defs[0],cat=defs[1],hare=defs[2];
  for(const patch of [{id:'../escape'},{speciesId:'__proto__'},{schemaVersion:2},{profileDigest:'0'.repeat(64)},{seed:Infinity},{scale:.01},{displayName:'<svg>'},{extra:'script'},{palette:{...fox.palette,fur:'url(evil)'}},{provenance:{...fox.provenance,license:'unknown'}}])assert.throws(()=>validateSpeciesPreset({...fox,...patch}));
  assert.deepEqual(validateSpeciesAction(fox,'walk',[4,80]),['walk',4,80]);
  assert.deepEqual(validateSpeciesAction(hare,'hop',[2]),['hop',2]);
  assert.deepEqual(validateSpeciesAction(cat,'batToy',[2]),['batToy',2]);
  for(const [d,name,args] of [[fox,'hop',[2]],[hare,'givePaw',[]],[cat,'howl',[]],[fox,'speak',['hello']],[fox,'walk',[2,Infinity]],[fox,'walk',[2,121]],[fox,'walk',[0,0]],[fox,'face',['back']],[hare,'eatCarrot',[0]],[fox,'express',['unknown',2]],[fox,'idle',[9]],[fox,'__proto__',[]]])assert.throws(()=>validateSpeciesAction(d,name,args));
  assert.throws(()=>createSpeciesAdapter({...api('slim'),VERSION:'999'}),/pinned/);
});
test('natural offline CLI validates exact pinned data and rejects overwrite',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'ace-b8-')),path='foundry/collections/b8-pilots.json',html=join(tmp,'species.html');
  try{
    const call=(...args)=>spawnSync(process.execPath,['foundry/b8-cli.mjs',...args],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
    const ok=(...args)=>{const r=call(...args);assert.equal(r.status,0,r.stderr);return r.stdout};
    assert.equal(JSON.parse(ok('list')).species.length,3);assert.equal(JSON.parse(ok('validate',path)).actors.length,3);
    ok('preview',path,html);assert.match(readFileSync(html,'utf8'),/Content-Security-Policy/);
    assert.notEqual(call('preview',path,html).status,0);
    const duplicate=join(tmp,'dup.json');writeFileSync(duplicate,JSON.stringify([defs[0],defs[0]]));assert.notEqual(call('validate',duplicate).status,0);
  }finally{rmSync(tmp,{recursive:true,force:true});}
});
