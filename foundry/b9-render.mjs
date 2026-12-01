// Native set3d composition adapter: no replacement camera, actor or lighting engine.
import {getEnvironment,getEnvironmentProp,validateEnvironmentSelection,environmentCamera} from './b9-catalog.mjs';
const R9=(()=>{
const rect=(x,y,w,h,f,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>';
const line=(x,y,x2,y2,f,w=2)=>'<path d="M '+x+' '+y+' L '+x2+' '+y2+'" fill="none" stroke="'+f+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const circle=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>';
const path=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>';
function propSvg(id){
 const p=getEnvironmentProp(id),[c,d,a]=p.palette,w=p.w,h=p.h;
 // Normalized art is mapped into a tight local world-size viewBox; every base reaches y=h.
 let g='';
 const R=(x,y,W,H,f,r=0)=>rect(x,y,W,H,f,r),L=(x,y,X,Y,f=d,n=2)=>line(x,y,X,Y,f,n);
 switch(p.kind){
 case 'bench':
   g=R(5,13,90,43,c,4)+R(7,58,86,9,a,2)+R(8,66,8,34,d)+R(84,66,8,34,d);
   for(let y=21;y<=45;y+=12)g+=L(9,y,91,y,d,2);
   g+=R(4,49,92,9,d,3)+R(5,46,90,8,a,2);break;
 case 'desk':
   g=R(4,17,92,10,a,3)+R(8,27,84,38,c,2)+R(9,65,8,35,d)+R(82,65,8,35,d);
   for(const x of [13,53])g+=R(x,31,34,28,d,2)+R(x+2,33,30,24,c,2)+L(x+12,45,x+22,45,a,3);break;
 case 'shelf':
   g=R(3,0,94,100,d,3)+R(8,4,84,92,c);
   for(let y=5;y<80;y+=24){for(let i=0;i<9;i++){let H=11+((i*7+y)%10);g+=R(11+i*8,y+20-H,5,H,[a,'#7d8f81','#8f5557','#b8a8a0'][i%4],1);}g+=R(7,Math.min(y+20,96),86,4,d);}g+=R(4,96,92,4,a);break;
 case 'kiosk':
   g=R(10,15,80,85,d,3)+R(15,28,70,65,c)+R(21,37,58,36,'#e1d8bd')+R(13,73,74,8,a);
   for(let i=0;i<6;i++)g+=R(24+i*9,45-(i%2)*3,7,23,i%2?d:'#f1e7d4');
   g+=path('M 3 12 H 97 L 87 28 H 13 Z',a);
   for(let i=0;i<5;i++)g+=path('M '+(7+i*19)+' 12 h 9 l -2 16 h -7 Z',c);break;
 case 'counter':
   g=R(5,25,90,75,d,4)+R(9,30,82,66,c)+R(0,20,100,10,a,3)+R(13,2,74,18,'#d7e5df',3);
   for(const x of [22,42,62,82])g+=path('M '+(x-8)+' 16 q 8 -20 16 0 Z','#cc935b');
   for(let x=14;x<90;x+=15)g+=L(x,36,x,93,d,1);break;
 case 'planter':
   g=R(10,57,80,43,a,4)+R(4,53,92,12,d,3)+R(20,66,60,25,c,2);
   for(let i=0;i<9;i++){let x=10+i*10,y=20+(i*13)%26;g+=L(50,56,x,y,d,3)+path('M '+x+' '+y+' q -13 -14 -7 -18 q 18 2 7 18 Z',i%2?c:'#8eac79');}break;
 case 'lab':
   g=R(5,23,90,8,a,2)+R(9,31,82,37,c,2)+R(10,68,8,32,d)+R(82,68,8,32,d)+R(13,37,32,26,d,2)+R(53,37,32,26,d,2);
   for(let x=18;x<80;x+=17)g+=R(x,2,11,21,iColor(x),2)+R(x+2,8,7,13,a,1);
   g+=L(8,70,92,70,d,4);break;
 case 'rack':
   g=R(5,0,90,100,d,2)+R(10,3,80,89,c);
   for(let y=9;y<80;y+=17)for(let x=16;x<88;x+=16)g+=circle(x,y,1.3,d);
   for(let i=0;i<5;i++){const x=17+i*16;g+=L(x,17,x+5,57,a,4)+circle(x+5,59,5,d)+R(x-4,10,9,13,d,2);}
   g+=R(9,74,82,9,a)+R(9,92,82,8,d);break;
 case 'column':
   g=R(10,0,80,8,a)+R(18,8,64,7,d)+R(23,15,54,76,c)+R(15,91,70,5,d)+R(6,96,88,4,a);
   for(let x=30;x<76;x+=9)g+=L(x,16,x,90,d,2);break;
 case 'console':
   g=path('M 18 30 L 82 30 L 96 100 H 4 Z',d)+path('M 11 0 H 89 L 96 31 H 4 Z',c)+R(16,6,68,17,d,4);
   g+=path('M 21 19 L 32 12 L 46 16 L 59 9 L 77 17 L 77 19 Z',a);
   for(let i=0;i<5;i++)g+=R(17+i*14,40,9,5,a,2);
   g+=R(28,57,44,32,c,6)+R(39,65,22,17,d,3);break;
 case 'lantern':
   g=R(36,38,28,56,d,3)+R(12,93,76,7,d,2)+path('M 13 0 H 87 L 76 41 H 24 Z',c)+path('M 24 6 H 76 L 68 35 H 32 Z',a);
   g+=L(36,7,42,34,d,4)+L(64,7,58,34,d,4);break;
 case 'chest':
   g=R(4,15,92,85,d,5)+R(8,25,84,68,c,3)+R(2,0,96,30,a,5);
   for(const x of [12,54])g+=R(x,39,34,42,d,3)+R(x+4,43,26,34,c,2);
   g+=R(44,23,12,17,d,2)+circle(50,34,2,a);break;
 default:throw Error('unknown prop drawing');
 }
 function iColor(x){return x%2?d:'#ccd9d6'}
 // Inner normalized geometry only. Public data never enters markup unvalidated.
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="100%" height="100%" role="img" aria-label="'+p.label+'"><g transform="scale('+(w/100)+' '+(h/100)+')">'+g+'</g></svg>';
}
function floorPaint(s){
 const c=s.floor;
 if(s.pattern==='wood')return 'background:repeating-linear-gradient(90deg,transparent 0 84px,#66574633 85px 87px),repeating-linear-gradient(0deg,transparent 0 175px,#66574633 176px 178px),'+c;
 if(s.pattern==='paving')return 'background:repeating-linear-gradient(90deg,transparent 0 105px,#53625944 106px 109px),repeating-linear-gradient(0deg,transparent 0 70px,#53625944 71px 74px),'+c;
 if(s.pattern==='grid')return 'background:repeating-linear-gradient(90deg,transparent 0 115px,#364b5c55 116px 119px),repeating-linear-gradient(0deg,transparent 0 115px,#364b5c55 116px 119px),'+c;
 return 'background:repeating-linear-gradient(90deg,transparent 0 95px,#6a6b6944 96px 98px),repeating-linear-gradient(0deg,transparent 0 95px,#6a6b6944 96px 98px),'+c;
}
function panelPaint(p){
 let g=rect(0,0,100,100,p.color,1);
 switch(p.motif){
 case 'window':g+=rect(3,3,94,94,'#e4ded0')+rect(7,7,86,86,'#9bbdc5')+path('M 7 67 Q 27 47 45 67 Q 67 34 93 66 V 93 H 7 Z','#72927e')+rect(47,4,5,92,'#e4ded0')+rect(4,48,92,5,'#e4ded0');break;
 case 'art':g+=rect(4,4,92,92,'#e8d7ba')+circle(69,26,12,'#d2a260')+path('M 8 83 L 35 33 L 53 67 L 72 43 L 92 83 Z','#637e73');break;
 case 'board':g+=rect(2,3,96,94,'#344f49')+line(9,25,50,25,'#dbe6ca',2)+line(9,42,64,42,'#dbe6ca',2)+line(9,59,36,59,'#dbe6ca',2)+path('M 73 70 L 86 31 L 95 70 Z','#aac5a1');break;
 case 'chart':g+=rect(4,4,92,92,'#e8dfc7');for(let i=0;i<5;i++)g+=rect(12+i*16,80-((i*17+12)%60),10,(i*17+12)%60,'#648b83');break;
 case 'menu':g+=rect(4,4,92,92,'#314b45');for(let i=0;i<4;i++){g+=line(10,20+i*20,60,20+i*20,'#e6d8b8',2)+line(75,20+i*20,89,20+i*20,'#e6d8b8',2);}break;
 case 'arch':g+=path('M 14 100 V 38 Q 50 -11 86 38 V 100 Z','#777d73')+path('M 21 100 V 40 Q 50 0 79 40 V 100 Z','#b8c2ac');break;
 case 'facade':g+=rect(0,0,100,7,'#e3d1ba');for(const x of [12,42,72])for(const y of [17,49])g+=rect(x,y,17,22,'#647b7e',1)+rect(x+7,y,2,22,'#e3d1ba');g+=rect(41,76,18,24,'#69554b');break;
 case 'trees':g='';for(let i=0;i<5;i++){let x=9+i*21,y=22+(i*11)%22;g+=rect(x-2,y,4,100-y,'#8b8064')+circle(x,y,15,p.color)+circle(x+5,y-7,11,'#8ca986');}break;
 case 'display':g+=rect(2,3,96,94,'#243b4c')+path('M 7 73 L 23 50 L 39 61 L 55 27 L 69 44 L 92 17 L 92 80 H 7 Z','#4b8790')+line(7,80,93,80,'#8ed0c8',1);for(let i=0;i<6;i++)g+=circle(10+i*15,10,1.6,'#a4d8c8');break;
 case 'pegboard':for(let x=7;x<100;x+=12)for(let y=8;y<100;y+=14)g+=circle(x,y,1.5,'#55483f');for(let i=0;i<4;i++)g+=line(15+i*22,20,20+i*22,70,'#4e585c',4);break;
 case 'trim':g+=rect(0,10,100,12,'#e1c8a9')+rect(0,75,100,12,'#7d6a56');break;
 default:throw Error('unsupported panel motif');
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">'+g+'</svg>';
 return 'background-image:url("data:image/svg+xml,'+encodeURIComponent(svg)+'");background-size:100% 100%;background-repeat:no-repeat';
}
function create(view,runtime,selection){
 const selected=validateEnvironmentSelection(selection),s=getEnvironment(selected.id);
 if(!view?.ownerDocument||!runtime||typeof runtime.createSet!=='function'||typeof runtime.createProp!=='function')throw Error('native set runtime required');
 const doc=view.ownerDocument,props=new Map();
 view.style.background=s.sky;view.style.overflow='hidden';
 // The native projection is scaled to the actual frame width, preserving the
 // same world framing in portrait. No custom perspective implementation.
 const scale=view.clientWidth/(selected.aspect==='9:16'?540:960);if(!Number.isFinite(scale)||scale<=0)throw Error('visible sized viewport required');
 const baseZoom=selected.aspect==='9:16'?.58:.84;
 const cam=patch=>{const c=environmentCamera(s,patch);return {...c,y:selected.aspect==='9:16'?190:c.y,zoom:c.zoom*baseZoom*scale};};
 const set=runtime.createSet(view,{camera:cam({})});
 set.floor({x:s.bounds.x,z:s.bounds.z,y:0,style:floorPaint(s)});
 if(s.indoors){
   set.wall({from:[-1100,-1050],to:[1100,-1050],height:620,style:s.wall});
   set.wall({from:[1100,-1050],to:[1100,250],height:620,style:s.wall});
   set.wall({from:[-1100,250],to:[-1100,-1050],height:620,style:s.wall});
 }
 for(const p of s.panels)set.panel({at:[p.x,p.y,-1048],size:[p.w,p.h],style:panelPaint(p)});
 function placeProp(id,profileId,x,z){
   if(typeof id!=='string'||!/^[a-z][a-z0-9_]{0,60}$/.test(id)||props.has(id)||!Number.isFinite(x)||!Number.isFinite(z))throw Error('invalid or duplicate prop placement');
   const p=getEnvironmentProp(profileId);
   if(x-p.w/2<s.bounds.x[0]||x+p.w/2>s.bounds.x[1]||z-p.depth/2<s.bounds.z[0]||z+p.depth/2>s.bounds.z[1])throw Error('prop placement outside environment bounds');
   const o={id,prop:profileId,x,z},host=doc.createElement('div');host.dataset.b9Prop=o.id;
   Object.assign(host.style,{width:p.w+'px',height:p.h+'px',aspectRatio:p.w+'/'+p.h});host.innerHTML=propSvg(p.id);
   view.append(host);const spot=set.stand(host,{x:o.x,z:o.z,y:0,height:p.h,ground:1,shadow:true});
   const placed={host,spot,profile:p,anchor:[o.x+p.anchor[0],p.anchor[1],o.z+p.anchor[2]]};
   props.set(o.id,placed);return placed;
 }
 for(const o of s.objects)placeProp(o.id,o.prop,o.x,o.z);
 // Native lighting and native 3D foreground occluder. Lighting variants never
 // alter the logical identity or geometry of the environment.
 set.light({mood:selected.lighting,lamps:s.indoors?[{name:'key',x:0,y:510,z:-590,color:'#ffe0b0',range:1100,power:.65}]:[],grain:false,clouds:false,lens:true});
 set.update();
 const getMark=id=>{const m=s.marks.find(m=>m.id===id);if(!m)throw Error('unknown actor mark');return {...m,y:0};};
 return Object.freeze({set,selection:selected,definition:s,props,placeProp,mark:getMark,camera:cam,look(p){set.look(cam(p));return set.camera;},project(p){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error('invalid world point');return set.project(...p);}});
}
return Object.freeze({propSvg,create});
})();
export const renderEnvironmentProp=R9.propSvg;
export const createEnvironmentSet=R9.create;
