import * as runtime from '../runtime/index.js';
import {canonical,sha256} from '../foundry/core.mjs';
import {environmentCatalog,getEnvironment,selectEnvironment} from '../foundry/b9-catalog.mjs';
import {mechanicalPresets} from '../foundry/b82-mechanics.mjs';
import {cameraCatalog} from '../foundry/b10-camera.mjs';
import {compileMechanicalSequence,pinWorldCamera,compileWorldCameraTrack} from '../foundry/b119-choreography.mjs';
import {createNativeWorld} from '../foundry/b117-world-browser.mjs';
const $=id=>document.getElementById(id),defs=mechanicalPresets(),cameras=cameraCatalog().filter(x=>x.engine==='native_set'),actions=['idle','walk','turn','mood','signal','reach'];
let current=null,fragment=null;
const option=(text,value)=>new Option(text,value);
$('environment').replaceChildren(...environmentCatalog().environments.map(e=>option(e.label,e.id)));
$('environment').value='classroom';
$('actor').replaceChildren(...defs.map(d=>option(d.name,d.id)));
function invalidate(){fragment=null;$('export').disabled=true;$('scrub').disabled=true;$('status').textContent='Changes require validation';$('output').value='';}
function field(name,type,value,min,max,step){
 const label=document.createElement('label'),input=document.createElement('input');label.textContent=name;input.type=type;input.value=value;
 if(min!==undefined)input.min=min;if(max!==undefined)input.max=max;if(step!==undefined)input.step=step;
 label.append(input);return {label,input};
}
function lastEnd(container){let end=0;for(const row of container.children){const start=row.querySelector('[data-start]').valueAsNumber,duration=row.querySelector('[data-duration]').valueAsNumber;if(Number.isFinite(start+duration))end=Math.max(end,start+duration);}return Math.round(end*1000)/1000;}
function addRow(kind,initial={}){
 const root=$(kind==='action'?'actions':'cameras');if(root.children.length>=32)return;
 const row=document.createElement('div');row.className='step';row.dataset.kind=kind;
 const start=field('Start','number',initial.start??lastEnd(root),0,120,.001),duration=field('Duration','number',initial.duration??1,kind==='action'?.5:.15,kind==='action'?8:40,.001);
 start.input.dataset.start='';duration.input.dataset.duration='';
 const label=document.createElement('label'),select=document.createElement('select');label.textContent=kind==='action'?'Action':'Camera preset';select.dataset.choice='';
 select.replaceChildren(...(kind==='action'?actions.map(a=>option(a,a)):cameras.map(c=>option(c.id.replaceAll('_',' '),c.id))));
 select.value=initial.choice??(kind==='action'?'idle':'dolly_in');label.append(select);
 const args=document.createElement('div');args.className='controls';args.dataset.args='';
 const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>{row.remove();invalidate();};
 function argsFor(){
   args.replaceChildren();if(kind!=='action')return;
   const a=select.value;
   if(a==='walk'){const f=field('Distance','number',40,-100,100,1);f.input.dataset.arg='distance';args.append(f.label);}
   if(a==='turn'||a==='mood'){const l=document.createElement('label'),s=document.createElement('select');l.textContent=a==='turn'?'Direction':'Mood';s.dataset.arg='choice';s.replaceChildren(...(a==='turn'?['left','right']:['alert','happy','curious','sleepy']).map(x=>option(x,x)));l.append(s);args.append(l);}
   if(a==='reach'){for(const [name,value,max] of [['X',259,400],['Y',202,292]]){const f=field(name,'number',value,0,max,1);f.input.dataset.arg=name.toLowerCase();args.append(f.label);}}
 }
 select.onchange=()=>{argsFor();invalidate();};row.addEventListener('input',invalidate,true);row.addEventListener('change',invalidate,true);
 row.append(start.label,duration.label,label,args,remove);root.append(row);argsFor();invalidate();
}
function rows(root,kind){return [...$(root).children].map(row=>{
 const start=row.querySelector('[data-start]').valueAsNumber,duration=row.querySelector('[data-duration]').valueAsNumber,choice=row.querySelector('[data-choice]').value;
 if(kind==='camera')return {start,duration,preset:pinWorldCamera(choice),...(choice==='follow_mark'?{target:'robot'}:{})};
 const arg=k=>row.querySelector('[data-arg="'+k+'"]');let action=[choice];
 if(choice==='idle')action.push(duration);if(choice==='walk')action.push(arg('distance').valueAsNumber);if(choice==='turn'||choice==='mood')action.push(arg('choice').value);if(choice==='reach')action.push({x:arg('x').valueAsNumber,y:arg('y').valueAsNumber});
 return {start,duration,action};
});}
function dispose(){if(current){current.timeline.kill();current=null;}$('stage').replaceChildren();$('scrub').disabled=true;}
function preview(){
 invalidate();dispose();
 try{
   const selection=selectEnvironment({id:$('environment').value,aspect:$('aspect').value,lighting:$('lighting').value}),env=getEnvironment(selection.id),definition=defs.find(d=>d.id===$('actor').value),mark=env.marks.find(m=>m.id===$('mark').value),height=$('height').valueAsNumber;
   if(!definition||!mark||!Number.isFinite(height)||height<100||height>300)throw Error('invalid actor placement');
   const ref={kind:'mechanical',characterId:definition.id,revision:1,digest:sha256(canonical(definition)),definition},steps=rows('actions','action'),sequence=compileMechanicalSequence(definition,steps),mechanical={name:'robot',ref,mark:mark.id,height,steps,x:mark.x,z:mark.z,sequence};
   const cameraTrack=rows('cameras','camera'),compiledCamera=compileWorldCameraTrack(env,cameraTrack,[mechanical]);
   $('stage').style.aspectRatio=selection.aspect.replace(':',' / ');$('stage').style.maxWidth=selection.aspect==='9:16'?'480px':'960px';
   const world=createNativeWorld($('stage'),runtime,{selection,mechanical:[mechanical],cameraTrack:compiledCamera}),timeline=gsap.timeline({paused:true});world.install(timeline,0);world.set.drive(timeline);
   current={world,timeline};fragment={foundryEnvironment:selection,mechanicalCast:[{name:'robot',ref,mark:mark.id,height,steps}],cameraTrack};
   $('scrub').disabled=false;$('scrub').value=0;$('export').disabled=false;$('output').value=JSON.stringify(fragment,null,2);$('status').textContent='Preview ready';seek();
 }catch(e){dispose();fragment=null;$('status').textContent=String(e.message||e);$('export').disabled=true;}
}
function seek(){if(!current)return;const t=current.timeline.duration()*Number($('scrub').value)/1000;current.timeline.seek(t,true);current.world.set.update();$('time').textContent=t.toFixed(3)+' s';}
for(const id of ['environment','lighting','aspect','actor','mark','height']){const el=$(id);el.onchange=invalidate;el.oninput=invalidate;}
$('add-action').onclick=()=>addRow('action');$('add-camera').onclick=()=>addRow('camera');
$('preview').onclick=preview;$('scrub').oninput=seek;
$('export').onclick=()=>{if(!fragment)return;const url=URL.createObjectURL(new Blob([canonical(fragment)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='foundry-world-fragment.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
addRow('action',{start:0,duration:1,choice:'walk'});addRow('action',{start:1,duration:1,choice:'turn'});addRow('action',{start:2,duration:1,choice:'signal'});addRow('camera',{start:0,duration:3,choice:'follow_mark'});
