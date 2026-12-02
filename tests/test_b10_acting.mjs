import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {canonical} from '../foundry/core.mjs';
import {actingCatalog,getActingComposite,validateActingCatalog,installActingCombos,bindActingParameters,expandActingSample,actingDemoRows,createActingActor,createActingController} from '../foundry/b10-acting.mjs';
import {cameraCatalog,getCameraPreset,worldCameraPose,createWorldCamera,createFlatCamera} from '../foundry/b10-camera.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),load=p=>JSON.parse(read(p));
const acting=actingCatalog(),cameras=cameraCatalog(),api=kind=>new Function(read('dist/character.'+kind+'.js')+'\nreturn VGCharacter;')();
test('100 semantic composites and 30 camera contracts with pinned source and unique structure',()=>{
 const a=load('foundry/collections/b10-acting.json'),c=load('foundry/collections/b10-cameras.json');
 for(const [data,path] of [[a,'foundry/b10-acting.mjs'],[c,'foundry/b10-camera.mjs']])assert.equal(data.sourceDigest,createHash('sha256').update(read(path)).digest('hex'));
 assert.deepEqual(a.composites,acting);assert.deepEqual(c.presets,cameras);assert.equal(acting.length,100);assert.equal(cameras.length,30);
 assert.equal(new Set(acting.map(x=>x.id)).size,100);assert.equal(new Set(cameras.map(x=>canonical({engine:x.engine,frames:x.frames,mode:x.mode||null,transition:x.transition}))).size,30);
 assert.equal(acting.filter(x=>x.requirements.partner).length,8);
 assert.ok(acting.every(x=>x.parameters&&x.pre&&x.post&&x.duration&&x.channels&&x.conflictPolicy&&x.failure&&x.sampleScene));
 const rows=actingDemoRows(),catalog=load('tools/action-catalog.json');
 assert.deepEqual(catalog.people.filter(x=>x.label.startsWith('B10 ')),rows.people);
 assert.deepEqual(catalog.pets.filter(x=>x.label.startsWith('B10 ')),rows.pets);
 assert.equal(rows.people.length+rows.pets.length,92);
});
for(const kind of ['iife','slim'])test('real '+kind+' native registry extension, exact original entries and fail-closed collisions',()=>{
 const runtime=api(kind),prior=structuredClone(runtime.COMBOS),before=runtime.list();
 assert.equal(validateActingCatalog(runtime),true);
 assert.deepEqual(installActingCombos(runtime),{installed:100,added:100});
 assert.deepEqual(installActingCombos(runtime),{installed:100,added:0});
 for(const [id,v] of Object.entries(prior))assert.deepEqual(runtime.COMBOS[id],v);
 assert.deepEqual(runtime.list().people,before.people);assert.deepEqual(runtime.list().pets,before.pets);
 assert.deepEqual(runtime.list().personActions,before.personActions);assert.deepEqual(runtime.list().petActions,before.petActions);
 for(const e of acting){
   const params=bindActingParameters(e.id,{});if(e.requirements.partner)params.push({sentinel:'partner'});
   const expanded=runtime.expandCombo(e.id,params);
   assert.equal(expanded.length,e.steps.length);
   for(const [i,s] of expanded.entries()){
     const want=expandActingSample(e.id)[i],step=want?.step||want;
     const actual=Array.isArray(s)?s:[s],expected=Array.isArray(step)?step:[step];
     assert.equal(actual[0],expected[0]);
   }
   assert.ok(Object.isFrozen(runtime.COMBOS[e.id]));assert.ok(Object.isFrozen(runtime.COMBOS[e.id].steps));
 }
 const poisoned=api(kind);poisoned.COMBOS[acting.at(-1).id]={params:[],about:'collision',steps:['wave'],vi:[]};
 const count=Object.keys(poisoned.COMBOS).length;assert.throws(()=>installActingCombos(poisoned),/collision/);assert.equal(Object.keys(poisoned.COMBOS).length,count);
});
test('parameter bounds, no unsafe markup, unknown actions, immutable data and dependency errors',()=>{
 const id='ace_b10_attentive_answer';
 assert.deepEqual(bindActingParameters(id,{text:'Hello there.',seconds:3}),['Hello there.',3]);
 for(const p of [{text:''},{text:'<svg>'},{text:'x'.repeat(201)},{text:null},{seconds:Infinity},{seconds:0},{seconds:7},{seconds:'2'},{other:1},null,[]])assert.throws(()=>bindActingParameters(id,p));
 for(const id of ['__proto__','constructor','../path','wave','<svg>'])assert.throws(()=>getActingComposite(id));
 const e=getActingComposite(id);e.steps.length=0;assert.ok(getActingComposite(id).steps.length>2);
 assert.throws(()=>validateActingCatalog({}),/runtime/);
 assert.throws(()=>createActingController(api('slim'),id,null,{}, {clearance:350}),/family/);
 assert.throws(()=>createActingActor(api('slim'),null,'ace_b10_attentive_answer','partner'),/role/);
});
test('independent camera bound and reversibility oracle, tracking and invalid options',()=>{
 let n=0;
 for(const e of cameras.filter(x=>x.engine==='native_set')){
   const frames=[];
   for(let i=0;i<=100;i++){
     const p=worldCameraPose(e.id,i/100,e.mode==='track'?-50+i:0);
     assert.ok(p.x>=-55&&p.x<=55&&p.yaw>=-10&&p.yaw<=10&&p.pitch>=3&&p.pitch<=10&&p.zoom>=.68&&p.zoom<=1.08);frames.push(p);n++;
   }
   for(let i=100;i>=0;i--)assert.deepEqual(worldCameraPose(e.id,i/100,e.mode==='track'?-50+i:0),frames[i]);
   assert.notDeepEqual(frames[0],frames.at(-1));
 }
 assert.equal(n,1010);
 for(const v of [-1,1.1,NaN,Infinity])assert.throws(()=>worldCameraPose('dolly_in',v));
 assert.throws(()=>worldCameraPose('follow_mark',.5,56));assert.throws(()=>worldCameraPose('speaker_close',.5));
 assert.throws(()=>getCameraPreset('over_shoulder_true'));assert.throws(()=>createWorldCamera({},'dolly_in'));
 assert.throws(()=>createWorldCamera({look(){},project(){}},'dolly_in',{duration:Infinity}));
 assert.throws(()=>createFlatCamera({},null,null,{},'speaker_close'));
});
test('offline CLI integrity, determinism and non-destructive output',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ace-b10-')),a=join(dir,'a.html'),b=join(dir,'b.html');
 try{
   const call=(...args)=>spawnSync(process.execPath,['foundry/b10-cli.mjs',...args],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
   const ok=(...args)=>{const r=call(...args);assert.equal(r.status,0,r.stderr);return r.stdout};
   const c=JSON.parse(ok('list'));assert.equal(c.acting.composites.length,100);assert.equal(c.cameras.presets.length,30);
   ok('preview',a);ok('preview',b);assert.equal(readFileSync(a,'utf8'),readFileSync(b,'utf8'));assert.match(readFileSync(a,'utf8'),/connect-src 'none'/);
   assert.notEqual(call('preview',a).status,0);assert.notEqual(call('preview').status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
