// Run from the repository root: node --test tests/test_campaign_b_runtime.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const baseline = '80683e7795444b2a6bd136ed55b75032603ce37c';
const old = p => execFileSync('git', ['show', baseline + ':' + p], {cwd:root, encoding:'utf8', maxBuffer:8*1024*1024});
const moduleURL = s => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(s);
const a = await import(moduleURL(old('runtime/characters.js')));
const b = await import(moduleURL(read('runtime/characters.js')));
const schema = await import(moduleURL(read('runtime/schema.js')));
const api = s => new Function(s+'\nreturn VGCharacter;')();
const oldApi = api(old('dist/character.iife.js'));
const newApi = api(read('dist/character.iife.js'));
const slimApi = api(read('dist/character.slim.js'));
const base = oldApi.RigSVG.NHAN_VAT.vet;
const palette = Object.fromEntries(Object.values(schema.COLOR_KEYS).map(k=>[k,'#345678']));
const colors = [{...base.mau,...palette},{...base.mau},
  Object.fromEntries(Object.keys({...base.mau,...palette}).map((k,i)=>[k,'#'+((i*149531+11111)%16777216).toString(16).padStart(6,'0')]))];

function argsFor(key,c,side,y){
  if(key==='ao') return [];
  if(key==='mui') return [c];
  if(key==='giay') return ['probe',side,c,y];
  if(key==='mat') return ['probe',side,c];
  return ['probe',c];
}
function compareDef(x,y,label){
  assert.deepEqual(Object.keys(x),Object.keys(y),label);
  for(const k of Object.keys(x)){
    const v=x[k],w=y[k];
    if(typeof v==='function'){
      assert.equal(typeof w,'function',label+'.'+k);
      assert.deepEqual([v.name,v.length],[w.name,w.length],label+'.'+k);
      for(const c of colors) for(const side of ['L','R']) for(const shin of [0,30,125]){
        const args=argsFor(k,c,side,shin);
        assert.equal(v(...args),w(...args),label+'.'+k);
      }
    } else assert.deepEqual(v,w,label+'.'+k);
  }
}
test('legacy exports, outfit and built-in drawing geometry are unchanged',()=>{
  assert.deepEqual(Object.keys(a),Object.keys(b));
  assert.deepEqual(Object.keys(a.KIT),Object.keys(b.KIT));
  for(const k of Object.keys(a.KIT.boDo)) compareDef(a.KIT.boDo[k],b.KIT.boDo[k],k);
  const x=a.dungDau(base),y=b.dungDau(base);
  for(const k of Object.keys(x)) compareDef(x[k],y[k],k);
  const helpers={suonTu:[[[10,2],[20,5]]],vaiCo:[colors[0]],theTen:[1,2,'#123456','#111111'],dauChan:[1,2,0.5,30],ongNgheVatCo:['#123456','#111111']};
  for(const [k,args] of Object.entries(helpers)) assert.equal(a.KIT[k](...args),b.KIT[k](...args),k);
  for(const color of ['#123456',null]) for(const side of ['L','R'])
    assert.equal(a.KIT.giayKin(color)('probe',side,colors[0],12),b.KIT.giayKin(color)('probe',side,colors[0],12));
  const original=a.KIT.giayKin('#123456')('probe','L',colors[0],12);
  const mutated=b.KIT.giayKin('#123456')('probe','L',colors[0],12).replace('stroke-width="2.2"','stroke-width="2.3"');
  assert.notEqual(original,mutated,'negative mutation must be observable');
});
test('both generated bundles preserve exports, registries and validation',()=>{
  for(const current of [newApi,slimApi]){
    assert.deepEqual(Object.keys(current),Object.keys(oldApi));
    assert.deepEqual(current.list(),oldApi.list());
    for(const cfg of [{},{colors:{skin:'#123456'}},{restPose:{mouthOpen:0.3}},{colors:{skin:'bad'}},{unknown:{}}])
      assert.deepEqual(current.validateConfig(cfg),oldApi.validateConfig(cfg));
  }
});
test('contextual schema map retains every original entry without collapsing domains',()=>{
  const map=JSON.parse(read('docs/campaign-b/contracts/B03-symbol-map.json'));
  const domains={DEFINITION_KEYS:'definition',FACE_SHAPE_KEYS:'faceShape',BROW_KEYS:'brows',COLOR_KEYS:'colors',PERSON_STATE_KEYS:'personState',PET_STATE_KEYS:'petState',HAND_SHAPES:'handValues'};
  for(const [name,domain] of Object.entries(domains)){
    const entries=map.symbols.filter(x=>x.domain===domain).map(x=>[x.canonical,x.legacy]);
    assert.deepEqual(Object.fromEntries(entries),schema[name]);
  }
});
