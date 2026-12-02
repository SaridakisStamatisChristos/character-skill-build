// Trusted mechanical geometry; a separate, seekable planar rig, not a human/pet alias.
import {canonical,cleanData,sha256} from './core.mjs';
const M82=(()=>{
  const spec={
    service_automaton:{label:'Articulated service automaton',motion:'alternating_support',segments:[48,48],arm:[47,47],hipY:205,ankleY:284,footWidth:23,footHeight:8,body:[48,54],head:[43,35],wheelRadius:0},
    survey_rover:{label:'Tracked survey rover',motion:'continuous_track',segments:[],arm:[43,43],hipY:238,ankleY:284,footWidth:0,footHeight:0,body:[60,42],head:[37,32],wheelRadius:14}
  };
  const presets=[
    {id:'ace_b82_atlas',name:'Atlas',profile:'service_automaton',palette:{shell:'#8499a8',trim:'#405566',light:'#e5b55d',ink:'#263b48'},seed:8201},
    {id:'ace_b82_beacon',name:'Beacon',profile:'survey_rover',palette:{shell:'#b49a65',trim:'#5a625b',light:'#70c6bd',ink:'#34443f'},seed:8202}
  ];
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),finite=x=>typeof x==='number'&&Number.isFinite(x);
  const within=(x,lo,hi)=>finite(x)&&x>=lo&&x<=hi;
  const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===ks.slice().sort().join(',');
  const get=id=>{if(typeof id!=='string'||!own(spec,id))throw Error('unknown mechanical profile');return spec[id]};
  const digest=id=>sha256(canonical({id,spec:get(id)}));
  const clone=cleanData;
  function validate(input){
    const d=clone(input);
    if(!exact(d,['schemaVersion','id','name','profile','profileDigest','palette','seed','provenance'])||d.schemaVersion!==1||typeof d.id!=='string'||!/^ace_b82_[a-z][a-z0-9_]{0,40}$/.test(d.id)||typeof d.name!=='string'||!/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,79}$/u.test(d.name)||!Number.isInteger(d.seed)||!within(d.seed,0,4294967295)||d.profileDigest!==digest(d.profile))throw Error('invalid mechanical definition');
    if(!exact(d.palette,['shell','trim','light','ink'])||Object.values(d.palette).some(v=>typeof v!=='string'||!/^#[0-9a-f]{6}$/.test(v)))throw Error('invalid mechanical palette');
    if(!exact(d.provenance,['license','author','source'])||d.provenance.license!=='MIT'||Object.values(d.provenance).some(x=>typeof x!=='string'||!x.trim()))throw Error('invalid provenance');return d;
  }
  function definitions(){return presets.map(d=>validate({...d,schemaVersion:1,profileDigest:digest(d.profile),provenance:{license:'MIT',author:'Aether Character Foundry',source:'Original trusted mechanical SVG rig'}}));}
  function catalog(){return Object.keys(spec).map(id=>{const s=spec[id];return {id,label:s.label,profileDigest:digest(id),skeleton:'mechanical_'+s.motion,locomotion:s.motion,limbs:s.segments.length?{legs:2,legSegments:2,armSegments:2}:{tracks:2,armSegments:2},jointLimits:{legFlex:[0,125],armFlex:[0,150]},frame:{w:400,h:330,ground:292},actions:['idle','walk','turn','mood','signal','reach'],anchors:['gripper','head','ground','dock'],speech:false,license:'MIT',status:'candidate'};});}
  const pt=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
  function point(p,label){if(!exact(p,['x','y'])||!finite(p.x)||!finite(p.y))throw Error('invalid '+label);return p}
  function solve(a,b,l1,l2,bend,maxFlex){
    point(a,'joint origin');point(b,'joint endpoint');
    const d=dist(a,b);
    if(!within(l1,1,100)||!within(l2,1,100)||![-1,1].includes(bend)||!within(maxFlex,0,180)||d<Math.abs(l1-l2)+1e-6||d>l1+l2-1e-6)throw Error('unreachable mechanical joint');
    const cos=(l1*l1+l2*l2-d*d)/(2*l1*l2),flex=180-Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI;
    if(flex>maxFlex+1e-9)throw Error('mechanical joint flex limit');
    const along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along)),ux=(b.x-a.x)/d,uy=(b.y-a.y)/d;
    return {root:a,joint:pt(a.x+along*ux-bend*h*uy,a.y+along*uy+bend*h*ux),end:b,flex,lengths:[l1,l2]};
  }
  const actionDefaults={idle:[2],walk:[80],turn:['left'],mood:['alert'],signal:[],reach:[{x:259,y:202}]};
  function validateAction(name,args){
    if(!own(actionDefaults,name)||!Array.isArray(args))throw Error('unsupported mechanical action');
    const a=clone(args);
    if(name==='idle'&&(a.length!==1||!within(a[0],.5,8)))throw Error('idle seconds');
    if(name==='walk'&&(a.length!==1||!within(a[0],-100,100)||Math.abs(a[0])<4))throw Error('walk distance');
    if(name==='turn'&&(a.length!==1||!['left','right'].includes(a[0])))throw Error('turn direction');
    if(name==='mood'&&(a.length!==1||!['alert','happy','curious','sleepy'].includes(a[0])))throw Error('mood');
    if(name==='signal'&&a.length)throw Error('signal arguments');
    if(name==='reach'){if(a.length!==1)throw Error('reach arguments');point(a[0],'target');if(!within(a[0].x,0,400)||!within(a[0].y,0,292))throw Error('target outside mechanical frame');}
    return [name,...a];
  }
  function pose(input,name,args,f,context){
    const d=validate(input),s=get(d.profile),a=validateAction(name,args);
    if(!within(f,0,1))throw Error('invalid progress');
    const advanced=context!==undefined;
    if(advanced&&(!exact(context,['heading','wheel','returnReach'])||![-1,1].includes(context.heading)||!within(context.wheel,-1000,1000)||typeof context.returnReach!=='boolean'))throw Error('invalid mechanical pose context');
    const isLegged=!!s.segments.length,env=advanced&&(f===0||f===1)?0:Math.sin(Math.PI*f),movement=name==='walk'?a[1]:0;
    const heading=advanced?context.heading:1,phase=advanced?context.wheel:0;
    let x=200,feet=[],wheel=phase,turn=heading;
    if(isLegged){
      const step=movement/2,t=f*4;
      for(let leg=0;leg<2;leg++){
        let dx=0,lift=0,planted=true;
        for(let i=leg;i<4;i+=2){
          const q=Math.max(0,Math.min(1,t-i));
          dx+=step*smooth(q);
          if(q>0&&q<1&&movement!==0){lift=10*Math.sin(Math.PI*q);planted=false;}
        }
        feet.push({point:pt(200+(leg?16:-16)+dx,s.ankleY-lift),planted});
      }
      x=(feet[0].point.x+feet[1].point.x)/2;
    }else{x+=movement*f;wheel=phase+movement*f/s.wheelRadius;}
    if(name==='turn')turn=mix(heading,a[1]==='left'?-1:1,smooth(f));
    const hipY=s.hipY,body=pt(x,hipY-30),head=pt(x+turn*5,body.y-47);
    const legs=isLegged?feet.map((v,i)=>({...solve(pt(x+(i?10:-10),hipY),v.point,...s.segments,i?1:-1,125),planted:v.planted})): [];
    const shoulder=pt(x+turn*23,body.y-9),rest=pt(x+turn*40,body.y+47);
    let target=rest;
    if(name==='reach'){const q=advanced&&context.returnReach?smooth(1-Math.abs(2*f-1)):smooth(f);target=pt(mix(rest.x,a[1].x,q),mix(rest.y,a[1].y,q));}
    if(name==='signal')target=pt(rest.x+turn*24*env,rest.y-79*env);
    const arm=solve(shoulder,target,...s.arm,1,150);
    const mood=name==='mood'&&(!advanced||env!==0)?a[1]:'neutral',level=name==='mood'?env:0;
    const anchors={gripper:arm.end,head,ground:pt(x,292),dock:pt(x,body.y+13)};
    return {profile:d.profile,x,body,head,turn,legs,arm,wheel,anchors,mood,level,blink:name==='idle'&&(!advanced||f!==0&&f!==1)?Math.pow(Math.sin(Math.PI*f*3),24):0};
  }
  const line=(a,b,c,w)=>'<line x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
  const circle=(a,r,c)=>'<circle cx="'+a.x+'" cy="'+a.y+'" r="'+r+'" fill="'+c+'"/>';
  const rect=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
  function draw(d,p){
    const s=get(d.profile),c=d.palette,parts=[];
    const b=p.body,h=p.head;
    if(p.legs.length)for(const [legIndex,leg] of p.legs.entries()){
      parts.push(line(leg.root,leg.joint,c.ink,13),line(leg.root,leg.joint,c.shell,9),line(leg.joint,leg.end,c.ink,12),line(leg.joint,leg.end,c.trim,8),circle(leg.joint,7,c.ink),circle(leg.joint,3.8,c.light),rect(leg.end.x-s.footWidth/2,leg.end.y,s.footWidth,s.footHeight,2,c.ink).replace('<rect ','<rect data-foot="'+legIndex+'" '));
    }else{
      parts.push(rect(p.x-43,250,86,42,19,c.ink).replace('<rect ','<rect data-track="base" '),rect(p.x-37,255,74,32,14,c.trim));
      for(const dx of [-24,0,24]){
        const v=pt(p.x+dx,278);parts.push(circle(v,s.wheelRadius,c.shell),circle(v,10,c.ink));
        for(let j=0;j<3;j++){const angle=p.wheel+j*Math.PI*2/3;parts.push(line(v,pt(v.x+8*Math.cos(angle),v.y+8*Math.sin(angle)),c.light,2));}
      }
      // Track belt translation is the wheel's arc length; tread markings wrap around the belt.
      for(let j=0;j<9;j++){const q=((j*9+p.wheel*s.wheelRadius)%81+81)%81;parts.push(rect(p.x-40+q,286,3,5,1,c.shell));}
    }
    parts.push(rect(b.x-s.body[0]/2-2,b.y-s.body[1]/2-2,s.body[0]+4,s.body[1]+4,10,c.ink),rect(b.x-s.body[0]/2,b.y-s.body[1]/2,s.body[0],s.body[1],8,c.shell),rect(b.x-14,b.y-8,28,21,4,c.trim));
    for(let i=0;i<3;i++)parts.push(rect(b.x-10+i*8,b.y-3,5,11,1,c.light));
    parts.push(line(pt(b.x,b.y-20),pt(h.x,h.y+10),c.ink,13),rect(h.x-s.head[0]/2-2,h.y-s.head[1]/2-2,s.head[0]+4,s.head[1]+4,8,c.ink),rect(h.x-s.head[0]/2,h.y-s.head[1]/2,s.head[0],s.head[1],6,c.shell));
    const visorX=h.x-16+p.turn*4,eyeH=Math.max(2,7*(1-p.blink)*(p.mood==='sleepy'?1-.65*p.level:1));
    parts.push(rect(visorX,h.y-8,32,18,4,c.ink),rect(visorX+5,h.y-4,7,eyeH,2,c.light),rect(visorX+20,h.y-4,7,eyeH,2,c.light));
    const antenna=pt(h.x+9,h.y-28-(p.mood==='alert'?8*p.level:0));
    parts.push(line(pt(h.x+9,h.y-15),antenna,c.trim,3),circle(antenna,4,c.light));
    if(p.mood==='happy')parts.push('<path d="M '+(h.x-7)+' '+(h.y+3)+' q 7 '+(8*p.level)+' 14 0" fill="none" stroke="'+c.light+'" stroke-width="2"/>');
    if(p.mood==='curious')parts.push(circle(pt(h.x-7,h.y-2),3+2*p.level,c.light));
    const a=p.arm;parts.push(line(a.root,a.joint,c.ink,13),line(a.root,a.joint,c.shell,8),line(a.joint,a.end,c.ink,11),line(a.joint,a.end,c.trim,7),circle(a.root,8,c.ink),circle(a.joint,7,c.ink),circle(a.joint,3,c.light),circle(a.end,6,c.ink).replace('<circle ','<circle data-gripper="center" '),line(pt(a.end.x-4,a.end.y-3),pt(a.end.x-9,a.end.y+2),c.shell,4),line(pt(a.end.x+4,a.end.y-3),pt(a.end.x+9,a.end.y+2),c.shell,4));
    for(const [name,v] of Object.entries(p.anchors))parts.push('<circle data-anchor="'+name+'" cx="'+v.x+'" cy="'+v.y+'" r="0.5" fill="none" opacity="0"/>');
    return parts.join('');
  }
  function create(host,input){
    const d=validate(input);if(!host||!host.ownerDocument||typeof host.querySelector!=='function')throw Error('DOM host required');
    const svg=host.ownerDocument.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 400 330');svg.setAttribute('width','100%');svg.setAttribute('height','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label',d.name);host.replaceChildren(svg);
    let current=pose(d,'idle',[2],0);
    function seek(name,args,f,context){const next=pose(d,name,args,f,context);svg.innerHTML=draw(d,next);current=next;return clone(next);}
    seek('idle',[2],0);
    return Object.freeze({definition:clone(d),svg,seek,pose:()=>clone(current),anchor:name=>{if(!own(current.anchors,name))throw Error('unknown mechanical anchor');return clone(current.anchors[name]);},fingerprint:sha256(canonical({profile:d.profileDigest,palette:d.palette}))});
  }
  const render=(input,name,args,f)=>{const d=validate(input);return draw(d,pose(d,name,args,f));};
  return Object.freeze({definitions,catalog,validate,validateAction,pose,create,solve,render});
})();
export const mechanicalPresets=M82.definitions;
export const mechanicalCatalog=M82.catalog;
export const validateMechanical=M82.validate;
export const validateMechanicalAction=M82.validateAction;
export const mechanicalPose=M82.pose;
export const createMechanicalActor=M82.create;
export const solveMechanicalJoint=M82.solve;
export const renderMechanicalFrame=M82.render;
