// An immutable appearance wrapper preserves the native core definition.
import {canonical,cleanData,sha256} from './core.mjs';
import {validateSelection,expressionTarget} from './b72-assets.mjs';
export function pinVisual(foundry,input){
  const q=cleanData(input);
  if(!q||Object.keys(q).sort().join(',')!=='base,family,selection'||q.family!=='human')throw Error('invalid visual definition');
  const base=foundry.validate(q.base),selection=validateSelection(q.selection);
  if(base.family!=='human')throw Error('visual definition requires a human base');
  const definition={family:'human',base,selection};
  return {kind:'visual',characterId:base.characterId,revision:base.revision,digest:sha256(canonical(definition)),definition};
}
export function validateVisualPin(foundry,input){
  const q=cleanData(input),ref=pinVisual(foundry,q.definition);
  if(canonical(q)!==canonical(ref))throw Error('visual pin mismatch');
  return ref;
}
export function attachVisualProfile(actor,gsap){
  const id=actor.selection.expression?.id;
  if(!id)return actor;
  const rig=actor.rig,target=expressionTarget(id);
  if(!gsap||typeof gsap.timeline!=='function'||!rig?.state||'aceProfile' in rig)throw Error('profile runtime unavailable or already installed');
  // The native sequence samples rig.s through its public state port. Use a
  // setter, not an onUpdate callback, to survive suppressed callbacks and seeks.
  Object.defineProperty(rig,'aceProfile',{value(seconds){
    if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<.5||seconds>3)throw Error('profile duration must be .5–3 seconds');
    const state=rig.state,initial=Object.fromEntries(Object.keys(target).map(k=>[k,state[k]]));
    if(Object.values(initial).some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error('unsupported expression channels');
    const apply=f=>{const x=Math.max(0,Math.min(f*3,1,(1-f)*3)),mix=x*x*(3-2*x);for(const [k,v] of Object.entries(target))state[k]=initial[k]+(v-initial[k])*mix;};
    const clock={_p:0,get p(){return this._p},set p(v){this._p=v;apply(v)}};
    return gsap.timeline({paused:true,defaults:{lazy:false},onUpdate:()=>rig.render(),onComplete:()=>rig.render()}).to(clock,{p:1,duration:seconds,ease:'none',lazy:false});
  }});
  return actor;
}
