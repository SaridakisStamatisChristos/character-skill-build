import test from 'node:test';
import assert from 'node:assert/strict';
import {mechanicalPresets,mechanicalPose} from '../foundry/b82-mechanics.mjs';
import {compileWorld,pinMechanical} from '../foundry/b117-world.mjs';
import {getEnvironment,selectEnvironment} from '../foundry/b9-catalog.mjs';
import {cameraCatalog} from '../foundry/b10-camera.mjs';
import {compileMechanicalSequence,sampleMechanicalSequence,pinWorldCamera,compileWorldCameraTrack,sampleWorldCameraTrack} from '../foundry/b119-choreography.mjs';
const definitions=mechanicalPresets(),steps=[
 {start:.2,duration:1,action:['walk',40]},
 {start:1.5,duration:1,action:['turn','left']},
 {start:2.5,duration:1,action:['walk',-20]},
 {start:3.8,duration:1,action:['signal']},
 {start:5,duration:1,action:['mood','happy']},
 {start:6,duration:1,action:['turn','right']}
];
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify({a,b,tol}));
function at(d,s,t){const r=sampleMechanicalSequence(s,t),p=mechanicalPose(d,r.action,r.args,r.f,r.context);return {p,x:r.offset+p.x-200,offset:r.offset};}
test('persistent locomotion, heading, wheel phase, gaps and absolute reverse/random seeking',()=>{
 for(const d of definitions){
   const s=compileMechanicalSequence(d,steps);
   assert.equal(s.end,7);assert.equal(s.min,0);assert.equal(s.max,40);
   near(at(d,s,0).x,0);near(at(d,s,1.3).x,40);near(at(d,s,2.5).x,40);near(at(d,s,3.5).x,20);near(at(d,s,7).x,20);
   near(at(d,s,2.5).p.turn,-1);near(at(d,s,5).p.turn,-1);near(at(d,s,7).p.turn,1);
   if(d.profile==='survey_rover')for(let i=0;i<=700;i++){const a=at(d,s,i/100);near(a.p.wheel*14,a.x);}
   const states=Array.from({length:701},(_,i)=>at(d,s,i/100));
   for(let i=700;i>=0;i--)assert.deepEqual(at(d,s,i/100),states[i]);
   for(let i=0;i<701;i++){const j=i*37%701;assert.deepEqual(at(d,s,j/100),states[j]);}
   // Independent geometry: foot/arm endpoints in common scene coordinates.
   // Crossing a track boundary must not reset locomotion or heading.
   const common=(a,v)=>[v.x+a.offset,v.y];
   for(const time of [1.2,1.5,2.5,3.5,3.8,4.8,5,6]){
     const before=at(d,s,time-.000001),after=at(d,s,time+.000001);
     for(const key of ['ground','head','gripper','dock']){
       const a=common(before,before.p.anchors[key]),b=common(after,after.p.anchors[key]);
       assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.001,'discontinuous '+key+' at '+time);
     }
   }
 }
});
test('reversible reach returns to exact rest and invalid tracks fail closed',()=>{
 for(const d of definitions){
   const target={x:259,y:d.profile==='service_automaton'?202:235};
   const s=compileMechanicalSequence(d,[{start:0,duration:2,action:['reach',target]},{start:2,duration:1,action:['idle',1]}]);
   assert.deepEqual(at(d,s,0).p.anchors.gripper,at(d,s,2).p.anchors.gripper);
   near(at(d,s,1).p.anchors.gripper.x,target.x);near(at(d,s,1).p.anchors.gripper.y,target.y);
   for(const bad of [[],[{start:0,duration:.1,action:['signal']}],[{start:0,duration:1,action:['idle',2]}],[{start:0,duration:1,action:['reach',{x:0,y:0}]}],[{start:.0001,duration:1,action:['signal']}],[{start:119.9,duration:1,action:['signal']}],[{start:0,duration:2,action:['signal']},{start:1,duration:1,action:['signal']}],Array.from({length:3},(_,i)=>({start:i,duration:1,action:['walk',100]}))])assert.throws(()=>compileMechanicalSequence(d,bad));
 }
});
test('all ten world cameras are digest pinned; follow target has a physical oracle',()=>{
 const d=definitions[0],sequence=compileMechanicalSequence(d,steps),a={name:'robot',ref:pinMechanical(d),height:200,sequence},env=getEnvironment('classroom');
 const all=cameraCatalog().filter(x=>x.engine==='native_set');
 assert.equal(all.length,10);
 for(const p of all){
   const raw=[{start:0,duration:7,preset:pinWorldCamera(p.id),...(p.mode==='track'?{target:'robot'}:{})}],track=compileWorldCameraTrack(env,raw,[a]);
   for(let i=0;i<=70;i++){const x=sampleWorldCameraTrack(track,i/10,[a]);if(p.mode==='track')near(x.x,at(d,sequence,i/10).x*200/330);assert.ok(x.x>=-55&&x.x<=55&&x.zoom>=.68&&x.zoom<=1.08);}
   assert.deepEqual(sampleWorldCameraTrack(track,1,[a]),sampleWorldCameraTrack(track,1,[a]));
 }
 const raw={start:0,duration:2,preset:pinWorldCamera('follow_mark'),target:'robot'};
 for(const v of [[{...raw,target:'missing'}],[{...raw,preset:{...raw.preset,digest:'0'.repeat(64)}}],[raw,{...raw,start:1}], [{...raw,start:119,duration:2}],[{start:0,duration:1,preset:{id:'speaker_close',digest:'0'.repeat(64)}}]])assert.throws(()=>compileWorldCameraTrack(env,v,[a]));
 const far={...a,sequence:compileMechanicalSequence(d,[{start:0,duration:1,action:['walk',100]}])};
 assert.throws(()=>compileWorldCameraTrack(env,[raw],[far]));
});
test('compiler preserves legacy inputs and rejects malformed new contracts',()=>{
 const q={environment:selectEnvironment({id:'classroom'}),width:1920,height:1080,mechanical:[{name:'robot',ref:pinMechanical(definitions[0]),mark:'partner',height:200,steps}],cameraTrack:[{start:0,duration:7,preset:pinWorldCamera('follow_mark'),target:'robot'}]};
 const a=compileWorld(q);assert.deepEqual(a,compileWorld(q));new Function(a.loader);
 assert.equal(a.mechanical[0].sequence.end,7);
 for(const mutate of [s=>s.cameraTrack=null,s=>s.mechanical[0].steps[0].action=['walk',Infinity],s=>s.mechanical[0].duration=1,s=>s.mechanical[0].ref.digest='0'.repeat(64),s=>s.cameraTrack[0].target='other',s=>s.mechanical[0].height=NaN]){const v=structuredClone(q);mutate(v);assert.throws(()=>compileWorld(v));}
});
