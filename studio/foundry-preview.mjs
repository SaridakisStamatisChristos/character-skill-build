import * as runtime from '../runtime/index.js';
import {createFoundry,createRuntimeAdapter} from '../foundry/core.mjs';
import {createVisualAdapter} from '../foundry/b72-assets.mjs';
import {attachVisualProfile} from '../foundry/b116-look.mjs';
import {createSpeciesAdapter} from '../foundry/b8-species.mjs';
import {selectEnvironment} from '../foundry/b9-catalog.mjs';
import {createEnvironmentSet} from '../foundry/b9-render.mjs';
const stage=document.getElementById('stage'),status=document.getElementById('status'),scrub=document.getElementById('scrub');
let used=false;
function emit(ok,message){status.textContent=message;parent.postMessage({type:'ace-preview-result',ok,message},location.origin);}
window.addEventListener('message',async event=>{
 if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='ace-preview'||used)return;
 used=true;
 try{
  const {definition:d,environment,action,species,aspect,selection}=event.data;
  if(!['16:9','9:16'].includes(aspect))throw Error('Invalid aspect');
  stage.style.aspectRatio=aspect.replace(':',' / ');
  const host=document.createElement('div');host.style.width='min(72%, 240px)';stage.append(host);
  let actor,steps,env;
  if(species)actor=createSpeciesAdapter(runtime).create(host,d);
  else {
    const response=await fetch('../foundry/asset-manifest.json');if(!response.ok)throw Error('Missing local asset manifest');
    const foundry=createFoundry(await response.json());
    actor=selection?attachVisualProfile(createVisualAdapter(foundry,runtime).create(host,d,selection),window.gsap):createRuntimeAdapter(foundry,runtime).create(host,d);
  }
  if(environment){
    env=createEnvironmentSet(stage,runtime,selectEnvironment({id:environment,aspect,lighting:'day'}));
    const mark=env.mark('center');
    env.set.place(actor.rig,{x:mark.x,z:mark.z,height:species||d.family==='pet'?150:300,turn:false});
  }
  const tuple=action==='aceProfile'?['aceProfile',1.6]:action==='idle'?['idle',2]:action==='walk'?['walk',4,0]:action==='express'?['express',species?'curious':'happy',1.2]:[action];
  if(species)steps=actor.sequence([tuple]);
  else {if(action==='aceProfile'){if(!selection?.expression)throw Error('No pinned expression');}else if(!d.capabilities.actions.includes(action))throw Error('Unsupported action');runtime.seed(d.seed);steps=runtime.sequence(actor.rig,[tuple],{breathe:false});}
  steps.pause(0);
  function seek(){steps.progress(Number(scrub.value)/1000);actor.rig.render();env?.set.update();}
  scrub.addEventListener('input',seek);seek();
  window.addEventListener('pagehide',()=>steps.kill(),{once:true});
  emit(true,'Ready — '+action+' · '+steps.duration().toFixed(2)+' s');
 }catch(error){emit(false,String(error.message||error));}
});
