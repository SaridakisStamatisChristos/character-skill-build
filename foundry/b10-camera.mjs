// Semantic camera vocabulary. Flat framing uses native shot() targets;
// world moves use bounded native createSet/look projection from B9.
import {canonical,cleanData,sha256} from './core.mjs';
const C10=(()=>{
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),finite=x=>typeof x==='number'&&Number.isFinite(x),unit=x=>finite(x)&&x>=0&&x<=1;
const shot=(role,kind,fill=.82)=>({role,kind,fill});
const wide=shot('none','wide',.82),full=shot('speaker','full',.75),medium=shot('speaker','chest',.78),close=shot('speaker','face',.72),reaction=shot('listener','face',.70),pair=shot('pair','chest',.78),pairFull=shot('pair','full',.78),group=shot('group','full',.8),animal=shot('animal','full',.72),animalFace=shot('animal','face',.69);
const F=(id,purpose,frames,transition='cut',guard='endpoints')=>({id,purpose,engine:'native_shot',frames,transition,guard});
const flat=[
 F('establishing','Introduce the entire setting',[wide]),
 F('solo_full','Show a performer’s complete body and gesture',[full]),
 F('speaker_medium','Frame a speaking performer from the chest up',[medium]),
 F('speaker_close','Isolate a speaker’s facial performance',[close]),
 F('listener_reaction','Cut to the listening performer’s reaction',[reaction]),
 F('two_shot_full','Show two actors and their body language',[pairFull]),
 F('two_shot_dialogue','Keep two conversing faces in a shared medium frame',[pair]),
 F('group_tableau','Frame the cast as an ensemble',[group]),
 F('animal_cutaway','Show the complete animal during an interruption',[animal]),
 F('animal_reaction','Show a pet’s facial reaction',[animalFace]),
 F('establish_to_medium','Introduce the setting, then settle on the speaker',[wide,medium],'smooth','endpoints'),
 F('medium_to_close','Move from speech gestures to facial emphasis',[medium,close],'smooth','endpoints'),
 F('close_to_establish','Pull away from a personal beat to reveal context',[close,wide],'smooth','endpoints'),
 F('speaker_listener_pan','Reframe from speaker to listener through a shared view',[close,pair,reaction],'smooth','endpoints'),
 F('pair_to_speaker','Focus on one person after shared dialogue',[pair,medium],'smooth','endpoints'),
 F('speaker_to_pair','Reveal the conversation partner from an isolated speaker',[medium,pair],'smooth','endpoints'),
 F('group_to_pair','Shift attention from ensemble to central pair',[group,pair],'smooth','endpoints'),
 F('pair_to_group','Reveal the rest of the cast after a dialogue beat',[pair,group],'smooth','endpoints'),
 F('animal_to_dialogue','Return from an animal cutaway to the human conversation',[animal,pair],'cut_sequence','all_keys'),
 F('reaction_montage','Editorial cuts between speaker, listener and animal reactions',[close,reaction,animalFace],'cut_sequence','all_keys')
];
const K=(x=0,yaw=0,pitch=6,zoom=1)=>({x,yaw,pitch,zoom});
const W=(id,purpose,frames,mode='keyframes')=>({id,purpose,engine:'native_set',frames,mode,transition:'smooth',guard:'all_sampled_safe_marks'});
const world=[
 W('lateral_reveal','Translate sideways to reveal architectural context',[K(-50),K(50)]),
 W('arc_reveal','Rotate the view around the staged actors to reveal depth',[K(0,-9),K(0,9)]),
 W('dolly_in','Move attention from wider context to the ensemble',[K(0,0,6,.72),K(0,0,6,1.08)]),
 W('dolly_out','Release emphasis and restore context',[K(0,0,6,1.08),K(0,0,6,.72)]),
 W('tilt_down','Shift attention downward toward floor-level action',[K(0,0,3,.9),K(0,0,10,.9)]),
 W('tilt_up','Shift attention upward toward a standing performer',[K(0,0,10,.9),K(0,0,3,.9)]),
 W('parallax_dolly','Translate while counter-rotating to retain the staged center',[K(-45,8,6,.9),K(45,-8,6,.9)]),
 W('dialogue_reframe','Widen between two focal marks before tightening again',[K(-48,0,6,1.04),K(0,0,6,.72),K(48,0,6,1.04)]),
 W('inspection_path','Inspect low objects, then raise and recenter for the actor',[K(-45,-8,10,.85),K(25,4,10,.85),K(0,0,3,1)]),
 W('follow_mark','Follow a measured walking performer within the approved stage range',[K(0,0,6,.85)],'track')
];
const entries=[...flat,...world].map(r=>({...r,subjectBounds:r.engine==='native_shot'?'native face/chest/full bounds; crop limited to native framing; required subjects must be visible at keys':'all principal actor heads and safe marks must stay in the B9 frame',caption:'fixed screen-space caption, not transformed by the shot',collision:r.engine==='native_shot'?'native avoid/subject bounds; no true rear view or 3D collision claim':'approved B9 bounded camera values; native billboard rendering; no physical camera through arbitrary geometry',parameters:{duration:{min:.15,max:12,default:1.5},progress:{min:0,max:1}},license:'MIT',status:'candidate'}));
const by=new Map(entries.map(e=>[e.id,e]));
const get=id=>{if(typeof id!=='string'||!by.has(id))throw Error('unknown camera preset');return cleanData(by.get(id));};
const catalog=()=>entries.map(e=>({...cleanData(e),digest:sha256(canonical(e))}));
const ease=t=>t*t*(3-2*t);
function segments(frames,t,cut=false){
 if(!unit(t))throw Error('invalid camera progress');
 if(frames.length===1)return [frames[0],frames[0],0];
 const q=t*(frames.length-1),i=Math.min(frames.length-2,Math.floor(q));
 return cut?[frames[Math.min(frames.length-1,Math.floor(t*frames.length))],frames[Math.min(frames.length-1,Math.floor(t*frames.length))],0]:[frames[i],frames[i+1],ease(q-i)];
}
const interpolate=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*t]));
function validateDuration(d){if(!finite(d)||d<.15||d>12)throw Error('invalid camera duration');return d;}
function worldPose(id,t,track=0){
 const e=get(id);if(e.engine!=='native_set'||!unit(t))throw Error('not a world camera or invalid progress');
 if(e.mode==='track'){
   if(!finite(track)||track<-55||track>55)throw Error('tracking target outside approved camera range');
   return {...e.frames[0],x:track};
 }
 const [a,b,f]=segments(e.frames,t);
 return interpolate(a,b,f);
}
function worldController(env,id,{duration=1.5,track}={}){
 const e=get(id);validateDuration(duration);
 if(e.engine!=='native_set'||typeof env?.look!=='function'||typeof env?.project!=='function')throw Error('B9 environment camera required');
 if(e.mode==='track'&&typeof track!=='function')throw Error('tracking target callback required');
 return Object.freeze({definition:e,duration,seek(f){const p=worldPose(id,f,e.mode==='track'?track(f):0);env.look(p);return p;}});
}
function flatController(runtime,frame,plane,cast,id,{duration=1.5}={}){
 const e=get(id);validateDuration(duration);
 if(e.engine!=='native_shot'||typeof runtime?.shot!=='function'||!frame?.contains(plane)||plane.parentElement!==frame||!frame.offsetWidth||!frame.offsetHeight||!cast||!Array.isArray(cast.group))throw Error('valid flat shot stage required');
 const rigs=cast.group;
 if(new Set(rigs).size!==rigs.length||rigs.some(r=>!r||typeof r.shotBox!=='function'||!plane.contains(r.host)))throw Error('invalid shot cast');
 const select=role=>role==='none'?[]:role==='group'?rigs:role==='pair'?[cast.speaker,cast.listener]:[cast[role]];
 const targets=e.frames.map(k=>{
   const subjects=select(k.role);if(subjects.some(r=>!rigs.includes(r)||r.s.mo<.5))throw Error('missing or hidden shot subject '+k.role);
   const tl=runtime.shot(plane,subjects,k.kind,{frame,fill:k.fill,duration:.001,ease:'none',avoid:rigs.filter(r=>!subjects.includes(r))});
   const target={...tl.data.target},actual=[...(tl.data.subjects||[])];tl.kill();
   if(!['x','y','scale'].every(n=>finite(target[n]))||target.scale<1||target.scale>8)throw Error('invalid native shot target');
   return {target,subjects:actual,role:k.role,kind:k.kind};
 });
 // The absolute pose uses native framing endpoints; interpolate only the
 // camera transform (not character geometry) so arbitrary seeks are pure.
 function seek(t){const [a,b,f]=segments(targets,t,e.transition==='cut_sequence'),v=interpolate(a.target,b.target,f);
   plane.style.transformOrigin='0 0';plane.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+v.scale+')';
   return v;
 }
 seek(0);
 return Object.freeze({definition:e,duration,targets,seek});
}
return Object.freeze({catalog,get,worldPose,worldController,flatController,validateDuration});
})();
export const cameraCatalog=C10.catalog;
export const getCameraPreset=C10.get;
export const worldCameraPose=C10.worldPose;
export const createWorldCamera=C10.worldController;
export const createFlatCamera=C10.flatController;
