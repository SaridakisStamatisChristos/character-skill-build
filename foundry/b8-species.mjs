// B8: additive original non-human morphologies on the existing RigThu IK engine.
// The registry is never mutated. Only trusted, versioned blueprints become SVG.
import {canonical,cleanData,sha256} from './core.mjs';
const B8=(()=>{
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const specs={
    red_fox:{base:'shiba',family:'dog',locomotion:'diagonal_trot',head:'fox',body:{hip:[145,224],shoulder:[235,220],thickness:23,front:[35,37,12],hind:[36,39,14,20],head:[25,-44,37],mouth:[15,.83],ear:[24,-27,15],tail:[84,23,24,.23,-20,-10]},shape:{headSize:.92,bodyLength:1.04,bodyThickness:1,legLength:1,tailLength:1,tailCurl:0,earSize:1},special:'sniff',interaction:'givePaw',mouth:'howl',mood:'curious'},
    tufted_lynx:{base:'cat',family:'cat',locomotion:'diagonal_trot',head:'lynx',body:{hip:[149,228],shoulder:[231,224],thickness:27,front:[33,35,15],hind:[34,36,17,23],head:[20,-44,39],mouth:[14.5,.78],ear:[20,-23,18],tail:[22,13,39,.2,-20,-8]},shape:{headSize:1.03,bodyLength:1,bodyThickness:1,legLength:1,tailLength:1,tailCurl:0,earSize:1},special:'slowBlink',interaction:'batToy',mouth:'meow',mood:'curious'},
    meadow_hare:{base:'rabbit',family:'rabbit',locomotion:'synchronous_hop',head:'hare',body:{hip:[153,232],shoulder:[229,239],thickness:25,front:[24,26,10],hind:[34,36,15,28],head:[18,-39,33],mouth:[13,.60],ear:[13,-30,-24],tail:[14,17,38,0,-18,-7]},shape:{headSize:.94,bodyLength:1,bodyThickness:1,legLength:1,tailLength:1,tailCurl:0,earSize:1},special:'hop',interaction:'eatCarrot',mouth:'noseTwitch',mood:'curious'}
  };
  const presets=[
    {id:'ace_b8_fern',displayName:'Fern the red fox',speciesId:'red_fox',seed:8101,scale:.76,palette:{fur:'#bd6337',furLight:'#f7e4c5',furDark:'#6c3e30',nose:'#302722',iris:'#6e4a31',earInner:'#e1b09c',outline:'#422b29',lineStroke:'#49332c'}},
    {id:'ace_b8_sable',displayName:'Sable the tufted lynx',speciesId:'tufted_lynx',seed:8102,scale:.82,palette:{fur:'#b89469',furLight:'#f0dfc0',furDark:'#78604b',stripes:'#846747',nose:'#49322f',iris:'#839854',earInner:'#cda593',outline:'#44372c',lineStroke:'#4a3c30'}},
    {id:'ace_b8_willow',displayName:'Willow the meadow hare',speciesId:'meadow_hare',seed:8103,scale:.67,palette:{fur:'#a68a72',furLight:'#f2e7d5',furDark:'#69594f',nose:'#9c6767',iris:'#44362e',earInner:'#d4aa9d',outline:'#493c35',lineStroke:'#4d4137'}}
  ];
  const colorKeys={fur:'long',furLight:'longSang',furDark:'longToi',stripes:'dom',nose:'mui',iris:'mat',earInner:'taiTrong',outline:'vien',lineStroke:'vienNet'};
  const profile=id=>{if(typeof id!=='string'||!own(specs,id))throw Error('unknown species '+String(id));return specs[id]};
  const digest=id=>sha256(canonical({speciesId:id,spec:profile(id)}));
  const keys=(o,list)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===[...list].sort().join(',');
  const publicId=s=>typeof s==='string'&&/^ace_b8_[a-z][a-z0-9_]{0,40}$/.test(s);
  function validate(input){
    const d=cleanData(input);
    if(!keys(d,['schemaVersion','id','revision','displayName','speciesId','profileDigest','seed','scale','palette','provenance'])||d.schemaVersion!==1||d.revision!==1||!publicId(d.id)||typeof d.displayName!=='string'||!/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,79}$/u.test(d.displayName)||!Number.isInteger(d.seed)||d.seed<0||d.seed>4294967295||typeof d.scale!=='number'||d.scale<.5||d.scale>1)throw Error('invalid B8 definition');
    if(d.profileDigest!==digest(d.speciesId))throw Error('species profile digest mismatch');
    if(!d.palette||typeof d.palette!=='object'||Array.isArray(d.palette)||Object.keys(d.palette).some(k=>!own(colorKeys,k))||Object.values(d.palette).some(v=>typeof v!=='string'||!/^#[0-9a-f]{6}$/.test(v))||!['fur','furLight','furDark','nose','iris','earInner','outline','lineStroke'].every(k=>own(d.palette,k)))throw Error('invalid palette');
    if(!keys(d.provenance,['author','license','source'])||d.provenance.license!=='MIT'||Object.values(d.provenance).some(x=>typeof x!=='string'||!x.trim()))throw Error('invalid provenance');
    return d;
  }
  function definitions(){return presets.map(p=>validate({...p,schemaVersion:1,revision:1,profileDigest:digest(p.speciesId),provenance:{author:'Aether Character Foundry',license:'MIT',source:'Original species morphology and head drawing on existing MIT quadruped IK rig'}}));}
  const actions=s=>['idle','walk','face','express','tiltHead','sitDown','standUp',s.special,s.interaction,s.mouth];
  function catalog(){return Object.keys(specs).map(id=>{const s=specs[id];return {speciesId:id,digest:digest(id),base:s.base,skeleton:'quadruped',motionFamily:s.locomotion,capabilities:[...new Set(actions(s))],naturalSpeech:false,attachmentPoints:['paw','eye','ear','chin','crown','scruff','back'],jointTopology:{legs:['tn','tx','sn','sx'],legSegments:2,head:1,ears:2,tailSegments:3},groundPlane:292,frame:[400,330],views:['stylized side with frontal face','mirrored opposite facing'],license:'MIT',status:'candidate'};});}
  const runtimeCheck=runtime=>{
    if(!runtime||runtime.VERSION!=='0.87.0'||typeof runtime.RigThu!=='function'||typeof runtime.sequence!=='function'||typeof runtime.list!=='function'||typeof runtime.seed!=='function')throw Error('B8 requires pinned VGCharacter 0.87.0');
  };
  function audit(runtime){
    runtimeCheck(runtime);const r=runtime.list();
    return {version:runtime.VERSION,species:Object.keys(r.pets).sort().map(id=>({id,family:runtime.RigThu.LOAI[id].loai,gait:runtime.RigThu.LOAI[id].gait==='hop'?'synchronous_hop':'diagonal_trot'})),actionFamilies:Object.fromEntries(Object.entries(r.petActions).map(([k,v])=>[k,[...new Set(v)].sort()]))};
  }
  function headDraw(s,base){
    return (p,m,nv)=>{
      if(!/^[a-zA-Z0-9_-]+$/.test(p))throw Error('invalid rig identifier');
      let svg=base.veDau(p,m,nv);
      for(const [side,g] of [['L',-1],['R',1]]){
        let content;
        if(s.head==='fox')content='<path d="M '+g*39+' -12 L '+g*36+' -65 Q '+g*34+' -70 '+g*30+' -65 L '+g*7+' -31 Z" fill="'+m.longToi+'"/><path d="M '+g*34+' -20 L '+g*31+' -51 L '+g*13+' -31 Z" fill="'+m.taiTrong+'"/>';
        else if(s.head==='lynx')content='<path d="M '+g*33+' -12 L '+g*29+' -50 L '+g*5+' -29 Z" fill="'+m.long+'"/><path d="M '+g*28+' -20 L '+g*26+' -42 L '+g*12+' -28 Z" fill="'+m.taiTrong+'"/><path d="M '+g*26+' -47 L '+g*29+' -65 L '+g*33+' -47 Z" fill="'+m.longToi+'"/>';
        else content='<path d="M '+g*7+' -30 C '+g*1+' -62 '+g*6+' -109 '+g*18+' -115 Q '+g*34+' -104 '+g*24+' -62 L '+g*20+' -30 Z" fill="'+m.long+'"/><path d="M '+g*10+' -39 Q '+g*9+' -84 '+g*18+' -103 Q '+g*25+' -88 '+g*19+' -40 Z" fill="'+m.taiTrong+'"/><path d="M '+g*12+' -104 Q '+g*18+' -119 '+g*24+' -109 L '+g*23+' -98 Z" fill="'+m.longToi+'"/>';
        const anchor='<g id="'+p+'-tai'+side+'">';
        const start=svg.indexOf(anchor),end=svg.indexOf('</g>',start);
        if(start<0||end<0)throw Error('pinned ear anchor missing');
        svg=svg.slice(0,start)+anchor+content+'</g>'+svg.slice(end+4);
      }
      const old=s.head==='fox'?'<ellipse rx="40" ry="36" fill="'+m.long+'"/>':s.head==='lynx'?'<ellipse rx="37" ry="32" fill="'+m.long+'"/>':'<ellipse rx="36" ry="32" fill="'+m.long+'"/>';
      if(!svg.includes(old))throw Error('pinned skull anchor missing');
      const skull=s.head==='fox'?'<path d="M -38 -12 Q -42 -32 -23 -37 Q 0 -45 23 -37 Q 42 -32 38 -12 L 43 7 L 34 21 L 18 32 Q 0 42 -18 32 L -34 21 L -43 7 Z" fill="'+m.long+'"/><path d="M -42 6 Q -24 7 -14 15 L 0 30 L 14 15 Q 24 7 42 6 L 32 24 L 15 34 Q 0 40 -15 34 L -32 24 Z" fill="'+m.longSang+'"/>':s.head==='lynx'?'<path d="M -37 -13 Q -44 -36 0 -35 Q 44 -36 37 -13 L 44 2 L 37 10 L 45 14 L 30 21 L 23 32 Q 0 39 -23 32 L -30 21 L -45 14 L -37 10 L -44 2 Z" fill="'+m.long+'"/><path d="M -41 7 L -24 12 L -18 26 L -30 23 L -44 15 Z M 41 7 L 24 12 L 18 26 L 30 23 L 44 15 Z" fill="'+m.longSang+'"/>':'<path d="M -31 -15 Q -30 -35 0 -36 Q 30 -35 31 -15 Q 37 8 24 24 Q 0 37 -24 24 Q -37 8 -31 -15 Z" fill="'+m.long+'"/><path d="M -27 12 Q -12 7 0 17 Q 12 7 27 12 Q 18 29 0 30 Q -18 29 -27 12 Z" fill="'+m.longSang+'"/>';
      return svg.replace(old,skull);
    };
  }
  function blueprint(runtime,input){
    runtimeCheck(runtime);const d=validate(input),s=profile(d.speciesId),base=runtime.RigThu.LOAI[s.base],b=s.body;
    if(!base||base.loai!==s.family||typeof base.veDau!=='function')throw Error('pinned species rig unavailable');
    const {hip,shoulder,thickness,front,hind,head,mouth,ear,tail}=b;
    const def={...base,ten:d.displayName,loai:s.family,H0:{x:hip[0],y:hip[1]},S0:{x:shoulder[0],y:shoulder[1]},dayThan:thickness,chanT:{a:front[0],b:front[1],rong:front[2]},chanS:{a:hind[0],b:hind[1],rong:hind[2],dui:hind[3]},dau:{dx:head[0],dy:head[1],r:head[2]},mom:{y:mouth[0],co:mouth[1]},taiTam:[ear[0],ear[1]],taiGoc:ear[2],duoi:{dai:tail[0],rong:tail[1],goc:tail[2],cong:tail[3],dx:tail[4],dy:tail[5]},shape:{...s.shape},nghi:{...base.nghi,ngoi:0},mau:{...base.mau,...Object.fromEntries(Object.entries(d.palette).map(([k,v])=>[colorKeys[k],v]))},veDau:headDraw(s,base)};
    // Keep anatomy and gait tied to the declared parent motion family.
    if(s.family==='rabbit')def.gait='hop';else delete def.gait;
    return def;
  }
  function validateAction(input,name,args=[]){
    const d=validate(input),s=profile(d.speciesId);
    if(!actions(s).includes(name)||!Array.isArray(args))throw Error('unsupported species action: '+String(name));
    const a=cleanData(args),bounded=(x,lo,hi)=>typeof x==='number'&&x>=lo&&x<=hi;
    if(name==='idle'){if(a.length!==1||!bounded(a[0],.5,8))throw Error('idle seconds out of range');}
    else if(name==='walk'){if(a.length!==2||!Number.isInteger(a[0])||a[0]<2||a[0]>8||!bounded(a[1],-120,120))throw Error('walk steps or distance out of range');}
    else if(name==='face'){if(a.length!==1||!['left','right'].includes(a[0]))throw Error('face direction');}
    else if(name==='express'){if(a.length!==2||!['curious','happy','sleepy','sad'].includes(a[0])||!bounded(a[1],.5,3))throw Error('mood or hold out of range');}
    else if(name==='hop'||name==='batToy'||name==='eatCarrot'){if(a.length!==1||!Number.isInteger(a[0])||a[0]<1||a[0]>3)throw Error('interaction repetitions out of range');}
    else if(a.length!==0)throw Error('unexpected action arguments');
    return [name,...a];
  }
  function createAdapter(runtime){
    runtimeCheck(runtime);const identities=new Map();
    function prepare(input){
      const d=validate(input),s=profile(d.speciesId),known=runtime.list().petActions[s.family];
      if(!Array.isArray(known)||actions(s).some(a=>!known.includes(a)))throw Error('missing parent action capability');
      const signature=canonical(d);
      if(identities.has(d.id)&&identities.get(d.id)!==signature)throw Error('immutable B8 identity conflict');
      const def=blueprint(runtime,d);
      identities.set(d.id,signature);
      return {definition:d,blueprint:def,metadata:catalog().find(x=>x.speciesId===d.speciesId),visualFingerprint:sha256(canonical({species:d.profileDigest,palette:d.palette}))};
    }
    function create(host,input){
      const p=prepare(input);
      if(!host||!host.style||typeof host.querySelector!=='function')throw Error('DOM host required');
      host.style.aspectRatio='400/330';
      const rig=new runtime.RigThu(host,p.blueprint);rig.publicId=p.definition.id;
      const run=steps=>{
        if(!Array.isArray(steps)||!steps.length||steps.length>32)throw Error('bounded action sequence required');
        const validated=steps.map(s=>{if(!Array.isArray(s)||!s.length)throw Error('explicit action tuple required');return validateAction(p.definition,s[0],s.slice(1));});
        runtime.seed(p.definition.seed);
        return runtime.sequence(rig,validated,{breathe:false});
      };
      return Object.freeze({rig,characterId:p.definition.id,definition:p.definition,metadata:p.metadata,visualFingerprint:p.visualFingerprint,sequence:run});
    }
    return Object.freeze({prepare,create,audit:()=>audit(runtime)});
  }
  return Object.freeze({definitions,validate,catalog,blueprint,audit,validateAction,createAdapter});
})();
export const createSpeciesAdapter=B8.createAdapter;
export const speciesCatalog=B8.catalog;
export const speciesPresets=B8.definitions;
export const validateSpeciesPreset=B8.validate;
export const auditSpeciesRuntime=B8.audit;
export const validateSpeciesAction=B8.validateAction;
