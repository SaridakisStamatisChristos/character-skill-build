import * as runtime from '../runtime/index.js';
import {createFoundry,createRuntimeAdapter} from '../foundry/core.mjs';
import {createOriginalLibrary} from '../foundry/b113-library.mjs';
import {createSpeciesAdapter,speciesCatalog} from '../foundry/b8-species.mjs';
import {createMechanicalActor,mechanicalPresets} from '../foundry/b82-mechanics.mjs';
const $=id=>document.getElementById(id);
const read=async p=>{const r=await fetch('../foundry/'+p);if(!r.ok)throw Error('Missing local asset: '+p);return r.json();};
const label=s=>s.replaceAll('_',' ');
const option=(select,value,name)=>{const o=document.createElement('option');o.value=value;o.textContent=name;select.append(o);};
const pageSize=20;
let lib,foundry,core,animal,species,mechanics,rows=[],page=0,current=null,timeline=null,frame=0,mechanicalSeek=null;
function definition(row){return row.family==='species'?species.find(d=>d.id===row.characterId):row.family==='mechanical'?mechanics.find(d=>d.id===row.characterId):lib.definition(row.characterId);}
function create(host,row,d=definition(row)){
  if(row.family==='mechanical')return createMechanicalActor(host,d);
  const a=row.family==='species'?animal.create(host,d):core.create(host,d);
  a.rig.render();return a;
}
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;timeline?.kill();timeline=null;mechanicalSeek=null;}
function error(el,e){el.textContent=String(e.message||e);el.classList.add('failure');}
function card(row){
  const b=document.createElement('button');b.type='button';b.className='card';b.dataset.characterId=row.characterId;
  const host=document.createElement('div');host.className='portrait';b.append(host);
  create(host,row);if(!host.querySelector('svg'))throw Error('No native SVG for '+row.characterId);
  for(const [cls,value] of [['name',row.displayName],['meta',label(row.category)+' · '+row.family]]){const span=document.createElement('span');span.className=cls;span.textContent=value;b.append(span);}
  b.addEventListener('click',()=>open(row));return b;
}
function filtered(){const q=$('search').value.toLowerCase();return rows.filter(r=>(!$('category').value||r.category===$('category').value)&&(!$('family').value||r.family===$('family').value)&&[r.displayName,r.characterId,r.family,label(r.category)].some(v=>v.toLowerCase().includes(q)));}
function render(){
  const data=filtered(),pages=Math.max(1,Math.ceil(data.length/pageSize));page=Math.min(page,pages-1);
  $('cards').replaceChildren();for(const row of data.slice(page*pageSize,(page+1)*pageSize))$('cards').append(card(row));
  $('status').classList.remove('failure');$('status').textContent=data.length+' of '+rows.length+' characters · native rig previews';
  $('page').textContent='Page '+(page+1)+' of '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
}
function actions(row,d){
  if(row.family==='mechanical')return ['idle','walk','signal'];
  const available=row.family==='species'?speciesCatalog().find(s=>s.speciesId===d.speciesId).capabilities:d.capabilities.actions;
  return ['idle','walk','wave','nod','express','sitDown','standUp'].filter(x=>available.includes(x));
}
function open(row){
  try{stop();current=row;const d=definition(row);$('detail-name').textContent=row.displayName;$('detail-id').textContent=row.characterId+' · '+label(row.category)+' · revision '+row.revision;
  $('wardrobe').replaceChildren();option($('wardrobe'),'default',d.wardrobe?.outfitId||'Original appearance');
  if(row.family==='human'){try{const alt=lib.alternate(row.characterId);option($('wardrobe'),'alternate',alt.wardrobe.outfitId);}catch(e){if(e.message!=='no expansion wardrobe')throw e;}}
  $('action').replaceChildren();for(const a of actions(row,d))option($('action'),a,label(a));
  if(!$('detail').open)$('detail').showModal();refresh();
  }catch(e){error($('status'),e);}
}
function refresh(){
  stop();const row=current;if(!row)return;
  try{const d=$('wardrobe').value==='alternate'?lib.alternate(row.characterId):definition(row),a=$('action').value;
  $('stage').replaceChildren();const actor=create($('stage'),row,d);
  if(row.family==='mechanical'){const args=a==='idle'?[2]:a==='walk'?[70]:[];mechanicalSeek=f=>actor.seek(a,args,f);}
  else{const tuple=a==='idle'?['idle',2]:a==='walk'?['walk',4,0]:a==='express'?['express',row.family==='species'?'curious':'happy',1.2]:[a];
    if(row.family==='species')timeline=actor.sequence([tuple]);else{runtime.seed(d.seed);timeline=runtime.sequence(actor.rig,[tuple],{breathe:false});}
    timeline.pause(0);const original=timeline;mechanicalSeek=f=>{original.progress(f);actor.rig.render();};}
  $('position').value='0';mechanicalSeek(0);$('detail-status').classList.remove('failure');$('detail-status').textContent='Native '+a+' preview ready';
  }catch(e){stop();error($('detail-status'),e);}
}
function seek(f){if(mechanicalSeek)mechanicalSeek(f);}
function play(){if(!mechanicalSeek)return;if(frame)cancelAnimationFrame(frame);const start=performance.now(),duration=timeline?Math.max(300,timeline.duration()*1000):2000;function tick(now){const f=Math.min(1,(now-start)/duration);$('position').value=String(Math.round(f*1000));seek(f);frame=f<1?requestAnimationFrame(tick):0;}frame=requestAnimationFrame(tick);}
function pause(){if(frame)cancelAnimationFrame(frame);frame=0;}
for(const id of ['search','category','family'])$(id).addEventListener('input',()=>{page=0;render();});
$('reset').onclick=()=>{for(const id of ['search','category','family'])$(id).value='';page=0;render();};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
$('close').onclick=()=>$('detail').close();$('detail').addEventListener('close',()=>{stop();$('stage').replaceChildren();current=null;});
$('wardrobe').onchange=refresh;$('action').onchange=refresh;$('position').oninput=()=>{pause();seek(Number($('position').value)/1000);};$('play').onclick=play;$('pause').onclick=pause;window.addEventListener('pagehide',stop);
async function verify(){
  const seen=new Set();for(let i=0;i<5;i++){page=i;render();for(const c of $('cards').children){if(!c.querySelector('svg')||seen.has(c.dataset.characterId))throw Error('Missing or duplicate native card');seen.add(c.dataset.characterId);}}
  if(seen.size!==100)throw Error('Expected 100 distinct native cards');
  $('category').value='historical';page=0;render();if(filtered().length!==15||$('cards').children.length!==15)throw Error('Category filter mismatch');
  $('reset').click();for(const family of ['human','pet','species','mechanical']){const row=rows.find(r=>r.family===family);if(!row)throw Error('Missing family '+family);open(row);if(!$('detail').open||!mechanicalSeek)throw Error('Preview failed for '+family);$('action').value=family==='mechanical'?'signal':'walk';refresh();if(!mechanicalSeek)throw Error('Motion failed for '+family);const svg=$('stage').querySelector('svg');const before=svg.outerHTML;seek(.5);if(svg.outerHTML===before)throw Error('No native motion for '+family);$('detail').close();}
  $('reset').click();document.title='DONE';
}
try{
  const [manifest,original,addition,metadata,animals,robots]=await Promise.all(['asset-manifest.json','collections/b7-people.json','collections/b113-people.json','collections/b113-people-metadata.json','collections/b8-pilots.json','collections/b82-mechanics.json'].map(read));
  foundry=createFoundry(manifest);species=animals;mechanics=mechanicalPresets();lib=createOriginalLibrary(foundry,original,addition,metadata,animals,robots.presets);core=createRuntimeAdapter(foundry,runtime);animal=createSpeciesAdapter(runtime);rows=lib.list();
  for(const v of Object.keys(lib.categories()))option($('category'),v,label(v));
  for(const v of new Set(rows.map(r=>r.family)))option($('family'),v,label(v));render();
  if(new URLSearchParams(location.search).get('verify')==='1')await verify();
}catch(e){error($('status'),e);console.error(e);document.title='ERROR';}
