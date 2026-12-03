import {createFoundry,canonical} from '../foundry/core.mjs';
import {speciesCatalog,validateSpeciesPreset} from '../foundry/b8-species.mjs';
import {catalog,selectAssets} from '../foundry/b72-assets.mjs';
import {pinVisual,validateVisualPin} from '../foundry/b116-look.mjs';
import {history,duplicate,nextRevision,importLocal,LOCAL_ID} from './foundry-model.mjs';
const open=document.getElementById('ace-foundry-open');
const dialog=document.createElement('dialog');dialog.id='ace-foundry-dialog';dialog.setAttribute('aria-labelledby','ace-foundry-title');
dialog.innerHTML='<form method="dialog"><button class="ace-close" value="close">Close</button></form><h2 id="ace-foundry-title">Character Foundry</h2><p><a href="./world-choreography.html" target="_blank" rel="noopener" style="color:#b0d7ff">Open mechanical and camera choreography editor</a></p><p>Curated templates are read-only. Duplicate to a new identity, then publish immutable revisions.</p><div class="ace-controls"><label>Search library <input id="ace-search" type="search"></label><label>Character and revision <select id="ace-library"></select></label><button id="ace-load">Load selected</button><label>New local ID <input id="ace-id" value="ace_local_" maxlength="58"></label><label>Display name <input id="ace-name" maxlength="80"></label><label>Variation seed <input id="ace-seed" type="number" min="0" max="4294967295" value="1001"></label><button id="ace-duplicate">Duplicate template</button><button id="ace-generate">Generate seeded human</button></div><div class="ace-controls" id="ace-edit"><label>Body <select id="ace-body"></select></label><label>Hair <select id="ace-hair"></select></label><label>Face detail <select id="ace-face"></select></label><label>Outfit <select id="ace-outfit"></select></label><label>Head size <input id="ace-head" type="number" min=".7" max="2" step=".05"></label><label>Face half width <input id="ace-width" type="number" min="32" max="64" step="1"></label><label>Top color <input id="ace-color" type="color"></label><button id="ace-apply">Apply appearance</button><button id="ace-undo">Undo</button><button id="ace-redo">Redo</button></div><fieldset id="ace-look"><legend>Visual Atelier — pinned appearance</legend><div class="ace-controls"><label>New hairstyle <select id="ace-look-hair"></select></label><label>New garment <select id="ace-look-clothing"></select></label><label>Accessory <select id="ace-look-accessory"></select></label><label>Face detail <select id="ace-look-face"></select></label><label>Expression profile <select id="ace-look-expression"></select></label><button id="ace-look-clear">Clear look</button><button id="ace-look-export">Export pinned look</button><label>Import pinned look <input type="file" id="ace-look-import" accept=".json,application/json"></label></div><small>A look file pins its base revision and asset digests. Publishing a base revision does not overwrite the look file.</small></fieldset><div class="ace-controls"><label>Action <select id="ace-action"></select></label><label>Environment <select id="ace-environment"><option value="">Character sheet</option></select></label><label>Aspect <select id="ace-aspect"><option>16:9</option><option>9:16</option></select></label><button id="ace-preview">Refresh preview</button><label><input id="ace-compare" type="checkbox"> Compare loaded revision</label></div><div id="ace-previews"></div><pre id="ace-sheet" aria-label="Character sheet"></pre><div class="ace-controls"><label>Import definition <input id="ace-import" type="file" accept=".json,application/json"></label><button id="ace-export">Export JSON</button><button id="ace-save">Publish next revision</button></div><p id="ace-status" role="status" aria-live="polite"></p>';
const style=document.createElement('style');style.textContent='#ace-foundry-dialog{width:min(1040px,94vw);max-height:90vh;overflow:auto;background:#202733;color:#fff;border:1px solid #5b6878;border-radius:12px;padding:20px}#ace-foundry-dialog::backdrop{background:#0009}#ace-foundry-dialog button,#ace-foundry-dialog input,#ace-foundry-dialog select{font:inherit;color:#fff;background:#374456;border:1px solid #8291a3;padding:6px;border-radius:5px}#ace-foundry-dialog button:disabled{opacity:.5}#ace-foundry-dialog :focus-visible{outline:2px solid #ffd18b;outline-offset:2px}#ace-foundry-dialog h2{margin:0 0 12px}.ace-close{float:right}.ace-controls{display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin:12px 0}.ace-controls label{display:grid;gap:4px}#ace-previews{display:flex;gap:10px;flex-wrap:wrap}#ace-previews iframe{width:100%;height:380px;border:1px solid #8291a3}#ace-previews section{flex:1 1 300px;min-width:0}#ace-sheet{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}#ace-status{min-height:1.5em}';document.head.append(style);document.body.append(dialog);
const $=id=>document.getElementById('ace-'+id);
let foundry,curated=[],animals=[],inventory=[],state,animal,busy=false,frames=new Set(),previewResults=new Map();
const json=async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status+' — '+path);return r.json();};
const say=s=>{$('status').textContent=s;};
const local=()=>state&&LOCAL_ID.test(state.value.characterId);
const idOf=d=>d.characterId||d.id;
const fill=(select,values)=>{select.replaceChildren(...values.map(v=>new Option(v,v)));};
const lookKinds=['hair','clothing','accessory','face','expression'];
const art=catalog();
for(const kind of lookKinds)$('look-'+kind).replaceChildren(new Option('Base / none',''),...art.filter(a=>a.kind===kind).map(a=>new Option(a.label,a.id)));
function clearLook(){for(const k of lookKinds)$('look-'+k).value='';}
function lookSelection(){const value=k=>$('look-'+k).value||null;return selectAssets({hair:value('hair'),clothing:value('clothing'),face:value('face'),expression:value('expression'),accessories:value('accessory')?[value('accessory')]:[]});}
function hasLook(s){return !!(s.hair||s.clothing||s.face||s.expression||s.accessories.length);}
for(const [id,values] of Object.entries({body:['child','teen','adult','tall','stocky'],hair:['crop','sidePart','bob','long','ponytail','bun','pigtails','curly','spiky','tufts','bald'],face:['none','roundGlasses','wrinkles','shortBeard','moustache'],outfit:['tee','shirt','dress','hoodie','suit','plainCoat','scrubs','coat','pawTunic']}))fill($(id),values);
function list(){
 const q=$('search').value.toLowerCase(),selected=$('library').value;
 const options=[...curated.map(d=>({key:'c:'+d.characterId,label:d.displayName+' · '+d.characterId})),...animals.map(d=>({key:'a:'+d.id,label:d.displayName+' · '+d.id})),...inventory.map(d=>({key:'l:'+d.characterId+':'+d.revision,label:d.characterId+' · r'+d.revision}))];
 $('library').replaceChildren(...options.filter(x=>x.label.toLowerCase().includes(q)).map(x=>new Option(x.label,x.key)));
 if([...$('library').options].some(o=>o.value===selected))$('library').value=selected;
}
async function refreshInventory(){inventory=(await json('/api/foundry/definitions')).definitions;list();}
async function init(){
 if(foundry){await refreshInventory();return;}
 const [manifest,pilots,people,pets,environments,expansion]=await Promise.all(['asset-manifest.json','pilots.json','collections/b7-people.json','collections/b8-pilots.json','collections/b9-environments.json','collections/b113-people.json'].map(p=>json('../foundry/'+p)));
 const f=createFoundry(manifest);const c=[...f.resolveAll([...pilots,...people]),...f.resolveAll(expansion)];const a=pets.map(validateSpeciesPreset);
 foundry=f;curated=c;animals=a;
 for(const e of environments.environments)$('environment').append(new Option(e.label,e.id));
 await refreshInventory();
}
function guardDiscard(){return !state?.dirty||confirm('Discard the unpublished appearance changes?');}
function freshId(id){if(!LOCAL_ID.test(id)||inventory.some(x=>x.characterId===id))throw Error('Choose an unused ace_local_ identifier');return id;}
function load(d){clearLook();state=history(foundry,d);animal=null;$('name').value=d.displayName;$('seed').value=d.seed;sync(true);}
function loadAnimal(d){clearLook();state=null;animal=d;sync(true);}
function controls(){
 dialog.setAttribute('aria-busy',String(busy));open.disabled=busy;
 for(const el of dialog.querySelectorAll('input,select,button'))if(!el.classList.contains('ace-close'))el.disabled=busy;
 const d=state?.value||animal,human=!!state&&d.family==='human'&&local();
 for(const el of $('look').querySelectorAll('input,select,button'))el.disabled=busy||!state||d.family!=='human';
 for(const el of $('edit').querySelectorAll('input,select,button'))el.disabled=busy||!human;
 $('undo').disabled=busy||!human||!state.canUndo;$('redo').disabled=busy||!human||!state.canRedo;
 $('save').disabled=busy||!local();$('duplicate').disabled=busy||!state;$('export').disabled=busy||!state;$('compare').disabled=busy||!state;
}
function sync(preview=false){
 controls();
 const d=state?.value||animal;if(!d)return;
 if(state&&d.family==='human'){const m=d.morphology;$('body').value=m.bodyPreset;$('hair').value=m.hairPreset;$('face').value=m.faceDetail;$('outfit').value=d.wardrobe.outfitId;$('head').value=m.proportions.headSize??1;$('width').value=m.faceShape.halfWidth??44;$('color').value=d.wardrobe.colors.top;}
 const actions=(animal?speciesCatalog().find(s=>s.speciesId===d.speciesId).capabilities:d.capabilities.actions).filter(a=>['idle','walk','wave','nod','express','sitDown','standUp'].includes(a));
 if(state&&d.family==='human'&&lookSelection().expression)actions.push('aceProfile');
 const previous=$('action').value;fill($('action'),actions);if(actions.includes(previous))$('action').value=previous;
 $('sheet').textContent=[d.displayName||d.name,idOf(d)+' · revision '+(d.revision??1), 'Fingerprint: '+(d.visualFingerprint||d.profileDigest),'Actions: '+actions.join(', '),'Provenance: '+(d.provenance?.source||'Species adapter'),state?.dirty?'Unpublished changes':'Loaded definition'].join('\n');
 if(preview)render();
}
function render(){
 frames.clear();previewResults.clear();$('previews').replaceChildren();say('Rendering preview…');
 const d=state?.value||animal;if(!d)return;
 for(const [label,definition] of [['Current',d],...($('compare').checked&&state?[['Loaded revision',state.baseline]]:[])]){
  const section=document.createElement('section'),title=document.createElement('h3'),iframe=document.createElement('iframe');title.textContent=label;iframe.title=label+' character preview';iframe.src='./foundry-preview.html';
  const selection=label==='Current'&&state&&d.family==='human'?lookSelection():null;
  const action=label==='Loaded revision'&&$('action').value==='aceProfile'?'idle':$('action').value,environment=$('environment').value,aspect=$('aspect').value;
  iframe.addEventListener('load',()=>iframe.contentWindow.postMessage({type:'ace-preview',definition,action,environment,aspect,species:!!animal,selection:selection&&hasLook(selection)?selection:null},location.origin),{once:true});
  section.append(title,iframe);$('previews').append(section);frames.add(iframe);
 }
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.data?.type!=='ace-preview-result')return;
 const frame=[...frames].find(f=>f.contentWindow===e.source);if(!frame)return;
 previewResults.set(frame,e.data);const failed=[...previewResults.values()].find(x=>!x.ok);
 if(failed)say('Preview error: '+failed.message);
 else if(previewResults.size===frames.size)say('Preview ready');
});
function run(fn){return async()=>{if(busy)return;busy=true;controls();try{await fn();}catch(e){say(String(e.message||e));}finally{busy=false;controls();}};}
open.addEventListener('click',run(async()=>{dialog.showModal();say('Loading local catalogs…');await init();if(!state&&!animal&&curated.length)load(curated[0]);else render();}));
dialog.addEventListener('close',()=>{frames.clear();$('previews').replaceChildren();open.focus();});
$('search').addEventListener('input',list);
$('load').onclick=run(async()=>{if(!guardDiscard())return;const [kind,id,rev]=$('library').value.split(':');if(kind==='c')load(curated.find(d=>d.characterId===id));else if(kind==='a')loadAnimal(animals.find(d=>d.id===id));else if(kind==='l')load(foundry.validate(await json('/api/foundry/definitions/'+id+'/'+rev)));});
$('duplicate').onclick=run(async()=>{await refreshInventory();if(state)load(duplicate(foundry,state.value,freshId($('id').value),$('name').value));});
$('generate').onclick=run(async()=>{if(!guardDiscard())return;await refreshInventory();const id=freshId($('id').value);const seed=$('seed').valueAsNumber;load(foundry.generate({seed,characterId:id,displayName:$('name').value}));});
$('apply').onclick=run(async()=>{if(!local()||state.value.family!=='human')throw Error('Duplicate a human template first');state.edit(d=>{const m=d.morphology;m.bodyPreset=$('body').value;m.hairPreset=$('hair').value;m.faceDetail=$('face').value;if($('head').valueAsNumber!==(m.proportions.headSize??1))m.proportions.headSize=$('head').valueAsNumber;if($('width').valueAsNumber!==(m.faceShape.halfWidth??44))m.faceShape.halfWidth=$('width').valueAsNumber;d.wardrobe.outfitId=$('outfit').value;d.wardrobe.colors.top=$('color').value;});sync(true);});
$('undo').onclick=()=>{if(!busy){state.undo();sync(true);}};$('redo').onclick=()=>{if(!busy){state.redo();sync(true);}};
$('preview').onclick=render;$('compare').onchange=render;$('aspect').onchange=render;
$('import').onchange=run(async()=>{const file=$('import').files[0];if(!file)return;if(file.size>200000)throw Error('Definition exceeds 200 KB');if(guardDiscard()){await refreshInventory();const d=importLocal(foundry,await file.text());const existing=inventory.find(x=>x.characterId===d.characterId&&x.revision===d.revision);if(existing&&canonical(foundry.validate(await json('/api/foundry/definitions/'+d.characterId+'/'+d.revision)))!==canonical(d))throw Error('Imported revision conflicts with existing immutable content');load(d);}$('import').value='';});
$('export').onclick=run(async()=>{let d=state.value;if(state.dirty){await refreshInventory();d=nextRevision(foundry,d,inventory);if(!confirm('Export an unpublished candidate revision? Publish it before pinning it in a film.'))return;}const url=URL.createObjectURL(new Blob([canonical(d)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=d.characterId+'--'+d.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('save').onclick=run(async()=>{await refreshInventory();const d=nextRevision(foundry,state.value,inventory);const res=await fetch('/api/foundry/definitions/'+d.characterId+'/'+d.revision,{method:'POST',headers:{'Content-Type':'application/json'},body:canonical(d)});const result=await res.json();if(!res.ok)throw Error(result.error||'Publication failed');load(d);await refreshInventory();say('Published '+d.characterId+' revision '+d.revision);});

for(const k of lookKinds)$('look-'+k).onchange=()=>{if(!busy)sync(true);};
$('look-clear').onclick=()=>{clearLook();sync(true);};
async function publishedBase(d){
 if(LOCAL_ID.test(d.characterId)){
  const pinned=foundry.validate(await json('/api/foundry/definitions/'+d.characterId+'/'+d.revision));
  if(canonical(pinned)!==canonical(d))throw Error('Published base revision mismatch');
 }else{
  const pinned=curated.find(x=>x.characterId===d.characterId&&x.revision===d.revision);
  if(!pinned||canonical(pinned)!==canonical(d))throw Error('Unknown curated base revision');
 }
}
$('look-export').onclick=run(async()=>{
 if(!state||state.dirty||state.value.family!=='human')throw Error('Publish the base revision before exporting a look');
 const d=state.value;await publishedBase(d);
 const selection=lookSelection();if(!hasLook(selection))throw Error('Choose a visual asset first');
 const pin=pinVisual(foundry,{family:'human',base:d,selection});
 // Actual preview validation is required before exporting a look; this
 // catches incompatible legacy slots as well as schema validation.
 if(!frames.size||previewResults.size!==frames.size||[...previewResults.values()].some(x=>!x.ok))throw Error('Preview the look successfully before export');
 const url=URL.createObjectURL(new Blob([canonical(pin)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=d.characterId+'--look-'+pin.digest.slice(0,12)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Exported pinned look '+pin.digest.slice(0,12));
});
$('look-import').onchange=run(async()=>{
 const file=$('look-import').files[0];if(!file)return;
 try{
  if(file.size>200000)throw Error('Look file too large');if(!guardDiscard())return;
  const {parseDefinition}=await import('../foundry/core.mjs');
  const pin=validateVisualPin(foundry,parseDefinition(await file.text())),d=pin.definition.base,s=pin.definition.selection;
  await publishedBase(d);
  if(s.accessories.length>1)throw Error('Studio look editor supports one accessory; use the CLI for multiple slots');
  load(d);for(const k of lookKinds)$('look-'+k).value=k==='accessory'?s.accessories[0]?.id||'':s[k]?.id||'';
  sync(true);
 }finally{$('look-import').value='';}
});
