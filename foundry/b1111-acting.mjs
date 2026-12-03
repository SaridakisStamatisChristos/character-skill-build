// B11 production admission for explicitly pinned B10 stationary performances.
import {canonical,cleanData,sha256} from './core.mjs';
import {actingCatalog} from './b10-acting.mjs';
const STATIONARY=new Set(['lookAt','idle','shake','bow','salute','introduce','wave','express','fingerHeart','wai','nod','shush','point','beckon','present','vSign','laugh','stopSign','fingerWag','startle','relief','facepalm','crossArms','wipeTears','scratchHead','shrug','ponder','thumbsUp','lookAround','yawnStretch','clap','worry','headInHands','face','handsOnHips','callOut','tiltHead','givePaw','bark','pant','playBow','eat','wagTail','tailSwish','slowBlink','lickPaw','groomFace','meow','archBack','hiss','stretch','batToy','purr','eatCarrot','periscope','noseTwitch','thump']);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k.slice().sort().join(',');
const available=()=>actingCatalog().filter(e=>!e.parameters.length&&!e.requirements.partner&&!Object.keys(e.requirements.items).length&&!Object.keys(e.requirements.partnerItems).length&&!e.requirements.itemsHidden&&!e.requirements.stageProps.length&&e.post.visible&&e.post.localX===0&&e.steps.every(s=>(typeof s==='string'||Array.isArray(s))&&STATIONARY.has(Array.isArray(s)?s[0]:s)));
export function productionActingCatalog(){return available().map(e=>({id:e.id,digest:e.digest,family:e.family,label:e.label,minimumClearance:e.requirements.minimumClearance}));}
export function pinProductionAct(id){const e=available().find(e=>e.id===id);if(!e)throw Error('acting recipe not admitted to stationary production');return {id:e.id,digest:e.digest};}
export function resolveProductionAct(pin,family,runtime){
 if(!exact(pin,['id','digest']))throw Error('explicit acting recipe pin required');
 const e=available().find(e=>e.id===pin.id);
 if(!e||canonical(pin)!==canonical({id:e.id,digest:e.digest}))throw Error('unadmitted or stale acting recipe pin');
 if(e.family!==family)throw Error('acting family mismatch');
 const list=runtime.list(),actions=family==='human'?list.personActions:list.petActions[family];
 const steps=e.steps.map(s=>typeof s==='string'?[s]:s);
 if(!Array.isArray(actions)||steps.some(s=>!actions.includes(s[0])))throw Error('acting recipe not supported by native family');
 return cleanData({pin,family,steps,minimumClearance:e.requirements.minimumClearance});
}
