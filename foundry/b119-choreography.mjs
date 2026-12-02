// Absolute deterministic choreography; browser and compiler share this module.
import {canonical,cleanData,sha256} from './core.mjs';
import {mechanicalPose,validateMechanicalAction,mechanicalCatalog} from './b82-mechanics.mjs';
import {cameraCatalog,worldCameraPose} from './b10-camera.mjs';
import {environmentCamera} from './b9-catalog.mjs';
const C119=(()=>{
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k.slice().sort().join(',');
const within=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const ticks=v=>{if(!within(v,0,120)||Math.abs(v*1000-Math.round(v*1000))>1e-7)throw Error('time must be millisecond-aligned');return Math.round(v*1000);};
const context=(heading,wheel)=>({heading,wheel,returnReach:true});
function sequence(definition,steps){
 if(!Array.isArray(steps)||!steps.length||steps.length>32)throw Error('mechanical sequence requires 1–32 steps');
 let end=0,offset=0,heading=1,wheel=0,min=0,max=0;
 const tracks=steps.map(s=>{
   if(!exact(s,['start','duration','action'])||!within(s.duration,.5,8)||!Array.isArray(s.action)||!s.action.length)throw Error('invalid mechanical sequence step');
   const start=ticks(s.start),duration=ticks(s.duration);if(start<end||start+duration>120000)throw Error('overlapping or unbounded mechanical step');
   const [action,...args]=validateMechanicalAction(s.action[0],s.action.slice(1));if(action==='idle'&&args[0]!==s.duration)throw Error('idle duration mismatch');
   const c=context(heading,wheel),row={start,duration,action,args,offset,context:c};
   for(let i=0;i<=120;i++){const p=mechanicalPose(definition,action,args,i/120,c),x=offset+p.x-200;if(!within(x,-200,200))throw Error('cumulative travel exceeds 200 rig units');min=Math.min(min,x);max=Math.max(max,x);}
   const p=mechanicalPose(definition,action,args,1,c);
   offset+=p.x-200;heading=p.turn;wheel=p.wheel;end=start+duration;
   return row;
 });
 return {tracks,end:end/1000,min,max};
}
function sample(seq,t){
 if(!within(t,0,120))throw Error('invalid mechanical sample time');
 const ms=t*1000;let prior=null;
 for(const row of seq.tracks){if(ms<row.start)break;prior=row;if(ms<row.start+row.duration)return {...row,f:(ms-row.start)/row.duration};}
 if(prior)return {...prior,f:1};
 return {action:'idle',args:[2],f:0,offset:0,context:context(1,0)};
}
const catalog=()=>cameraCatalog().filter(x=>x.engine==='native_set');
function cameraPin(id){
 const p=catalog().find(x=>x.id===id);if(!p)throw Error('unknown world camera preset');return {id:p.id,digest:p.digest};
}
function followX(actors,name,t){
 const a=actors.find(x=>x.name===name);if(!a?.sequence)throw Error('follow_mark requires a named mechanical sequence');
 const row=sample(a.sequence,Math.min(a.sequence.end,t)),p=mechanicalPose(a.ref.definition,row.action,row.args,row.f,row.context);
 return (row.offset+p.x-200)*a.height/330;
}
function cameraTrack(env,steps,actors){
 if(!Array.isArray(steps)||steps.length>32)throw Error('bounded camera track required');
 let end=0;
 return steps.map(s=>{
   const following=s?.preset?.id==='follow_mark';
   if(!(following?exact(s,['start','duration','preset','target']):exact(s,['start','duration','preset']))||!within(s.duration,.15,40))throw Error('invalid camera track entry');
   const start=ticks(s.start),duration=ticks(s.duration);if(start<end||start+duration>120000)throw Error('overlapping or unbounded camera track');
   const p=cameraPin(s.preset?.id);if(canonical(p)!==canonical(s.preset))throw Error('camera digest mismatch');
   if(following){const a=actors.find(a=>a.name===s.target);if(!a?.sequence||typeof s.target!=='string'||a.sequence.min*a.height/330<-55||a.sequence.max*a.height/330>55)throw Error('follow target outside approved camera range');}
   for(let i=0;i<=120;i++)environmentCamera(env,worldCameraPose(p.id,i/120,following?followX(actors,s.target,(start+duration*i/120)/1000):0));
   end=start+duration;
   return {start,duration,preset:p,...(following?{target:s.target}:{})};
 });
}
function cameraSample(track,t,actors=[]){
 if(!within(t,0,120))throw Error('invalid camera time');
 let previous=null;const ms=t*1000;
 const pose=(r,f)=>worldCameraPose(r.preset.id,f,r.target?followX(actors,r.target,(r.start+r.duration*f)/1000):0);
 for(const row of track){if(ms<row.start)break;previous=row;if(ms<row.start+row.duration)return pose(row,(ms-row.start)/row.duration);}
 return previous?pose(previous,1):{};
}
return Object.freeze({sequence,sample,cameraPin,cameraTrack,cameraSample});
})();
export const compileMechanicalSequence=C119.sequence;
export const sampleMechanicalSequence=C119.sample;
export const pinWorldCamera=C119.cameraPin;
export const compileWorldCameraTrack=C119.cameraTrack;
export const sampleWorldCameraTrack=C119.cameraSample;
