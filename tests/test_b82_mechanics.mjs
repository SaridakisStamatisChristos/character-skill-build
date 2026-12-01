import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mechanicalPresets,mechanicalCatalog,validateMechanical,validateMechanicalAction,mechanicalPose,solveMechanicalJoint,renderMechanicalFrame} from '../foundry/b82-mechanics.mjs';
import {validateStage,stageWorld,stageLocal,stageOrder,transferAnchor,measureContact} from '../foundry/b83-stage.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const stored=JSON.parse(read('foundry/collections/b82-mechanics.json')),defs=mechanicalPresets(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test('catalog source, topology, strict selection and two independent families',()=>{
  assert.equal(stored.sourceDigest,createHash('sha256').update(read('foundry/b82-mechanics.mjs')).digest('hex'));
  assert.deepEqual(stored.presets,defs);assert.deepEqual(stored.profiles,mechanicalCatalog());
  assert.equal(new Set(stored.profiles.map(x=>x.locomotion)).size,2);
  assert.ok(stored.profiles.every(x=>!x.speech));
  const d=defs[0];
  for(const patch of [{id:'../bad'},{profile:'constructor'},{profileDigest:'0'.repeat(64)},{seed:Infinity},{schemaVersion:2},{palette:{...d.palette,shell:'url(evil)'}},{extra:1}])assert.throws(()=>validateMechanical({...d,...patch}));
  for(const [name,args] of [['speak',['hello']],['walk',[Infinity]],['walk',[101]],['walk',[0]],['reach',[{x:-1,y:20}]],['reach',[{x:1,y:2,z:3}]],['turn',['rear']],['mood',['unknown']],['idle',[]],['signal',[1]]])assert.throws(()=>validateMechanicalAction(name,args));
  assert.throws(()=>mechanicalPose(d,'reach',[{x:1,y:1}],1),/unreachable/);
  assert.throws(()=>mechanicalPose(d,'idle',[2],NaN),/progress/);
  assert.throws(()=>solveMechanicalJoint({x:0,y:0},{x:0,y:0},40,40,1,150),/unreachable/);
  assert.throws(()=>solveMechanicalJoint({x:0,y:0},{x:1,y:0},40,40,1,90),/flex/);
});
test('independent forward geometry oracle and deterministic reversed/random seek',()=>{
  let total=0,maxErr=0;
  for(const d of defs)for(const [name,args] of [['idle',[2]],['walk',[100]],['walk',[-100]],['turn',['left']],['mood',['alert']],['mood',['happy']],['mood',['curious']],['mood',['sleepy']],['signal',[]],['reach',[{x:259,y:d.profile==='service_automaton'?202:235}]]]){
    const snapshots=[];
    for(let i=0;i<=100;i++){
      const p=mechanicalPose(d,name,args,i/100);snapshots.push(p);
      for(const l of [...p.legs,p.arm]){
        // Independent Pythagorean length and dot-product bend-angle check.
        const u={x:l.root.x-l.joint.x,y:l.root.y-l.joint.y},v={x:l.end.x-l.joint.x,y:l.end.y-l.joint.y};
        maxErr=Math.max(maxErr,Math.abs(Math.hypot(u.x,u.y)-l.lengths[0]),Math.abs(Math.hypot(v.x,v.y)-l.lengths[1]));
        const flex=180-Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y)/(Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y)))))*180/Math.PI;
        assert.ok(Math.abs(flex-l.flex)<1e-8);assert.ok(flex<=(l===p.arm?150:125)+1e-8);
      }
      assert.doesNotMatch(renderMechanicalFrame(d,name,args,i/100),/NaN|undefined|Infinity|<script/);
      total++;
    }
    for(let i=100;i>=0;i--)assert.deepEqual(mechanicalPose(d,name,args,i/100),snapshots[i]);
    for(let i=0;i<=100;i++){const j=(i*37)%101;assert.deepEqual(mechanicalPose(d,name,args,j/100),snapshots[j]);}
    assert.notDeepEqual(renderMechanicalFrame(d,name,args,0),renderMechanicalFrame(d,name,args,.37),name+' visibly changes');
  }
  assert.ok(maxErr<1e-8);console.log(JSON.stringify({mechanicalFrames:total,maxLengthError:maxErr}));
});
test('walking support has zero sliding; tracks satisfy rolling arc; endpoints',()=>{
  for(const d of defs)for(const delta of [-100,-4,4,100]){
    let prior=null;for(let i=0;i<=400;i++){
      const p=mechanicalPose(d,'walk',[delta],i/400);
      if(p.legs.length){
        assert.ok(p.legs.some(l=>l.planted));
        for(const [j,l] of p.legs.entries()){
          if(l.planted){assert.equal(l.end.y+8,292);if(prior?.legs[j].planted)assert.ok(dist(l.end,prior.legs[j].end)<1e-9);}
          else assert.ok(l.end.y+8<=292);
        }
      }else assert.ok(Math.abs(p.wheel*14-(p.x-200))<1e-9);
      if(i===400)assert.ok(Math.abs(p.x-200-delta)<1e-9);
      prior=p;
    }
  }
});
const stage={schemaVersion:1,width:1200,height:500,floor:400,actors:[
  {id:'human',frame:{w:400,h:470,ground:428},left:10,scale:.8,depth:0},
  {id:'robot',frame:{w:400,h:330,ground:292},left:360,scale:.7,depth:2},
  {id:'animal',frame:{w:400,h:330,ground:292},left:650,scale:.6,depth:1}
]};
test('stage round-trip, floor, deterministic depth, cross-rig anchor transfer',()=>{
  assert.deepEqual(stageOrder(stage),['human','animal','robot']);
  for(const a of stage.actors){
    const p={x:123.4,y:234.5},world=stageWorld(stage,a.id,p),local=stageLocal(stage,a.id,world);
    assert.ok(dist(p,local)<1e-9);assert.ok(Math.abs(stageWorld(stage,a.id,{x:200,y:a.frame.ground}).y-stage.floor-a.depth)<1e-9);
  }
  const p={x:123,y:170},q=transferAnchor(stage,'animal',p,'robot');
  assert.ok(measureContact(stageWorld(stage,'animal',p),stageWorld(stage,'robot',q),1e-8).contact);
  assert.equal(measureContact({x:0,y:0},{x:1,y:0},.25).contact,false);
  for(const mutate of [s=>s.actors.push(s.actors[0]),s=>s.actors[0].left=1199,s=>s.actors[0].scale=0,s=>s.actors[0].depth=NaN,s=>s.floor=Infinity,s=>s.actors[0].frame.ground=999,s=>s.actors[0].script='evil']){const s=structuredClone(stage);mutate(s);assert.throws(()=>validateStage(s));}
  assert.throws(()=>stageWorld(stage,'missing',{x:0,y:0}),/unknown/);
  assert.throws(()=>measureContact({x:0,y:0},{x:1,y:0},99),/tolerance/);
});

test('continuous mechanical turn and fail-closed public rendering',()=>{
  for(const d of defs){
    let before=mechanicalPose(d,'turn',['left'],0);
    for(let i=1;i<=200;i++){
      const after=mechanicalPose(d,'turn',['left'],i/200);
      assert.ok(dist(before.arm.joint,after.arm.joint)<2,'elbow must not flip across turn midpoint');
      before=after;
    }
  }
  assert.throws(()=>solveMechanicalJoint({x:0,y:0},{x:30,y:0},40,40,1,NaN));
  const d=defs[0];
  assert.throws(()=>renderMechanicalFrame({...d,palette:{...d.palette,shell:'"><script>'}},'idle',[2],0));
  assert.throws(()=>renderMechanicalFrame(d,'reach',[{x:1,y:1}],1));
});
