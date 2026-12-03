import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {canonical} from '../foundry/core.mjs';
import {environmentCatalog,getEnvironment,getEnvironmentProp,validateEnvironment,validateEnvironmentProp,selectEnvironment,validateEnvironmentSelection,environmentCamera} from '../foundry/b9-catalog.mjs';
import {renderEnvironmentProp} from '../foundry/b9-render.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),catalog=environmentCatalog();
test('fifty unique compositions and twelve non-palette prop constructions with pinned source',()=>{
 const {sourceDigest,...stored}=JSON.parse(read('foundry/collections/b9-environments.json'));
 assert.equal(sourceDigest,createHash('sha256').update(read('foundry/b9-catalog.mjs')).digest('hex'));
 assert.deepEqual(stored,catalog);assert.equal(catalog.environments.length,50);assert.equal(catalog.props.length,12);
 const layouts=new Set(),props=new Set(),used=new Set();
 for(const entry of catalog.environments){
   const s=getEnvironment(entry.id);
   assert.deepEqual(validateEnvironment(s),s);assert.equal(entry.assetDigest,createHash('sha256').update(canonical(s)).digest('hex'));
   layouts.add(canonical({panels:s.panels.map(({color,...p})=>p),objects:s.objects.map(({id,...o})=>o),indoors:s.indoors,pattern:s.pattern}));
   for(const o of s.objects)used.add(o.prop);
   for(const a of s.aspects)for(const l of s.lighting)assert.deepEqual(validateEnvironmentSelection(selectEnvironment({id:s.id,aspect:a,lighting:l})),selectEnvironment({id:s.id,aspect:a,lighting:l}));
   assert.equal(s.marks.find(m=>m.id==='seat').z,s.marks.find(m=>m.id==='center').z);
 }
 assert.equal(layouts.size,50);
 for(const entry of catalog.props){
   const p=getEnvironmentProp(entry.id);assert.deepEqual(validateEnvironmentProp(p),p);
   assert.equal(entry.assetDigest,createHash('sha256').update(canonical(p)).digest('hex'));
   assert.equal(p.countCategory,'environment_prop');
   const svg=renderEnvironmentProp(p.id);assert.match(svg,/<svg .*viewBox=/);assert.doesNotMatch(svg,/undefined|NaN|Infinity|<script|onload=|https?:\/\/(?!www\.w3\.org)/);
   props.add(svg.replace(/#[0-9a-f]{6}/ig,'#color'));
 }
 assert.equal(props.size,12);assert.equal(used.size,12);
});
test('immutable logical definitions, strict selection, origin/path and unsafe markup refusal',()=>{
 const s=getEnvironment('home'),p=getEnvironmentProp('reading_bench'),sel=selectEnvironment({id:'home'});
 for(const id of ['../home','https://example.com','__proto__','constructor','<svg>','']){assert.throws(()=>getEnvironment(id));assert.throws(()=>renderEnvironmentProp(id));}
 for(const mutate of [s=>s.objects[0].x=Infinity,s=>s.objects[0].x=0,s=>s.objects[0].prop='missing',s=>s.panels[0].color='url(evil)',s=>s.marks[0].z=-1e9,s=>s.extra='script',s=>s.objects.push(s.objects[0])]){const v=structuredClone(s);mutate(v);assert.throws(()=>validateEnvironment(v));}
 for(const mutate of [p=>p.palette[0]='"><script>',p=>p.anchor[1]=10000,p=>p.h=NaN,p=>p.width=0]){const v=structuredClone(p);mutate(v);assert.throws(()=>validateEnvironmentProp(v));}
 for(const patch of [{assetDigest:'0'.repeat(64)},{aspect:'1:1'},{lighting:'laser'},{schemaVersion:2},{url:'http://evil'},{id:'missing'}])assert.throws(()=>validateEnvironmentSelection({...sel,...patch}));
 for(const patch of [{yaw:11},{pitch:90},{zoom:0},{x:Infinity},{z:-9999},{foo:1},null])assert.throws(()=>environmentCamera(s,patch));
 assert.equal(environmentCamera(s,{yaw:10,zoom:1.08}).yaw,10);
 const dirty=getEnvironment('home');dirty.panels[0].color='#ffffff';assert.notEqual(dirty.panels[0].color,getEnvironment('home').panels[0].color);
});
test('native renderer dependency failure and local CLI deterministic output',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'ace-b9-')),file=join(tmp,'preview.html'),second=join(tmp,'preview2.html');
 try{
   const call=(...args)=>spawnSync(process.execPath,['foundry/b9-cli.mjs',...args],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
   const ok=(...args)=>{const r=call(...args);assert.equal(r.status,0,r.stderr);return r.stdout};
   assert.equal(JSON.parse(ok('list')).environments.length,50);
   ok('preview','home',file,'16:9','day');ok('preview','home',second,'16:9','day');
   const html=readFileSync(file,'utf8');assert.equal(html,readFileSync(second,'utf8'));assert.match(html,/Content-Security-Policy/);
   assert.match(html,/connect-src 'none'/);assert.notEqual(call('preview','home',file).status,0);
   assert.notEqual(call('preview','../home',join(tmp,'bad.html')).status,0);
   assert.notEqual(call('preview','home',join(tmp,'bad.html'),'invalid','day').status,0);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
