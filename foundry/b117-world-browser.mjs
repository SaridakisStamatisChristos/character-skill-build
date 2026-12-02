// Independent mechanical actors in the native set3d world.
import {createEnvironmentSet} from './b9-render.mjs';
import {sampleMechanicalSequence,sampleWorldCameraTrack} from './b119-choreography.mjs';
import {createMechanicalActor} from './b82-mechanics.mjs';
export function createNativeWorld(view,runtime,payload){
 const world=createEnvironmentSet(view,runtime,payload.selection),actors=new Map();
 for(const m of payload.mechanical){
   const host=view.ownerDocument.createElement('div');host.dataset.aceMechanical=m.name;host.style.aspectRatio='400/330';
   const actor=createMechanicalActor(host,m.ref.definition),spot=world.set.stand(host,{x:m.x,z:m.z,y:0,height:m.height,ground:292/330,shadow:false});
   const apply=f=>{const row=m.sequence?sampleMechanicalSequence(m.sequence,Math.max(0,Math.min(m.sequence.end,f))):{action:m.action[0],args:m.action.slice(1),f:Math.max(0,Math.min(1,f)),offset:0};
      const p=actor.seek(row.action,row.args,row.f,row.context),delta=p.x-200;
      actor.svg.setAttribute('viewBox',delta+' 0 400 330');spot.x=m.x+(row.offset+delta)*m.height/330;world.set.update();};
   apply(0);actors.set(m.name,{actor,spot,host,track:m});
   actors.get(m.name).apply=apply;
 }
 return Object.freeze({...world,actors,install(tl,offset){
   for(const a of actors.values()){
     const clock={_f:0,get f(){return this._f},set f(v){this._f=v;a.apply(v);}};
     const seq=a.track.sequence;
     tl.fromTo(clock,{f:0},{f:seq?seq.end:1,duration:seq?seq.end:a.track.duration,ease:'none',lazy:false,immediateRender:false},offset+(seq?0:a.track.start));
   }
   if(payload.cameraTrack?.length){
     const track=payload.cameraTrack,end=(track.at(-1).start+track.at(-1).duration)/1000;
     const clock={_t:0,get t(){return this._t},set t(v){this._t=v;world.look(sampleWorldCameraTrack(track,Math.max(0,Math.min(end,v)),payload.mechanical));}};
     tl.fromTo(clock,{t:0},{t:end,duration:end,ease:'none',lazy:false,immediateRender:false},offset);
   }
 }});
}
