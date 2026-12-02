// Trusted, developer-authored SVG templates. User input is logical IDs only.
// No arbitrary SVG, URLs, CSS, JS, or paths are accepted.
import {canonical,cleanData,sha256,createRuntimeAdapter} from './core.mjs';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const col=(c,k,legacy,fallback)=>{const v=c[k]??c[legacy];return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:fallback;};
const ink=c=>col(c,'lineStroke','vienNet','#383039');
const hairColor=c=>col(c,'hair','toc','#382c28');
const shine=c=>col(c,'hairHighlight','tocSang','#8a6c58');
const topColor=c=>col(c,'top','ao','#536478');
const shadow=c=>col(c,'topShadow','aoToi','#354450');
const accent=c=>col(c,'accent','phuKien','#d5aa62');
const skin=c=>col(c,'skin','da','#d2a183');
const skinShade=c=>col(c,'skinShadow','daToi','#9d6d54');
const stroke=(d,color,width=1.5)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>';
const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
const data={
  hair:{
    swept_quiff:{label:'Sculpted swept quiff',category:'short',back:'low',shape:'M -51 7 Q -60 -33 -39 -48 C -24 -81 14 -88 39 -66 Q 63 -54 48 -27 L 51 9 Q 40 -21 29 -27 Q 0 -43 -28 -20 L -46 8 Z',detail:['M -39 -42 C -21 -66 12 -75 35 -59','M -28 -34 Q 3 -60 34 -43','M 26 -68 Q 42 -63 44 -49']},
    scalloped_crop:{label:'Scalloped textured crop',category:'short',back:'low',shape:'M -51 9 Q -58 -15 -49 -29 Q -57 -43 -39 -48 Q -38 -66 -19 -61 Q -7 -76 7 -65 Q 25 -73 34 -57 Q 56 -58 50 -38 Q 60 -27 50 9 L 40 -21 Q 26 -16 16 -30 Q 2 -19 -10 -30 Q -28 -17 -37 -24 Z',detail:['M -40 -39 Q -33 -49 -24 -45','M -15 -52 Q -5 -61 5 -51','M 13 -52 Q 23 -61 33 -49']},
    angular_fringe:{label:'Architectural angular fringe',category:'short',back:'low',shape:'M -50 12 L -55 -26 Q -51 -60 -12 -66 Q 31 -75 50 -44 L 53 12 L 42 -6 L 36 -29 L 11 -7 L 16 -34 L -16 -12 L -12 -33 L -42 -10 Z',detail:['M -39 -48 L -17 -53 L 15 -50','M 25 -55 L 43 -40','M -29 -38 L -42 -22']},
    ribbon_bob:{label:'Layered ribbon bob',category:'midlength',back:'full',shape:'M -55 48 C -68 15 -67 -43 -34 -62 Q 0 -79 34 -62 C 63 -43 65 15 55 48 L 39 40 Q 45 14 36 -15 Q 24 -34 4 -39 Q -4 -21 -31 -13 Q -47 1 -39 39 Z',detail:['M -49 27 Q -57 -20 -37 -44','M -31 -51 Q -14 -65 5 -62','M 24 -52 Q 49 -38 48 24','M 45 31 L 43 40']},
    braided_crown:{label:'Woven crown braid',category:'updo',back:'full',shape:'M -51 17 Q -60 -31 -34 -53 Q 0 -77 34 -53 Q 60 -31 51 17 L 43 -9 Q 27 -33 0 -37 Q -27 -33 -43 -9 Z',detail:['M -42 -36 Q -20 -59 0 -60 Q 21 -58 42 -36','M -30 -48 l 9 10 M -16 -55 l 8 12 M 0 -58 l 8 12 M 16 -55 l 8 12 M 30 -48 l 8 10'],bun:'M -31 -49 Q -44 -75 -20 -82 Q 0 -95 20 -82 Q 44 -75 31 -49 Q 0 -40 -31 -49 Z'},
    side_braid:{label:'Side rope braid',category:'braided',back:'full',shape:'M -51 13 Q -59 -38 -27 -61 Q 4 -78 32 -60 Q 60 -42 51 13 L 43 -12 Q 31 -35 5 -37 Q -10 -22 -39 -17 L -45 11 Z',detail:['M -40 -43 Q -24 -60 -3 -59','M 12 -60 Q 36 -49 43 -30'],braid:true},
    wave_lob:{label:'Soft sculpted wave lob',category:'midlength',back:'full',shape:'M -57 64 Q -69 51 -60 30 Q -68 10 -59 -8 Q -67 -29 -44 -47 Q -25 -74 0 -67 Q 30 -77 46 -49 Q 68 -30 59 -8 Q 68 10 59 30 Q 69 51 57 64 L 40 56 Q 48 36 39 17 Q 48 -7 32 -22 Q 18 -38 0 -37 Q -22 -25 -36 -17 Q -48 3 -39 17 Q -48 37 -40 56 Z',detail:['M -49 50 Q -57 36 -50 23 Q -58 8 -49 -7','M -45 -36 Q -23 -64 -2 -57','M 16 -61 Q 45 -53 52 -28','M 50 -7 Q 57 10 50 24 Q 57 38 49 50']},
    double_coils:{label:'Twin twisted coils',category:'updo',back:'full',shape:'M -51 13 Q -62 -38 -33 -58 Q 0 -77 33 -58 Q 62 -38 51 13 L 43 -10 Q 24 -35 0 -40 Q -24 -35 -43 -10 Z',detail:['M -40 -39 Q -19 -59 -2 -59','M 8 -59 Q 27 -56 40 -39'],coils:true}
  },
  clothing:{
    field_jacket:{label:'Field utility jacket',category:'outerwear',base:'shirt',hem:25,waist:31,neck:'stand',sleeve:1,flare:1.04,decor:'utility'},
    sailor_blouse:{label:'Sailor collar blouse',category:'everyday',base:'tee',hem:17,waist:29,neck:'sailor',sleeve:.78,flare:1.25,decor:'sailor'},
    wrap_tunic:{label:'Asymmetric wrap tunic',category:'everyday',base:'shirt',hem:31,waist:26,neck:'wrap',sleeve:.86,flare:1.13,decor:'wrap'},
    quilted_vest:{label:'Quilted sleeveless vest',category:'outdoor',base:'tee',hem:23,waist:29,neck:'round',sleeve:.64,flare:1.05,decor:'quilt'},
    workshop_overalls:{label:'Workshop bib overalls',category:'professional',base:'shirt',hem:20,waist:32,neck:'round',sleeve:.82,flare:1.08,decor:'bib'},
    festival_dress:{label:'Panelled festival dress',category:'formal',base:'dress',hem:16,waist:24,neck:'square',sleeve:.92,flare:1.24,decor:'panels',skirt:{kind:'skirt',length:1.16,flare:22}},
    knit_cardigan:{label:'Ribbed knit cardigan',category:'everyday',base:'shirt',hem:27,waist:30,neck:'v',sleeve:1,flare:1.12,decor:'knit'},
    courier_coat:{label:'Double-breasted courier coat',category:'outerwear',base:'plainCoat',hem:39,waist:31,neck:'lapel',sleeve:1,flare:1.19,decor:'double'}
  },
  accessory:{
    navigator_frames:{label:'Navigator spectacle frames',slot:'eyewear',anchor:'face',style:'navigator'},
    half_rim_frames:{label:'Half-rim spectacles',slot:'eyewear',anchor:'face',style:'half_rim'},
    pearl_studs:{label:'Pearl ear studs',slot:'ear',anchor:'face',style:'studs'},
    crescent_hoops:{label:'Crescent earrings',slot:'ear',anchor:'face',style:'hoops'},
    enamel_leaf:{label:'Enamel leaf brooch',slot:'chest_pin',anchor:'torso',style:'leaf'},
    compass_pin:{label:'Compass lapel pin',slot:'chest_pin',anchor:'torso',style:'compass'},
    woven_neckerchief:{label:'Woven neckerchief',slot:'neckwear',anchor:'torso',style:'scarf'},
    utility_belt:{label:'Utility buckle belt',slot:'waist',anchor:'torso',style:'belt'}
  },
  face:{
    freckles:{label:'Natural cheek freckles',slot:'face_detail',style:'freckles'},
    cheek_scar:{label:'Small healed cheek scar',slot:'face_detail',style:'scar'},
    dimples:{label:'Paired cheek dimples',slot:'face_detail',style:'dimples'},
    smile_lines:{label:'Subtle nasolabial lines',slot:'face_detail',style:'lines'}
  },
  expression:{
    skeptical:{label:'Skeptical appraisal',target:{smile:-.2,mouthOpen:.04,eyesClosed:.22,browL:2,browR:-1,headTilt:-5,lookX:.35}},
    delighted:{label:'Quiet delight',target:{smile:.85,mouthOpen:.18,eyesClosed:.26,browL:1.2,browR:1.2,headTilt:3,lookX:0}},
    focused:{label:'Focused attention',target:{smile:0,mouthOpen:0,eyesClosed:.34,browL:-1.6,browR:-1.6,headTilt:2,lookX:0}},
    uneasy:{label:'Uneasy anticipation',target:{smile:-.45,mouthOpen:.22,eyesClosed:.05,browL:1.8,browR:.6,headTilt:-3,lookX:-.45}},
    resolute:{label:'Quiet resolve',target:{smile:.18,mouthOpen:0,eyesClosed:.16,browL:-.8,browR:-1.1,headTilt:0,lookX:0}},
    wistful:{label:'Wistful remembrance',target:{smile:.32,mouthOpen:.06,eyesClosed:.15,browL:1.4,browR:1.4,headTilt:7,lookX:.5}}
  }
};
// Individually authored semantic expression profiles, not palette or timing aliases.
Object.assign(data.expression,{
    astonished:{"label":"Open-eyed astonishment","target":{"smile":0.08,"mouthOpen":0.82,"eyesClosed":0.02,"browL":3.8,"browR":3.8,"headTilt":-7,"lookX":0}},
    disbelief:{"label":"Disbelieving double-take","target":{"smile":-0.18,"mouthOpen":0.24,"eyesClosed":0.18,"browL":4,"browR":-2,"headTilt":9,"lookX":-0.75}},
    tenderness:{"label":"Tender affection","target":{"smile":0.72,"mouthOpen":0.03,"eyesClosed":0.38,"browL":1.3,"browR":1.3,"headTilt":6,"lookX":0.1}},
    concentration:{"label":"Deep concentration","target":{"smile":-0.12,"mouthOpen":0.02,"eyesClosed":0.46,"browL":-2.5,"browR":-2.5,"headTilt":4,"lookX":-0.12}},
    embarrassment:{"label":"Embarrassed half-smile","target":{"smile":0.48,"mouthOpen":0.13,"eyesClosed":0.27,"browL":2.2,"browR":-0.4,"headTilt":11,"lookX":-0.62}},
    exasperation:{"label":"Exasperated sigh","target":{"smile":-0.68,"mouthOpen":0.38,"eyesClosed":0.76,"browL":-1.2,"browR":1.1,"headTilt":-9,"lookX":0.45}},
    amusement:{"label":"Suppressed amusement","target":{"smile":0.58,"mouthOpen":0.08,"eyesClosed":0.51,"browL":0.5,"browR":2.2,"headTilt":-3,"lookX":0.4}},
    triumph:{"label":"Triumphant grin","target":{"smile":1,"mouthOpen":0.53,"eyesClosed":0.2,"browL":2.5,"browR":2.5,"headTilt":-5,"lookX":0}},
    alarm:{"label":"Sudden alarm","target":{"smile":-0.5,"mouthOpen":0.66,"eyesClosed":0.02,"browL":4.4,"browR":4.4,"headTilt":-12,"lookX":0}},
    grief:{"label":"Quiet grief","target":{"smile":-0.88,"mouthOpen":0.17,"eyesClosed":0.45,"browL":3.6,"browR":3.6,"headTilt":12,"lookX":-0.05}},
    annoyance:{"label":"Restrained annoyance","target":{"smile":-0.49,"mouthOpen":0.04,"eyesClosed":0.32,"browL":-3,"browR":-1.8,"headTilt":-3,"lookX":0.65}},
    curiosity:{"label":"Curious tilt","target":{"smile":0.28,"mouthOpen":0.17,"eyesClosed":0.03,"browL":3,"browR":0.6,"headTilt":13,"lookX":0.4}},
    suspicion:{"label":"Narrow-eyed suspicion","target":{"smile":-0.24,"mouthOpen":0.01,"eyesClosed":0.58,"browL":-2.8,"browR":2.1,"headTilt":-8,"lookX":-0.52}},
    pride:{"label":"Reserved pride","target":{"smile":0.44,"mouthOpen":0.01,"eyesClosed":0.13,"browL":0.2,"browR":0.2,"headTilt":-10,"lookX":0}},
    fatigue:{"label":"Heavy-lidded fatigue","target":{"smile":-0.18,"mouthOpen":0.14,"eyesClosed":0.8,"browL":0,"browR":0,"headTilt":14,"lookX":-0.12}},
    drowsiness:{"label":"Drowsy drifting","target":{"smile":0.05,"mouthOpen":0.34,"eyesClosed":0.92,"browL":0.6,"browR":0.6,"headTilt":17,"lookX":0.26}},
    startled:{"label":"Startled recoil","target":{"smile":-0.1,"mouthOpen":0.63,"eyesClosed":0.08,"browL":4.2,"browR":2.9,"headTilt":-17,"lookX":-0.16}},
    contempt:{"label":"Asymmetric contempt","target":{"smile":-0.72,"mouthOpen":0.025,"eyesClosed":0.42,"browL":-0.8,"browR":2.6,"headTilt":-6,"lookX":0.7}},
    regret:{"label":"Regretful recognition","target":{"smile":-0.43,"mouthOpen":0.08,"eyesClosed":0.37,"browL":2.3,"browR":2.8,"headTilt":16,"lookX":0.21}},
    hope:{"label":"Tentative hope","target":{"smile":0.36,"mouthOpen":0.1,"eyesClosed":0.07,"browL":2.7,"browR":2.7,"headTilt":-2,"lookX":-0.25}},
    frustration:{"label":"Frustrated determination","target":{"smile":-0.57,"mouthOpen":0.28,"eyesClosed":0.24,"browL":-3.6,"browR":-3.6,"headTilt":7,"lookX":0}},
    relief:{"label":"Visible relief","target":{"smile":0.62,"mouthOpen":0.31,"eyesClosed":0.66,"browL":1.4,"browR":1.4,"headTilt":-4,"lookX":0}},
    shy_joy:{"label":"Shy delight","target":{"smile":0.81,"mouthOpen":0.06,"eyesClosed":0.42,"browL":1.8,"browR":0.4,"headTilt":14,"lookX":0.68}},
    thoughtful:{"label":"Reflective consideration","target":{"smile":0.12,"mouthOpen":0.025,"eyesClosed":0.23,"browL":1.8,"browR":-1.7,"headTilt":-12,"lookX":0.82}}
});
export const ASSET_SCHEMA=1;
function asset(kind,id){
  if(typeof id!=='string'||!own(data,kind)||!own(data[kind],id))throw Error('unknown '+kind+' asset: '+String(id));
  return data[kind][id];
}
export function catalog(){
  return Object.entries(data).flatMap(([kind,entries])=>Object.entries(entries).map(([id,spec])=>({
    id,kind,label:spec.label,category:spec.category||spec.anchor||spec.slot||'acting',
    slot:spec.slot||kind,skeleton:'biped',license:'MIT',provenance:'Aether authored SVG or acting profile on existing MIT rig',
    variationLimits:'Fixed reviewed geometry; palette and validated base morphology only',
    digest:sha256(canonical({kind,id,spec})),status:'candidate'
  })));
}
function ref(kind,id){asset(kind,id);return catalog().find(x=>x.kind===kind&&x.id===id);}
function checkRef(kind,r){if(r===null)return null;if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).sort().join(',')!=='digest,id')throw Error('invalid '+kind+' reference');const a=ref(kind,r.id);if(r.digest!==a.digest)throw Error('asset digest mismatch: '+r.id);return a.id;}
export function selectAssets({hair=null,clothing=null,face=null,accessories=[],expression=null}={}){
  const rr=(k,id)=>id===null?null:(({id,digest})=>({id,digest}))(ref(k,id));
  return validateSelection({schemaVersion:1,hair:rr('hair',hair),clothing:rr('clothing',clothing),face:rr('face',face),accessories:accessories.map(id=>rr('accessory',id)),expression:rr('expression',expression)});
}
export function validateSelection(input){
  const s=cleanData(input);
  if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).sort().join(',')!=='accessories,clothing,expression,face,hair,schemaVersion'||s.schemaVersion!==1||!Array.isArray(s.accessories)||s.accessories.length>4)throw Error('invalid B7.2 selection');
  for(const k of ['hair','clothing','face','expression'])checkRef(k,s[k]);
  const slots=new Set();
  for(const r of s.accessories){const id=checkRef('accessory',r);if(id===null)throw Error('null accessory');const slot=asset('accessory',id).slot;if(slots.has(slot))throw Error('accessory slot conflict: '+slot);slots.add(slot);}
  s.accessories.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);return s;
}
function makeHair(spec,d){
  const w=d.morphology.faceShape.halfWidth??50,h=d.morphology.faceShape.crownHeight??56;
  return (p,c)=>{
    const fill=hairColor(c),highlight=shine(c);
    let extra=spec.bun?path(spec.bun,fill)+stroke('M -23 -77 Q 0 -89 23 -77',highlight,2.1):'';
    if(spec.coils)for(const x of [-39,39])extra+=ellipse(x,-61,24,23,fill)+stroke('M '+(x-12)+' -61 q 12 -17 24 0 q -10 12 -18 3',highlight,2);
    if(spec.braid){extra+=path('M 42 -16 Q 62 -7 66 13 L 74 75 L 66 91 L 56 77 L 51 26 Z',fill);for(let y=5;y<=68;y+=12)extra+=stroke('M 57 '+y+' l 11 8 M 67 '+(y+2)+' l -8 10',highlight,2);extra+=path('M 56 74 L 72 74 L 72 79 L 56 79 Z',accent(c));}
    return '<g id="'+p+'-hair-front"><g transform="scale('+(w/50).toFixed(4)+' '+(h/56).toFixed(4)+')">'+(extra?'<g id="'+p+'-hair-bun">'+extra+'</g>':'')+path(spec.shape,fill)+spec.detail.map(x=>stroke(x,highlight,2.3)).join('')+'</g></g>';
  };
}
function collar(spec,c){
  const l=ink(c),s=shadow(c),a=accent(c),k=skin(c),t=topColor(c);
  const shapes={
    stand:path('M -15 -108 Q 0 -99 15 -108 L 18 -94 L 0 -90 L -18 -94 Z',s)+stroke('M 0 -99 V -89',l),
    sailor:path('M -32 -96 L -12 -104 L 0 -84 L 12 -104 L 32 -96 L 18 -72 L 0 -80 L -18 -72 Z',s)+stroke('M -27 -94 L -16 -78 L 0 -85 L 16 -78 L 27 -94',a,1.8),
    wrap:path('M -15 -103 L 14 -103 L 4 -84 Z',k)+stroke('M -16 -103 L 18 -74 M 14 -103 L -5 -90',s,3),
    round:path('M -13 -103 Q 0 -84 13 -103 Z',k)+stroke('M -15 -103 Q 0 -80 15 -103',s,3),
    square:path('M -14 -104 H 14 V -88 H -14 Z',k)+stroke('M -16 -104 V -86 H 16 V -104',s,2.4),
    v:path('M -14 -104 L 14 -104 L 0 -78 Z',k)+stroke('M -15 -103 L 0 -76 L 15 -103',s,3),
    lapel:path('M -18 -103 L -4 -84 L -13 -67 L -27 -88 Z M 18 -103 L 4 -84 L 13 -67 L 27 -88 Z',s)+stroke('M -18 -103 L -4 -84 L -13 -67 M 18 -103 L 4 -84 L 13 -67',l)
  };
  return shapes[spec.neck];
}
function decoration(spec,c){
  const l=ink(c),s=shadow(c),a=accent(c),t=topColor(c);let o='';
  const seam=d=>stroke(d,l,1.1), trim=d=>stroke(d,a,1.9);
  switch(spec.decor){
    case 'utility': o=seam('M 0 -89 V 24 M -26 -62 H -8 V -44 H -26 Z M 8 -62 H 26 V -44 H 8 Z M -28 -20 H -7 V 2 H -28 M 7 -20 H 28 V 2 H 7')+trim('M -26 -58 H -8 M 8 -58 H 26');break;
    case 'sailor':o=trim('M -23 -28 H 23 M -24 -20 H 24 M -25 -12 H 25')+path('M -5 -82 L 5 -82 L 0 -52 Z',a);break;
    case 'wrap':o=stroke('M -18 -91 L 23 -11 L 17 30',s,3)+trim('M -26 -12 Q 0 -4 26 -12')+path('M 19 -13 l 9 5 -10 6 Z',a);break;
    case 'quilt':for(let y=-72;y<=12;y+=18)o+=seam('M -26 '+y+' L 26 '+(y+12)+' M 26 '+y+' L -26 '+(y+12));o+=stroke('M 0 -88 V 23',s,3);break;
    case 'bib':o=path('M -16 -70 H 16 L 26 -18 V 19 H -26 V -18 Z',s)+stroke('M -17 -70 L -23 -96 M 17 -70 L 23 -96',s,6)+seam('M -12 -54 H 12 V -39 H -12 Z')+ellipse(-16,-69,2.5,2.5,a)+ellipse(16,-69,2.5,2.5,a);break;
    case 'panels':o=trim('M -12 -84 L -22 14 M 12 -84 L 22 14 M -24 -14 H 24')+seam('M 0 -84 V 15');break;
    case 'knit':o=stroke('M -3 -77 V 27 M 3 -77 V 27',s,2);for(let x=-25;x<=25;x+=10)o+=seam('M '+x+' 16 v 10');for(let y=-57;y<=13;y+=14)o+=ellipse(0,y,2,2,a);break;
    case 'double':o=seam('M -9 -66 L -9 38 M 12 -68 V 38 M -27 -18 H -13 M 13 -18 H 27');for(const x of [-8,12])for(const y of [-54,-34,-14,6])o+=ellipse(x,y,2.3,2.3,a);break;
  }return o;
}
function garment(spec,kit){
  const old=kit.outfits[spec.base];if(!old)throw Error('missing outfit base '+spec.base);
  const w=spec.waist,h=spec.hem;
  const outline='M -'+(w+2)+' '+h+' Q 0 '+(h+5)+' '+(w+2)+' '+h+' L '+w+' -38 Q 29 -70 35 -88 Q 30 -98 17 -102 Q 0 -109 -17 -102 Q -30 -98 -35 -88 Q -29 -70 -'+w+' -38 Z';
  const sides=[-1,1].map(g=>'M '+g*35+' -88 L '+g*29+' -70 L '+g*w+' -38 L '+g*(w+2)+' '+h+' L '+g*(w-3)+' '+h+' L '+g*(w-5)+' -38 L '+g*24+' -70 L '+g*30+' -88 Z').join(' ');
  return {...old,top:()=>outline,sideShading:sides,sideShadingOpacity:.22,collar:(p,c)=>collar(spec,c),accessories:(p,c)=>'<g id="'+p+'-accessories">'+decoration(spec,c)+'</g>',shoulderAccessories:()=>'',longSleeves:spec.sleeve>=.95,sleeveLength:spec.sleeve,sleeveFlare:spec.flare,sleeveHemWidth:1.3,sleeveCornerRadius:4,skirt:spec.skirt||null};
}
function facial(spec,d,c){
  const w=d.morphology.faceShape.halfWidth??50,y=d.morphology.features.eyeY??2,x=d.morphology.features.eyeSpacing??20,m=d.morphology.features.mouthY??30,l=skinShade(c);
  if(spec.style==='freckles')return [-1,1].map(g=>[0,1,2,3].map(i=>ellipse(g*(x+3+i*2.7),y+11+(i%2)*3,1.05,1,l)).join('')).join('');
  if(spec.style==='scar')return stroke('M '+(w*.61)+' '+(y+13)+' l -5 9 l 1 4',l,1.6);
  if(spec.style==='dimples')return [-1,1].map(g=>stroke('M '+g*18+' '+(m+1)+' q '+g*3+' 2 0 5',l,1.6)).join('');
  return [-1,1].map(g=>stroke('M '+g*13+' '+(m-12)+' q '+g*9+' 5 '+g*7+' 14',l,1.2)).join('');
}
function accessory(spec,d,c){
  const x=d.morphology.features.eyeSpacing??20,y=d.morphology.features.eyeY??2,w=d.morphology.faceShape.halfWidth??50,l=ink(c),a=accent(c),s=shadow(c);
  if(spec.style==='navigator'||spec.style==='half_rim'){
    const r=Math.min(13,x-4),g=spec.style==='navigator'?'M -'+r+' -7 Q 0 -12 '+r+' -7 L '+(r-2)+' 7 Q 0 12 -'+(r-2)+' 7 Z':'M -'+r+' -5 Q 0 -10 '+r+' -5 M -'+r+' -5 v 6 M '+r+' -5 v 6';
    return [-1,1].map(sign=>'<g transform="translate('+sign*x+' '+y+')">'+stroke(g,l,2.1)+'</g>').join('')+stroke('M '+(-x+r)+' '+(y-3)+' Q 0 '+(y-7)+' '+(x-r)+' '+(y-3),l,1.7)+stroke('M '+(-x-r)+' '+(y-3)+' L '+(-w)+' '+(y-5)+' M '+(x+r)+' '+(y-3)+' L '+w+' '+(y-5),l,1.5);
  }
  if(spec.style==='studs')return [-1,1].map(g=>ellipse(g*(w-1),y+20,3.2,3.2,'#efe8d8')+ellipse(g*(w-2),y+19,1,1,'#ffffff')).join('');
  if(spec.style==='hoops')return [-1,1].map(g=>stroke('M '+g*(w-2)+' '+(y+15)+' q '+g*12+' 13 '+g*2+' 19 q '+g*-9+' -2 0 -12','#c9a35a',2.7)).join('');
  if(spec.style==='leaf')return path('M -24 -72 Q -7 -78 -13 -61 Q -24 -54 -24 -72 Z',a)+stroke('M -24 -57 L -14 -71',l,1.2);
  if(spec.style==='compass')return ellipse(20,-68,7,7,a)+ellipse(20,-68,5.6,5.6,s)+path('M 20 -73 L 23 -66 L 20 -68 L 17 -63 Z','#f2e7d0');
  if(spec.style==='scarf')return path('M -15 -99 Q 0 -91 15 -99 L 19 -87 Q 0 -78 -19 -87 Z',a)+path('M 4 -87 L 13 -84 L 18 -60 L 7 -64 Z',a)+stroke('M 8 -83 L 12 -65',s,1.4);
  return path('M -28 -8 H 28 V 0 H -28 Z',s)+path('M -6 -10 H 6 V 2 H -6 Z',a)+path('M -3 -7 H 3 V -1 H -3 Z',s);
}
export function createVisualAdapter(foundry,runtime){
  const baseAdapter=createRuntimeAdapter(foundry,runtime),registered=new Map();
  function prepare(definition,selection){
    const d=foundry.validate(definition),s=validateSelection(selection);
    if(d.family!=='human')throw Error('B7.2 assets support biped humans only');
    const slots=new Set(s.accessories.map(r=>asset('accessory',r.id).slot));
    if((slots.has('eyewear')&&d.morphology.faceDetail==='roundGlasses')||(s.face&&d.morphology.faceDetail==='wrinkles')||(s.hair&&d.wardrobe.accessories.some(a=>a.slot==='head_wear')))throw Error('existing rig asset slot conflict');
    const base=baseAdapter.prepare(d);
    const identity=sha256(canonical({base:d.visualFingerprint,hair:s.hair,face:s.face}));
    const registryId=d.characterId+'_v72_'+sha256(canonical({base:base.registryId,appearance:s.hair,face:s.face,clothing:s.clothing,accessories:s.accessories}));
    const signature=canonical({definition:d,hair:s.hair,face:s.face,clothing:s.clothing,accessories:s.accessories});
    if(registered.has(registryId)){if(registered.get(registryId)!==signature)throw Error('registration conflict');}
    else{
      if(own(runtime.list().people,registryId))throw Error('occupied visual registry ID');
      runtime.registerCharacter({id:registryId,base:base.registryId,define:(b,kit)=>{
        const patch={...b};
        if(s.clothing){const g=garment(asset('clothing',s.clothing.id),kit);Object.assign(patch,g,{colors:{...b.colors,...d.wardrobe.colors}});if(d.wardrobe.shoes==='closed')patch.shoes=kit.closedShoes();}
        if(s.hair){const spec=asset('hair',s.hair.id);patch.hair=makeHair(spec,d);patch.backHair=spec.back;patch.backSkullColor='hair';}
        const faceParts=s.accessories.filter(r=>asset('accessory',r.id).anchor==='face');
        if(s.face||faceParts.length){patch.faceExtras=(p,c,n)=>(b.faceExtras?b.faceExtras(p,c,n):'')+(s.face?facial(asset('face',s.face.id),d,c):'')+faceParts.map(r=>accessory(asset('accessory',r.id),d,c)).join('');}
        const torsoParts=s.accessories.filter(r=>asset('accessory',r.id).anchor==='torso');
        if(torsoParts.length){const prior=patch.accessories;patch.accessories=(p,c,n)=>'<g id="'+p+'-accessories">'+(prior?prior(p,c,n).replace(new RegExp(' id="'+p+'-(?:accessories|phuKien)"','g'),''):'')+torsoParts.map(r=>accessory(asset('accessory',r.id),d,c)).join('')+'</g>';}
        return patch;
      }});
      registered.set(registryId,signature);
    }
    return {definition:d,selection:s,registryId,visualFingerprint:identity,baseFingerprint:d.visualFingerprint,wear:base.wear};
  }
  function create(host,definition,selection){const p=prepare(definition,selection);return {...runtime.createCharacter(host,{id:p.registryId,config:null,wear:p.wear}),...p};}
  return Object.freeze({prepare,create});
}
export function expressionTrack(actor,id){
  const {target}=asset('expression',id);
  if(!actor?.rig?.state||typeof actor.rig.reset!=='function')throw Error('actor rig required');
  actor.rig.reset();const state=actor.rig.state,initial=Object.fromEntries(Object.keys(target).map(k=>[k,state[k]]));
  if(Object.values(initial).some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error('unsupported expression state');
  return Object.freeze({seek(f){if(typeof f!=='number'||!Number.isFinite(f)||f<0||f>1)throw Error('invalid expression progress');const x=Math.min(f*3,1,(1-f)*3),mix=x*x*(3-2*x);for(const [k,v] of Object.entries(target))state[k]=initial[k]+(v-initial[k])*mix;actor.rig.render();return Object.fromEntries(Object.keys(target).map(k=>[k,state[k]]));}});
}
