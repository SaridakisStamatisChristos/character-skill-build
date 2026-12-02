// Independent mechanical actors in the native set3d world.
import {createEnvironmentSet} from './b9-render.mjs';
import {createMechanicalActor} from './b82-mechanics.mjs';
export function createNativeWorld(view,runtime,payload){
 const world=createEnvironmentSet(view,runtime,payload.selection),actors=new Map();
 for(const m of payload.mechanical){
   const host=view.ownerDocument.createElement('div');host.dataset.aceMechanical=m.name;host.style.aspectRatio='400/330';
   const actor=createMechanicalActor(host,m.ref.definition),spot=world.set.stand(host,{x:m.x,z:m.z,y:0,height:m.height,ground:292/330,shadow:false});
   const [action,...args]=m.action;
   const apply=f=>{const p=actor.seek(action,args,Math.max(0,Math.min(1,f))),delta=p.x-200;
      actor.svg.setAttribute('viewBox',delta+' 0 400 330');spot.x=m.x+delta*m.height/330;world.set.update();};
   apply(0);actors.set(m.name,{actor,spot,host,track:m});
   actors.get(m.name).apply=apply;
 }
 return Object.freeze({...world,actors,install(tl,offset){
   for(const a of actors.values()){
     const clock={_f:0,get f(){return this._f},set f(v){this._f=v;a.apply(v);}};
     tl.fromTo(clock,{f:0},{f:1,duration:a.track.duration,ease:'none',lazy:false,immediateRender:false},offset+a.track.start);
   }
 }});
}
