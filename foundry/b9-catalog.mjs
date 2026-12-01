// Trusted, original curated composition profiles. Imported data is logical IDs only.
import {canonical,cleanData,sha256} from './core.mjs';
const B9=(()=>{
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),finite=x=>typeof x==='number'&&Number.isFinite(x),range=(x,a,b)=>finite(x)&&x>=a&&x<=b,exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k.slice().sort().join(','),hex=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s);
const P=(id,label,kind,w,h,depth,palette,anchor)=>({id,label,kind,w,h,depth,palette,anchor,license:'MIT',provenance:'Original curated SVG construction',countCategory:'environment_prop'});
const props=[
 P('reading_bench','Slatted reading bench','bench',240,104,75,['#a77c54','#634c40','#d5aa76'],[0,65,0]),
 P('study_desk','Two-drawer study desk','desk',235,130,100,['#a88861','#605043','#e0bc8b'],[0,130,0]),
 P('archive_shelf','Archive bookcase','shelf',205,305,65,['#81634e','#443a34','#d5b987'],[0,145,30]),
 P('street_kiosk','Street news kiosk','kiosk',230,285,100,['#64847d','#394f50','#e1b976'],[0,110,50]),
 P('cafe_service','Cafe pastry counter','counter',260,128,100,['#ac8266','#64483d','#edd7b9'],[0,128,0]),
 P('garden_planter','Terraced garden planter','planter',150,142,75,['#73926b','#465d45','#d2ad79'],[0,85,0]),
 P('lab_station','Instrument laboratory bench','lab',240,158,100,['#8dabae','#4c656b','#9cdbce'],[0,130,0]),
 P('tool_rack','Workshop tool rack','rack',220,255,70,['#9b7955','#4f5558','#dca55a'],[0,118,35]),
 P('stone_column','Fluted stone column','column',105,330,105,['#d0bfa1','#9d8c75','#eee0c6'],[0,100,0]),
 P('navigation_console','Navigation console','console',220,145,100,['#65828d','#324751','#6bd9ce'],[0,145,0]),
 P('floor_lantern','Geometric floor lantern','lantern',70,205,70,['#b68d4e','#5b5050','#f4d28a'],[0,100,0]),
 P('storage_chest','Panelled storage chest','chest',145,90,88,['#a97d55','#634638','#d5b277'],[0,90,0])
];
const propMap=new Map(props.map(p=>[p.id,p]));
const ob=(id,prop,x,z)=>({id,prop,x,z}),pa=(x,y,w,h,motif,color)=>({x,y,w,h,motif,color}),mark=(id,x,z,kind='stand')=>({id,x,z,kind});
const scene=(id,label,category,indoors,sky,wall,floor,pattern,panels,objects)=>({id,label,category,indoors,sky,wall,floor,pattern,panels,objects,marks:[mark('entry',-390,-390,'entry'),mark('center',-120,-390),mark('partner',120,-390),mark('exit',390,-390,'exit'),mark('seat',0,-500,'seat'),mark('interaction',0,-390,'interaction')],bounds:{x:[-1100,1100],z:[-1050,250],floor:0,wallHeight:620},camera:{yaw:0,pitch:6,distance:1700,lens:1700,x:0,y:270,z:-390,zoom:1,blur:0},safeCamera:{yaw:[-10,10],pitch:[3,10],zoom:[.68,1.08],x:[-55,55]},lighting:['day','evening','night'],aspects:['16:9','9:16'],license:'MIT',provenance:'Original authored composition using native createSet and local trusted prop geometry'});
const scenes=[
 scene('home','Willow House','home',true,'#e5e9dd','#e5d7c3','#b39b7e','wood',[pa(-440,510,260,235,'window','#91b1ae'),pa(210,480,180,145,'art','#a97d61'),pa(-120,395,240,95,'trim','#a88c72')],[ob('bench','reading_bench',-270,-650),ob('chest','storage_chest',300,-610),ob('lantern','floor_lantern',-460,-720)]),
 scene('classroom','Maple Classroom','education',true,'#dbe6e4','#d9e3d3','#b4a893','tile',[pa(-340,520,680,250,'board','#45665e'),pa(-850,520,220,210,'window','#8db1b5'),pa(475,470,140,165,'chart','#c8ae7e')],[ob('desk','study_desk',-300,-610),ob('shelf','archive_shelf',460,-735),ob('chest','storage_chest',270,-650)]),
 scene('library','Cedar Reading Room','education',true,'#e0dbd0','#cfb99f','#a18669','wood',[pa(-200,535,400,240,'arch','#b8a78c'),pa(-750,485,210,165,'art','#927a68')],[ob('left_shelf','archive_shelf',-380,-730),ob('right_shelf','archive_shelf',380,-730),ob('bench','reading_bench',0,-770),ob('lantern','floor_lantern',250,-540)]),
 scene('street','Juniper Market Street','outdoor',false,'#acc7d0','#c4b8a6','#9faaa8','paving',[pa(-780,440,440,360,'facade','#c3a28c'),pa(-290,570,430,490,'facade','#b6bca9'),pa(210,485,550,405,'facade','#9faeab')],[ob('kiosk','street_kiosk',-350,-635),ob('planter','garden_planter',360,-590),ob('lantern','floor_lantern',470,-770)]),
 scene('cafe','Saffron Cafe','hospitality',true,'#e9d8c0','#d3ac8f','#af947c','tile',[pa(-480,515,310,230,'window','#9eb5b0'),pa(100,510,320,180,'menu','#4e6861'),pa(-70,260,530,55,'trim','#9a6955')],[ob('counter','cafe_service',290,-650),ob('bench','reading_bench',-320,-640),ob('lantern','floor_lantern',-465,-730)]),
 scene('park','Alder Garden Park','outdoor',false,'#bad0c1','#b4c6a9','#a8b78f','paving',[pa(-850,360,470,280,'trees','#71936d'),pa(-225,410,470,330,'trees','#7c9f76'),pa(350,370,510,290,'trees','#658763')],[ob('bench','reading_bench',-280,-640),ob('planter_left','garden_planter',-475,-740),ob('planter_right','garden_planter',390,-600)]),
 scene('laboratory','Prism Research Lab','science',true,'#d8e6e9','#d1dce0','#a2b7bd','tile',[pa(-420,510,315,200,'display','#48666c'),pa(95,530,420,245,'window','#91bac4'),pa(-150,260,300,65,'trim','#7899a0')],[ob('lab','lab_station',-290,-660),ob('console','navigation_console',300,-650),ob('shelf','archive_shelf',480,-790)]),
 scene('workshop','Copperline Workshop','professional',true,'#dad8cd','#c3b4a0','#9c8d78','wood',[pa(-470,525,340,220,'window','#9aaea4'),pa(50,530,420,240,'pegboard','#937c61'),pa(-300,280,600,50,'trim','#8f7561')],[ob('rack','tool_rack',-350,-720),ob('desk','study_desk',300,-620),ob('chest','storage_chest',-120,-760)]),
 scene('ancient_plaza','Helios Courtyard','historical-inspired',false,'#d6d5bd','#c7b99f','#c4b69b','paving',[pa(-300,560,600,470,'arch','#a9977d'),pa(-950,435,340,320,'arch','#b3a58a'),pa(610,435,340,320,'arch','#b3a58a')],[ob('column_left','stone_column',-380,-700),ob('column_right','stone_column',380,-700),ob('planter','garden_planter',-470,-520)]),
 scene('future_interior','Orion Observation Deck','science-fiction',true,'#a8b9c9','#8397a7','#899ca5','grid',[pa(-450,555,900,300,'display','#31485d'),pa(-910,440,300,180,'display','#4c697c'),pa(610,440,300,180,'display','#4c697c')],[ob('console_left','navigation_console',-315,-650),ob('console_right','navigation_console',310,-690),ob('lantern','floor_lantern',465,-780)])
];
const sceneMap=new Map(scenes.map(s=>[s.id,s]));
function validateProp(p){
 const d=cleanData(p);
 if(!d||!propMap.has(d.id)||!range(d.w,30,500)||!range(d.h,30,500)||!range(d.depth,20,300)||!Array.isArray(d.palette)||d.palette.length!==3||!d.palette.every(hex)||!Array.isArray(d.anchor)||d.anchor.length!==3||!range(d.anchor[0],-d.w/2,d.w/2)||!range(d.anchor[1],0,d.h)||!range(d.anchor[2],-d.depth/2,d.depth/2)||canonical(d)!==canonical(propMap.get(d.id)))throw Error('invalid or unapproved prop '+d?.id);
 return d;
}
function validateSet(s){
 const d=cleanData(s);
 if(!d||!sceneMap.has(d.id)||canonical(d)!==canonical(sceneMap.get(d.id)))throw Error('invalid or unapproved set');
 const ids=new Set();
 for(const o of d.objects){const p=propMap.get(o.prop);if(!p||ids.has(o.id)||!range(o.x-p.w/2,...d.bounds.x)||!range(o.x+p.w/2,...d.bounds.x)||!range(o.z-p.depth/2,...d.bounds.z)||!range(o.z+p.depth/2,...d.bounds.z))throw Error('invalid object placement');ids.add(o.id);validateProp(p);}
 const marks=new Set();for(const m of d.marks){if(marks.has(m.id)||!range(m.x,...d.bounds.x)||!range(m.z,...d.bounds.z))throw Error('invalid mark');marks.add(m.id);for(const o of d.objects){const p=propMap.get(o.prop);if(Math.abs(m.x-o.x)<p.w/2+24&&Math.abs(m.z-o.z)<p.depth/2+24)throw Error('blocked mark '+d.id+' '+m.id);}}
 for(const p of d.panels)if(![p.x,p.y,p.w,p.h].every(finite)||!hex(p.color)||p.y-p.h<0||p.y>d.bounds.wallHeight||p.x<d.bounds.x[0]||p.x+p.w>d.bounds.x[1])throw Error('invalid panel '+d.id);
 return d;
}
function getSet(id){if(typeof id!=='string'||!sceneMap.has(id))throw Error('unknown environment');return validateSet(sceneMap.get(id));}
function getProp(id){if(typeof id!=='string'||!propMap.has(id))throw Error('unknown prop');return validateProp(propMap.get(id));}
const digest=x=>sha256(canonical(x));
function catalog(){return {schemaVersion:1,environments:scenes.map(s=>({id:s.id,label:s.label,category:s.category,indoors:s.indoors,aspects:s.aspects,lighting:s.lighting,assetDigest:digest(s),license:s.license,provenance:s.provenance,marks:s.marks.map(m=>m.id),propIds:[...new Set(s.objects.map(o=>o.prop))],status:'candidate'})),props:props.map(p=>({id:p.id,label:p.label,kind:p.kind,assetDigest:digest(p),countCategory:p.countCategory,anchor:p.anchor,license:p.license,provenance:p.provenance,status:'candidate'}))};}
function select({id,aspect='16:9',lighting='day'}={}){const s=getSet(id);if(!s.aspects.includes(aspect)||!s.lighting.includes(lighting))throw Error('unsupported aspect or lighting');return {schemaVersion:1,id,assetDigest:digest(s),aspect,lighting};}
function validateSelection(input){const s=cleanData(input);if(!exact(s,['schemaVersion','id','assetDigest','aspect','lighting'])||s.schemaVersion!==1)throw Error('invalid environment selection');const expected=select(s);if(canonical(expected)!==canonical(s))throw Error('environment digest mismatch');return expected;}
function camera(s,patch){const d=validateSet(s),p=cleanData(patch);if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!own(d.safeCamera,k)||!range(p[k],...d.safeCamera[k])))throw Error('camera outside approved bounds');return {...d.camera,...p};}
return Object.freeze({getSet,getProp,validateSet,validateProp,catalog,select,validateSelection,camera});
})();
export const environmentCatalog=B9.catalog;
export const getEnvironment=B9.getSet;
export const getEnvironmentProp=B9.getProp;
export const validateEnvironment=B9.validateSet;
export const validateEnvironmentProp=B9.validateProp;
export const selectEnvironment=B9.select;
export const validateEnvironmentSelection=B9.validateSelection;
export const environmentCamera=B9.camera;
