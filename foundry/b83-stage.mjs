// Planar offline mixed-cast stage; coordinates are CSS pixels, y grows downward.
import {cleanData} from './core.mjs';
const S83=(()=>{
  const finite=x=>typeof x==='number'&&Number.isFinite(x);
  const bound=(x,min,max)=>finite(x)&&x>=min&&x<=max;
  const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===ks.slice().sort().join(',');
  function point(p){if(!exact(p,['x','y'])||!finite(p.x)||!finite(p.y))throw Error('invalid stage point');return p;}
  function validateStage(input){
    const s=cleanData(input);
    if(!exact(s,['schemaVersion','width','height','floor','actors'])||s.schemaVersion!==1||!bound(s.width,640,2400)||!bound(s.height,360,1440)||!bound(s.floor,100,s.height-12)||!Array.isArray(s.actors)||!s.actors.length||s.actors.length>12)throw Error('invalid stage');
    const ids=new Set();
    for(const a of s.actors){
      if(!exact(a,['id','frame','left','scale','depth'])||typeof a.id!=='string'||!/^[a-z][a-z0-9_]{0,60}$/.test(a.id)||ids.has(a.id)||!exact(a.frame,['w','h','ground'])||!bound(a.frame.w,1,1000)||!bound(a.frame.h,1,1000)||!bound(a.frame.ground,1,a.frame.h)||!bound(a.left,0,s.width)||!bound(a.scale,.2,2)||!bound(a.depth,-20,20))throw Error('invalid actor placement');
      ids.add(a.id);const top=s.floor+a.depth-a.frame.ground*a.scale;
      if(top<0||top+a.frame.h*a.scale>s.height||a.left+a.frame.w*a.scale>s.width)throw Error('actor frame outside stage: '+a.id);
    }
    return s;
  }
  function transform(s,id){
    const a=validateStage(s).actors.find(a=>a.id===id);if(!a)throw Error('unknown stage actor');
    return {left:a.left,top:s.floor+a.depth-a.frame.ground*a.scale,scale:a.scale,width:a.frame.w*a.scale,height:a.frame.h*a.scale};
  }
  const toWorld=(s,id,p)=>{point(p);const t=transform(s,id);return {x:t.left+p.x*t.scale,y:t.top+p.y*t.scale};};
  const toLocal=(s,id,p)=>{point(p);const t=transform(s,id);return {x:(p.x-t.left)/t.scale,y:(p.y-t.top)/t.scale};};
  function order(s){return validateStage(s).actors.sort((a,b)=>a.depth-b.depth||(a.id<b.id?-1:a.id>b.id?1:0)).map(a=>a.id);}
  function place(stage,config,hosts){
    const s=validateStage(config);
    if(!stage?.style||!hosts||Object.keys(hosts).sort().join(',')!==s.actors.map(x=>x.id).sort().join(','))throw Error('stage hosts must match actor IDs');
    // Validate before touching DOM. Hosts must be unique direct stage children.
    const all=Object.values(hosts);if(new Set(all).size!==all.length||all.some(h=>!h?.style||h.parentElement!==stage))throw Error('invalid stage hosts');
    Object.assign(stage.style,{position:'relative',width:s.width+'px',height:s.height+'px',overflow:'hidden'});
    order(s).forEach((id,i)=>{const t=transform(s,id);Object.assign(hosts[id].style,{position:'absolute',left:t.left+'px',top:t.top+'px',width:t.width+'px',height:t.height+'px',zIndex:String(i+1)});});
    return s;
  }
  function anchorToAnchor(s,sourceId,sourceLocal,targetId){
    return toLocal(s,targetId,toWorld(s,sourceId,sourceLocal));
  }
  function contact(a,b,tolerance=.25){point(a);point(b);if(!bound(tolerance,0,2))throw Error('invalid contact tolerance');const gap=Math.hypot(a.x-b.x,a.y-b.y);return {gap,contact:gap<=tolerance};}
  return Object.freeze({validateStage,transform,toWorld,toLocal,order,place,anchorToAnchor,contact});
})();
export const validateStage=S83.validateStage;
export const stageTransform=S83.transform;
export const stageWorld=S83.toWorld;
export const stageLocal=S83.toLocal;
export const stageOrder=S83.order;
export const placeStage=S83.place;
export const transferAnchor=S83.anchorToAnchor;
export const measureContact=S83.contact;
