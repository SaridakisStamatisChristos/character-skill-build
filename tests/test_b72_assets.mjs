import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createFoundry,canonical} from '../foundry/core.mjs';
import {catalog,selectAssets,validateSelection,createVisualAdapter,expressionTrack} from '../foundry/b72-assets.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),load=p=>JSON.parse(read(p));
const foundry=createFoundry(load('foundry/asset-manifest.json')),defs=load('foundry/collections/b7-people.json'),pilots=load('foundry/collections/b72-pilots.json');
const get=id=>defs.find(x=>x.characterId===id);
const runtime=kind=>new Function(read('dist/character.'+kind+'.js')+'\nreturn VGCharacter;')();
// RigSVG._suyMau supplies the internal keys AND their public aliases.
// kit.partsOf returns inherited drawing functions that use those internal keys.
const publicColors={hair:'#332622',hairHighlight:'#967050',skin:'#e3b697',skinShadow:'#b38265',top:'#406080',topShadow:'#273c50',accent:'#c19e58',lineStroke:'#303139',trousers:'#404651',shoes:'#303139',innerShirt:'#eee9db',buttons:'#c19e58',tie:'#9a5050',drawstrings:'#d5c9b8',iris:'#4f5047',lips:'#b96e66',cheeks:'#d09a8e',hat:'#406080',hatHighlight:'#7090a0',stethoscope:'#405060',skirt:'#404651'};
const aliases={hair:'toc',hairHighlight:'tocSang',skin:'da',skinShadow:'daToi',top:'ao',topShadow:'aoToi',accent:'phuKien',lineStroke:'vienNet',trousers:'quan',shoes:'giay',innerShirt:'aoTrong',buttons:'cuc',tie:'caVat',drawstrings:'day',iris:'mat',lips:'mieng',cheeks:'ma',hat:'mu',hatHighlight:'muSang',stethoscope:'ongNghe'};
const colors={...publicColors,...Object.fromEntries(Object.entries(aliases).map(([k,v])=>[v,publicColors[k]]))};
const entries=catalog(),by=k=>entries.filter(x=>x.kind===k).map(x=>x.id);
test('catalog source digest, 284 distinct asset contracts and immutable selections',()=>{
  const stored=load('foundry/collections/b72-catalog.json');
  assert.equal(stored.sourceDigest,createHash('sha256').update(read('foundry/b72-assets.mjs')).digest('hex'));
  assert.deepEqual(stored.assets,entries);
  assert.deepEqual(Object.fromEntries(['hair','clothing','accessory','face','expression'].map(k=>[k,by(k).length])),{hair:50,clothing:100,accessory:100,face:4,expression:30});
  assert.equal(new Set(entries.map(e=>e.digest)).size,284);
  assert.equal(new Set(entries.map(e=>e.id)).size,284);
  for(const p of pilots)assert.deepEqual(validateSelection(p.selection),p.selection);
  for(const kind of ['hair','clothing','face','expression'])assert.equal(new Set(pilots.map(p=>p.selection[kind].id)).size,kind==='expression'?6:kind==='face'?4:8);
  assert.equal(new Set(pilots.flatMap(p=>p.selection.accessories.map(a=>a.id))).size,8);
});
test('adversarial selection and compatibility controls',()=>{
  assert.throws(()=>selectAssets({hair:'__proto__'}),/unknown/);
  assert.throws(()=>selectAssets({hair:'<svg onload=x>'}),/unknown/);
  assert.throws(()=>selectAssets({accessories:['navigator_frames','half_rim_frames']}),/slot conflict/);
  assert.throws(()=>selectAssets({accessories:['pearl_studs','pearl_studs']}),/slot conflict/);
  assert.throws(()=>validateSelection({...pilots[0].selection,script:'x'}),/invalid/);
  assert.throws(()=>validateSelection({...pilots[0].selection,schemaVersion:9}),/invalid/);
  assert.throws(()=>validateSelection({...pilots[0].selection,hair:{...pilots[0].selection.hair,digest:'0'.repeat(64)}}),/digest/);
  assert.throws(()=>validateSelection({...pilots[0].selection,accessories:[null]}),/null/);
  const api=runtime('slim'),a=createVisualAdapter(foundry,api);
  const glasses=defs.find(d=>d.morphology.faceDetail==='roundGlasses');
  assert.throws(()=>a.prepare(glasses,selectAssets({accessories:['navigator_frames']})),/conflict/);
  const elder=defs.find(d=>d.morphology.faceDetail==='wrinkles');
  assert.throws(()=>a.prepare(elder,selectAssets({face:'freckles'})),/conflict/);
});
for(const kind of ['iife','slim'])test('actual '+kind+' drawing and registration across two bodies per asset',()=>{
  const api=runtime(kind),legacy=api.list(),a=createVisualAdapter(foundry,api),models=defs.filter(d=>d.morphology.faceDetail==='none'),d=models[0],d2=models.find(x=>x.morphology.bodyPreset!==d.morphology.bodyPreset);
  for(const actor of [d,d2]){
    for(const k of ['hair','clothing','accessory','face']){
      const geometry=new Set();
      for(const id of by(k)){
        const selection=selectAssets(k==='accessory'?{accessories:[id]}:{[k]:id});
        const p=a.prepare(actor,selection),g=api.kit.partsOf(p.registryId);
        assert.equal(a.prepare(actor,selection).registryId,p.registryId);
        let svg='';
        if(k==='hair'){svg=g.hair('test',colors,g);assert.match(svg,/id="test-tocTruoc"/);}
        if(k==='clothing'){svg=g.top()+g.collar('test',colors,g)+g.accessories('test',colors,g);assert.match(svg,/^M /);}
        if(k==='face'||k==='accessory')svg=g.faceExtras('test',colors,g)+g.accessories('test',colors,g);
        assert.ok(svg.length>0);
        assert.doesNotMatch(svg,/undefined|NaN|Infinity|<script|https?:|onload=/);
        geometry.add(svg.replace(/#[0-9a-f]{6}/ig,'#color'));
      }
      assert.equal(geometry.size,by(k).length,k+' distinct geometry');
    }
    const p=a.prepare(actor,selectAssets({hair:'swept_quiff',face:'freckles',clothing:'field_jacket'}));
    const q=a.prepare(actor,selectAssets({hair:'swept_quiff',face:'freckles',clothing:'sailor_blouse',accessories:['compass_pin'],expression:'delighted'}));
    assert.equal(p.visualFingerprint,q.visualFingerprint);
    assert.notEqual(p.registryId,q.registryId);
    assert.notEqual(a.prepare(actor,selectAssets({hair:'ribbon_bob',face:'freckles'})).visualFingerprint,p.visualFingerprint);
    assert.notEqual(a.prepare(actor,selectAssets({hair:'swept_quiff',face:'dimples'})).visualFingerprint,p.visualFingerprint);
  }
  assert.deepEqual(Object.fromEntries(Object.keys(legacy.people).map(k=>[k,api.list().people[k]])),legacy.people);
  assert.deepEqual(api.list().pets,legacy.pets);
});
test('expression profiles are absolute reversible bounded tracks',()=>{
  const initial={smile:.1,mouthOpen:0,eyesClosed:0,browL:0,browR:0,headTilt:0,lookX:0};
  const actor={rig:{state:{...initial},reset(){Object.assign(this.state,initial)},render(){}}},states=new Set();
  for(const id of by('expression')){
    const track=expressionTrack(actor,id),zero=track.seek(0),mid=track.seek(.5);
    track.seek(1);assert.deepEqual(track.seek(.5),mid);assert.deepEqual(track.seek(0),zero);
    assert.deepEqual(track.seek(1),zero);
    assert.throws(()=>track.seek(NaN),/invalid/);assert.throws(()=>track.seek(-1),/invalid/);
    states.add(canonical(mid));
  }
  assert.equal(states.size,30);
});
test('real CLI natural invocation, compile and fail-closed output',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ace-b72-')),path='foundry/collections/b72-pilots.json',html=join(dir,'preview.html'),js=join(dir,'cast.js');
  try{
    const call=(...args)=>spawnSync(process.execPath,['foundry/b72-cli.mjs',...args],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
    const ok=(...args)=>{const r=call(...args);assert.equal(r.status,0,r.stderr);return r.stdout};
    assert.equal(JSON.parse(ok('list')).assets.length,284);assert.equal(JSON.parse(ok('validate',path)).actors.length,8);
    ok('preview',path,html);assert.match(readFileSync(html,'utf8'),/Content-Security-Policy/);
    ok('compile',path,js);assert.match(readFileSync(js,'utf8'),/ACEVisualCast/);assert.doesNotThrow(()=>new Function(readFileSync(js,'utf8')));
    assert.notEqual(call('preview',path,html).status,0);
    const bad=join(dir,'bad.json');writeFileSync(bad,'[{"characterId":"missing","selection":{}}]');
    assert.notEqual(call('validate',bad).status,0);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
