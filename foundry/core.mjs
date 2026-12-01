export function sha256(text) {
  // Standard SHA-256 over UTF-8. Portable and synchronous for ESM/IIFE adapters.
  if(typeof text!=="string") throw new TypeError("expected text");
  const bytes=[];
  for(const char of text){
    let c=char.codePointAt(0);
    if(c>=0xd800&&c<=0xdfff) throw new TypeError("unpaired surrogate");
    if(c<128)bytes.push(c);
    else if(c<2048)bytes.push(192|(c>>6),128|(c&63));
    else if(c<65536)bytes.push(224|(c>>12),128|((c>>6)&63),128|(c&63));
    else bytes.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63));
  }
  const bitLength=bytes.length*8;
  bytes.push(128);while(bytes.length%64!==56)bytes.push(0);
  const hi=Math.floor(bitLength/4294967296),lo=bitLength>>>0;
  for(const n of [hi,lo])for(let i=24;i>=0;i-=8)bytes.push((n>>>i)&255);
  const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],w=new Uint32Array(64);
  const r=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let offset=0;offset<bytes.length;offset+=64){
    for(let i=0;i<16;i++){const j=offset+i*4;w[i]=(bytes[j]<<24)|(bytes[j+1]<<16)|(bytes[j+2]<<8)|bytes[j+3]}
    for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(b,17)^r(b,19)^(b>>>10)))>>>0}
    let [a,b,c,d,e,f,g,j]=h;
    for(let i=0;i<64;i++){const t1=(j+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0,t2=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))>>>0;j=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0}
    [a,b,c,d,e,f,g,j].forEach((v,i)=>h[i]=(h[i]+v)>>>0);
  }
  return h.map(v=>v.toString(16).padStart(8,"0")).join("");
}

export function cleanData(value) {
  // Clone plain JSON data only. Do not invoke accessors or inherited properties.
  let count=0;const active=new Set(), forbidden=new Set(["__proto__","prototype","constructor"]);
  function visit(v,depth,path){
    if(++count>20000||depth>32)throw new Error(path+": document too complex");
    if(v===null||typeof v==="boolean")return v;
    if(typeof v==="number"){if(!Number.isFinite(v))throw new Error(path+": non-finite number");return Object.is(v,-0)?0:v}
    if(typeof v==="string"){if(v.length>4096||/[\u0000-\u001f\u007f]/.test(v)||/[\ud800-\udfff]/u.test(v))throw new Error(path+": invalid string");return v}
    if(typeof v!=="object")throw new Error(path+": JSON data required");
    if(active.has(v))throw new Error(path+": cyclic data");active.add(v);
    let out;
    if(Array.isArray(v)){
      if(Object.getPrototypeOf(v)!==Array.prototype||v.length>512||Reflect.ownKeys(v).length!==v.length+1)throw new Error(path+": invalid array");
      out=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!("value" in d)||!d.enumerable)throw new Error(path+": sparse/accessor array");out.push(visit(d.value,depth+1,path+"["+i+"]"))}
    }else{
      const p=Object.getPrototypeOf(v);if(p!==Object.prototype&&p!==null)throw new Error(path+": plain object required");
      out={};for(const key of Reflect.ownKeys(v)){if(typeof key!=="string"||forbidden.has(key)||key.length>100)throw new Error(path+": forbidden key");const d=Object.getOwnPropertyDescriptor(v,key);if(!d||!("value" in d)||!d.enumerable)throw new Error(path+": accessor/non-enumerable property");out[key]=visit(d.value,depth+1,path+"."+key)}
    }
    active.delete(v);return out;
  }
  return visit(value,0,"$");
}

export function canonical(value) {
  const clean=cleanData(value);
  function emit(v){
    if(v===null||typeof v!=="object")return JSON.stringify(v);
    if(Array.isArray(v))return "["+v.map(emit).join(",")+"]";
    return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+emit(v[k])).join(",")+"}";
  }
  return emit(clean);
}

export function parseDefinition(text) {
  if(typeof text!=="string"||text.length>262144)throw new Error("definition must be JSON text up to 256 KiB (UTF-16 code units)");
  // Detect duplicate object keys before JSON.parse loses them. The scanner
  // recognizes the JSON grammar and validates decoded keys, including escapes.
  let i=0;const ws=()=>{while(i<text.length&&/[ \t\r\n]/.test(text[i]))i++};
  function string(){ws();if(text[i]!=='"')throw new Error("expected JSON string");const start=i++;while(i<text.length){const c=text[i++];if(c==="\\"){i++;continue}if(c==='"')return JSON.parse(text.slice(start,i))}throw new Error("unterminated JSON string")}
  function value(depth){if(depth>32)throw new Error("JSON too deep");ws();const c=text[i];
    if(c==="{"){i++;ws();const keys=new Set();if(text[i]==="}"){i++;return}while(true){const k=string();if(keys.has(k))throw new Error("duplicate JSON key: "+k);keys.add(k);ws();if(text[i++]!==":")throw new Error("expected colon");value(depth+1);ws();const x=text[i++];if(x==="}")return;if(x!==",")throw new Error("expected comma")}}
    if(c==="["){i++;ws();if(text[i]==="]"){i++;return}while(true){value(depth+1);ws();const x=text[i++];if(x==="]")return;if(x!==",")throw new Error("expected comma")}}
    if(c==='"'){string();return}const match=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(i));if(!match)throw new Error("invalid JSON value");i+=match[0].length;
  }
  value(0);ws();if(i!==text.length)throw new Error("trailing JSON data");return cleanData(JSON.parse(text));
}

export function createFoundry(manifest) {
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),fail=(p,m)=>{throw new Error(p+": "+m)};
  const object=(v,p)=>{if(!v||typeof v!=="object"||Array.isArray(v))fail(p,"object required");return v};
  const keys=(v,allowed,p)=>{object(v,p);for(const k of Object.keys(v))if(!allowed.includes(k))fail(p+"."+k,"unknown field")};
  const required=(v,names,p)=>{for(const n of names)if(!own(v,n))fail(p+"."+n,"required")};
  const choose=(v,options,p)=>{if(!options.includes(v))fail(p,"expected "+options.join(", "));return v};
  const num=(v,min,max,p,integer=false)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))fail(p,"number outside allowed bounds");return v};
  const id=(v,p)=>{if(typeof v!=="string"||!/^[a-z][a-z0-9_]{0,63}$/.test(v)||["constructor","prototype","__proto__"].includes(v))fail(p,"invalid identifier");return v};
  const label=(v,p,max=100)=>{if(typeof v!=="string"||v.length<1||v.length>max||v!==v.trim()||!/^[\p{L}\p{N}][\p{L}\p{N} .,_()'’\-]*$/u.test(v))fail(p,"invalid plain-text label");return v};
  const unique=(v,p,max=32)=>{if(!Array.isArray(v)||v.length>max||new Set(v).size!==v.length)fail(p,"bounded unique array required");return v};
  const numberMap=(v,ranges,p)=>{keys(v,Object.keys(ranges),p);for(const [k,n] of Object.entries(v))num(n,...ranges[k],p+"."+k)};
  const personProps={headSize:[.7,2],neckDrop:[0,30],torsoScale:[.5,1.5],legScale:[.35,1.4],torsoWidth:[.5,1.6],upperArmLength:[.5,1.6],forearmLength:[.4,1.5],armThickness:[.4,1.6],handSize:[.5,1.5],thighLength:[.6,1.8],shinLength:[.6,1.8],legThickness:[.5,1.6],legGap:[5,30],footSize:[.5,1.6],stoop:[0,1]};
  const face={halfWidth:[32,64],crownHeight:[35,80],chinLength:[32,80],widestY:[-30,20],foreheadSquareness:[-1,1],jawSquareness:[-1,1],foreheadWidth:[.65,1.4],chinWidth:[.65,1.4]};
  const brows={halfLength:[5,18],thickness:[1,8],arch:[-4,9],taper:[0,1],slant:[-8,8]};
  const features={eyeSpacing:[10,30],eyeY:[-15,20],eyeSize:[.5,1.6],noseOffsetY:[-10,25],noseSize:[.5,1.8],mouthY:[15,45],mouthWidth:[.5,1.8],browSpacing:[10,30],browY:[-30,0]};
  const petShape=Object.fromEntries(["headSize","bodyLength","bodyThickness","legLength","tailLength","earSize"].map(k=>[k,[.6,1.6]]));petShape.tailCurl=[-1,2];
  const poseRanges={headTilt:[-35,35],upperArmL:[-120,120],upperArmR:[-120,120],forearmL:[-150,150],forearmR:[-150,150],smile:[-1,1],mouthOpen:[0,1],eyesClosed:[0,1],lookX:[-1,1],lookY:[-1,1]};
  const petPoseRanges={headTilt:[-35,35],smile:[-1,1],mouthOpen:[0,1],eyesClosed:[0,1],lookX:[-1,1],lookY:[-1,1],tail:[-60,60]};
  const paletteHuman=["skin","skinShadow","hair","hairHighlight","iris","lips","cheeks","brows","outline","lineStroke"];
  const palettePet=["fur","furLight","furDark","stripes","nose","earInner","patches","iris","outline","lineStroke"];
  const paletteWear=["top","topShadow","trousers","shoes","accent","innerShirt","buttons","tie","drawstrings","skirt","collar","tag"];
  const colorMap=(v,allowed,p)=>{keys(v,allowed,p);for(const [k,c] of Object.entries(v))if(typeof c!=="string"||!/^#[0-9a-f]{6}$/.test(c))fail(p+"."+k,"expected lowercase #rrggbb")};
  const bodyChoices=["child","teen","adult","tall","stocky"],hairChoices=["crop","sidePart","bob","long","ponytail","bun","pigtails","curly","spiky","tufts","bald"],outfits=["tee","shirt","dress","hoodie","suit","plainCoat","scrubs","coat","pawTunic"];
  const petSpecies=["dog","shiba","corgi","poodle","husky","black_dog","cat","orange_cat","black_cat","white_cat","calico","rabbit"];
  const petFamily=s=>s==="rabbit"?"rabbit":["cat","orange_cat","black_cat","white_cat","calico"].includes(s)?"cat":"dog";
  const catalog=cleanData(manifest);keys(catalog,["schemaVersion","assets"],"manifest");required(catalog,["schemaVersion","assets"],"manifest");if(catalog.schemaVersion!==1)fail("manifest","unsupported schema");
  object(catalog.assets,"manifest.assets");
  function assetRef(logical,slot){const a=catalog.assets[logical];if(!own(catalog.assets,logical)||a.slot!==slot||!/^[0-9a-f]{64}$/.test(a.digest))fail("assets", "missing or invalid trusted asset "+logical);return {id:logical,digest:a.digest,slot}}
  const actionContracts={idle:{family:"rest",parameters:["seconds"],dependencies:[]},wave:{family:"gesture",parameters:["hand"],dependencies:[]},walk:{family:"locomotion",parameters:["steps","distance"],dependencies:[]},nod:{family:"gesture",parameters:[],dependencies:[]},express:{family:"expression",parameters:["expression","hold"],dependencies:[]},wagTail:{family:"gesture",parameters:[],dependencies:[]},tiltHead:{family:"gesture",parameters:[],dependencies:[]},hop:{family:"locomotion",parameters:[],dependencies:[]},meow:{family:"expression",parameters:[],dependencies:[]},purr:{family:"expression",parameters:[],dependencies:[]},sitDown:{family:"stance",parameters:[],dependencies:[]},standUp:{family:"stance",parameters:[],dependencies:[]}};
  const top=["schemaVersion","characterId","revision","displayName","family","species","baseRig","extends","provenance","seed","morphology","wardrobe","voice","acting","capabilities","assets","visualFingerprint"];
  const mandatory=top.filter(k=>!["extends","assets","visualFingerprint"].includes(k));
  function migrate(input){const d=cleanData(input);object(d,"definition");if(d.schemaVersion===0){if(own(d,"characterId")||own(d,"revision"))fail("schemaVersion","ambiguous legacy identity");d.characterId=d.id;d.revision=d.version;delete d.id;delete d.version;d.schemaVersion=1}if(d.schemaVersion!==1)fail("schemaVersion","unsupported version");keys(d,top,"definition");required(d,["characterId","revision","displayName","provenance","seed"],"definition");id(d.characterId,"characterId");if(!d.characterId.startsWith("ace_")||d.characterId.length<5)fail("characterId","must use ace_ namespace");num(d.revision,1,2147483647,"revision",true);return d}
  function validateFull(raw){
    const d=cleanData(raw);keys(d,top,"definition");required(d,mandatory,"definition");
    label(d.displayName,"displayName",80);choose(d.family,["human","pet"],"family");
    const human=d.family==="human";
    choose(d.species,human?["human"]:petSpecies,"species");
    choose(d.baseRig,human?["default"]:[d.species],"baseRig");
    num(d.seed,0,4294967295,"seed",true);
    keys(d.provenance,["author","license","source"],"provenance");required(d.provenance,["author","license","source"],"provenance");
    label(d.provenance.author,"provenance.author");label(d.provenance.license,"provenance.license",80);label(d.provenance.source,"provenance.source",160);
    const m=d.morphology;
    keys(m,human?["bodyPreset","hairPreset","proportions","faceShape","brows","features","colors","faceDetail"]:["shape","colors"],"morphology");
    required(m,human?["bodyPreset","hairPreset","proportions","faceShape","brows","features","colors","faceDetail"]:["shape","colors"],"morphology");
    const assets=[assetRef(human?"base:default":"species:"+d.species,"base")];
    if(human){
      choose(m.bodyPreset,bodyChoices,"bodyPreset");choose(m.hairPreset,hairChoices,"hairPreset");
      choose(m.faceDetail,["none","roundGlasses","wrinkles","shortBeard","moustache"],"faceDetail");
      numberMap(m.proportions,personProps,"proportions");numberMap(m.faceShape,face,"faceShape");numberMap(m.brows,brows,"brows");numberMap(m.features,features,"features");
      colorMap(m.colors,paletteHuman,"morphology.colors");required(m.colors,["skin","skinShadow","hair","hairHighlight","iris"],"morphology.colors");
      assets.push(assetRef("body:"+m.bodyPreset,"body"),assetRef("hair:"+m.hairPreset,"hair"));
      if(m.faceDetail!=="none")assets.push(assetRef("face:"+m.faceDetail,"face"));
    }else{numberMap(m.shape,petShape,"shape");colorMap(m.colors,palettePet,"morphology.colors");required(m.colors,["fur","furLight","furDark"],"morphology.colors")}
    const w=d.wardrobe;
    keys(w,["outfitId","shoes","accessories","colors"],"wardrobe");required(w,["outfitId","shoes","accessories","colors"],"wardrobe");
    choose(w.outfitId,human?outfits:["none"],"wardrobe.outfitId");
    choose(w.shoes,human?["outfit","closed"]:["none"],"wardrobe.shoes");
    if(human)assets.push(assetRef("outfit:"+w.outfitId,"outfit"));if(w.shoes==="closed")assets.push(assetRef("shoes:closed","shoes"));
    const occupied=new Set();
    for(const a of unique(w.accessories,"wardrobe.accessories",5)){
      keys(a,["id","slot","zOrder"],"accessory");required(a,["id","slot","zOrder"],"accessory");
      const map=human?{mask:["face_wear",10],gloves:["hands",20],cap:["head_wear",30]}:{cone:["head_wear",10],bandage:["foreleg",20]};
      if(!own(map,a.id)||a.slot!==map[a.id][0]||a.zOrder!==map[a.id][1]||occupied.has(a.slot))fail("accessory","unsupported slot, conflict or z-order");
      occupied.add(a.slot);assets.push(assetRef("wear:"+a.id,a.slot));
    }
    w.accessories.sort((a,b)=>a.zOrder-b.zOrder);
    colorMap(w.colors,human?paletteWear:["collar","tag"],"wardrobe.colors");
    if(human)required(w.colors,["top","topShadow","trousers","shoes"],"wardrobe.colors");
    const voice=d.voice;keys(voice,["voiceId","language","rate","style"],"voice");required(voice,["voiceId","language","rate","style"],"voice");id(voice.voiceId,"voice.voiceId");
    if(typeof voice.language!=="string"||!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(voice.language))fail("voice.language","invalid language tag");num(voice.rate,.5,2,"voice.rate");label(voice.style,"voice.style",40);
    const acting=d.acting;keys(acting,["defaultPose","expression","motionRanges","handedness","tags"],"acting");required(acting,["defaultPose","expression","motionRanges","handedness","tags"],"acting");
    const ranges=human?poseRanges:petPoseRanges;
    numberMap(acting.defaultPose,ranges,"acting.defaultPose");
    choose(acting.handedness,human?["left","right","ambidextrous"]:["none"],"acting.handedness");
    id(acting.expression,"acting.expression");if(!human&&acting.expression!=="neutral")fail("acting.expression","pet Foundry v1 supports neutral expression metadata only");for(const tag of unique(acting.tags,"acting.tags",12))id(tag,"acting.tags");
    keys(acting.motionRanges,Object.keys(ranges),"acting.motionRanges");
    for(const [joint,range] of Object.entries(acting.motionRanges)){if(!Array.isArray(range)||range.length!==2)fail(joint,"range pair required");num(range[0],...ranges[joint],joint);num(range[1],...ranges[joint],joint);if(range[0]>range[1]||(own(acting.defaultPose,joint)&&(acting.defaultPose[joint]<range[0]||acting.defaultPose[joint]>range[1])))fail(joint,"invalid motion range or default pose")}
    const cap=d.capabilities;keys(cap,["skeleton","actions","slots"],"capabilities");required(cap,["skeleton","actions","slots"],"capabilities");
    choose(cap.skeleton,human?["biped"]:["quadruped"],"capabilities.skeleton");
    const allowedActions=human?["idle","wave","walk","nod","express","sitDown","standUp"]:["idle","walk","tiltHead","sitDown","standUp",...(petFamily(d.species)==="dog"?["wagTail"]:petFamily(d.species)==="cat"?["meow","purr"]:["hop"])];
    for(const a of unique(cap.actions,"capabilities.actions",100)){if(typeof a!=="string"||!own(actionContracts,a)||!allowedActions.includes(a))fail("capabilities.actions","unsupported action for Foundry v1 rig: "+a)}
    if(!cap.actions.length)fail("capabilities.actions","at least one declared action required");
    const allowedSlots=human?["head_wear","face_wear","hands","held_left","held_right"]:["head_wear","foreleg"];
    for(const slot of unique(cap.slots,"capabilities.slots"))choose(slot,allowedSlots,"capabilities.slots");
    for(const slot of occupied)if(!cap.slots.includes(slot))fail("capabilities.slots","wardrobe slot not declared: "+slot);
    // Canonical arrays have stable ordering, independent of input map ordering.
    cap.actions.sort();cap.slots.sort();acting.tags.sort();assets.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    if(own(d,"assets")&&canonical(d.assets)!==canonical(assets))fail("assets","asset reference or digest mismatch");
    d.assets=assets;
    const fp=sha256(canonical({family:d.family,species:d.species,baseRig:d.baseRig,morphology:m,assets:assets.filter(a=>["base","body","hair","face"].includes(a.slot))}));
    if(own(d,"visualFingerprint")&&d.visualFingerprint!==fp)fail("visualFingerprint","appearance fingerprint mismatch");
    d.visualFingerprint=fp;delete d.extends;return d;
  }
  function merge(base,over){
    if(!base||!over||typeof base!=="object"||typeof over!=="object"||Array.isArray(base)||Array.isArray(over))return over;
    const result={...base};for(const [k,v] of Object.entries(over))result[k]=own(base,k)?merge(base[k],v):v;return result;
  }
  function resolveAll(inputs){
    if(!Array.isArray(inputs)||inputs.length>256)fail("catalog","bounded definition array required");
    const raw=new Map(),done=new Map(),active=new Set();
    for(const input of inputs){const d=migrate(input);if(raw.has(d.characterId))fail("catalog","duplicate characterId "+d.characterId);raw.set(d.characterId,d)}
    function resolve(key){
      if(done.has(key))return done.get(key);if(active.has(key))fail("extends","inheritance cycle at "+key);if(!raw.has(key))fail("extends","missing base "+key);
      active.add(key);let d=raw.get(key);
      if(own(d,"extends")){
        keys(d.extends,["characterId","revision"],"extends");required(d.extends,["characterId","revision"],"extends");id(d.extends.characterId,"extends.characterId");num(d.extends.revision,1,2147483647,"extends.revision",true);
        const base=resolve(d.extends.characterId);if(base.revision!==d.extends.revision)fail("extends","base revision mismatch");
        if((own(d,"family")&&d.family!==base.family)||(own(d,"species")&&d.species!==base.species)||(own(d,"baseRig")&&d.baseRig!==base.baseRig))fail("extends","cannot switch skeleton or base rig");
        const inherited={...base};delete inherited.assets;delete inherited.visualFingerprint;
        d=merge(inherited,d);
      }
      const result=validateFull(d);active.delete(key);done.set(key,result);return result;
    }
    return [...raw.keys()].sort().map(resolve);
  }
  function validate(input,bases=[]){const d=migrate(input);return resolveAll([...bases,d]).find(x=>x.characterId===d.characterId)}
  function exportDefinition(input,bases=[]){return canonical(validate(input,bases))+"\n"}
  function importDefinition(text,bases=[]){return validate(parseDefinition(text),bases)}
  function search(inputs,query=""){if(typeof query!=="string"||query.length>100)fail("query","invalid query");const q=query.toLowerCase();return resolveAll(inputs).filter(d=>[d.characterId,d.displayName,d.family,d.species,...d.acting.tags].some(s=>s.toLowerCase().includes(q)))}
  function generate({seed,characterId,displayName,author="Aether Character Foundry"}){
    num(seed,0,4294967295,"seed",true);let state=(seed^0x9e3779b9)>>>0;if(!state)state=1;
    const next=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0};
    const pick=arr=>arr[next()%arr.length];
    const skin=pick([["#eabf9c","#cf9b78"],["#c58b65","#955d43"],["#8b5a40","#653d2c"],["#f2d3b5","#d8a98b"]]);
    const hair=pick([["#272120","#514542"],["#71482e","#ac7448"],["#b8b4b1","#e4dfdb"],["#3b2b1f","#674d35"]]);
    const clothes=pick([["#335c81","#24405c"],["#ad6249","#814733"],["#597b58","#405b40"],["#635381","#473b5e"]]);
    const generated={schemaVersion:1,characterId,revision:1,displayName,family:"human",species:"human",baseRig:"default",seed,provenance:{author,license:"MIT",source:"Seeded combination of existing rig templates"},morphology:{bodyPreset:pick(bodyChoices),hairPreset:pick(hairChoices),faceDetail:"none",proportions:{torsoWidth:(85+next()%31)/100},faceShape:{halfWidth:40+next()%13,chinLength:44+next()%15},brows:{},features:{},colors:{skin:skin[0],skinShadow:skin[1],hair:hair[0],hairHighlight:hair[1],iris:pick(["#3b3027","#514c35","#415d70"])}},wardrobe:{outfitId:pick(["tee","shirt","hoodie","suit"]),shoes:"outfit",accessories:[],colors:{top:clothes[0],topShadow:clothes[1],trousers:"#303640",shoes:"#292727"}},voice:{voiceId:"unassigned",language:"en",rate:1,style:"Neutral"},acting:{defaultPose:{},expression:"neutral",motionRanges:{},handedness:"right",tags:["generated"]},capabilities:{skeleton:"biped",actions:["idle","wave","walk","express"],slots:["head_wear","face_wear","hands","held_left","held_right"]}};
    return validate(generated);
  }
  function sceneState(input,definition){
    const s=cleanData(input),d=validate(definition);
    keys(s,["x","y","scale","facing","pose","mood","heldObjects","costume","lighting","camera"],"sceneState");
    required(s,["x","y","scale","facing","pose","mood","heldObjects","costume","lighting","camera"],"sceneState");
    num(s.x,-100000,100000,"x");num(s.y,-100000,100000,"y");num(s.scale,.05,20,"scale");choose(s.facing,[-1,1],"facing");numberMap(s.pose,d.family==="human"?poseRanges:petPoseRanges,"pose");id(s.mood,"mood");id(s.costume,"costume");id(s.lighting,"lighting");id(s.camera,"camera");
    keys(s.heldObjects,d.family==="human"?["L","R"]:[],"heldObjects");for(const [side,item] of Object.entries(s.heldObjects)){if(!d.capabilities.slots.includes(side==="L"?"held_left":"held_right"))fail("heldObjects","undeclared hand");id(item,"heldObject")}
    return s;
  }
  function capabilities(definition,runtime){const d=validate(definition),list=runtime.list();const human=d.family==="human",actions=human?list.personActions:list.petActions[petFamily(d.species)];
    if(!Array.isArray(actions))fail("runtime","missing action registry");
    const unsupported=d.capabilities.actions.filter(a=>!actions.includes(a));if(unsupported.length)fail("capabilities.actions","unsupported action "+unsupported.join(", "));
    if(human&&d.acting.expression!=="neutral"&&!list.expressions.includes(d.acting.expression))fail("acting.expression","unknown expression");
    if(!human&&d.acting.expression!=="neutral")fail("acting.expression","pet expression metadata currently supports neutral only");
    return {characterId:d.characterId,revision:d.revision,skeleton:d.capabilities.skeleton,actions:[...d.capabilities.actions],slots:[...d.capabilities.slots],runtimeActions:[...new Set(actions)].sort(),actionContracts:Object.fromEntries(d.capabilities.actions.map(a=>[a,cleanData(actionContracts[a])])),voice:cleanData(d.voice),visualFingerprint:d.visualFingerprint};
  }
  function withWardrobe(definition,wardrobe){const d=validate(definition);delete d.assets;d.wardrobe=cleanData(wardrobe);return validate(d)}
  return Object.freeze({validate,resolveAll,exportDefinition,importDefinition,search,generate,sceneState,capabilities,withWardrobe});
}

export function createRuntimeAdapter(foundry,runtime){
  if(!runtime||typeof runtime.list!=="function"||typeof runtime.registerCharacter!=="function"||typeof runtime.createCharacter!=="function"||typeof runtime.createPet!=="function")throw new TypeError("VGCharacter runtime required");
  const registered=new Map(),identities=new Map();
  function prepare(definition){
    const d=foundry.validate(definition);const meta=foundry.capabilities(d,runtime),m=d.morphology,w=d.wardrobe;
    const wear=w.accessories.map(a=>a.id);
    const identity={...d};delete identity.wardrobe;delete identity.assets;
    const identitySignature=canonical(identity);
    if(identities.has(d.characterId)&&identities.get(d.characterId)!==identitySignature)throw new Error("immutable identity/revision conflict");
    const registryId=d.family==="human"?d.characterId+"_w"+sha256(canonical(w)):d.species;
    if(d.family==="pet"){
      if(!Object.prototype.hasOwnProperty.call(runtime.list().pets,d.species))throw new Error("unknown runtime pet species");
      const config={shape:m.shape,colors:{...m.colors,...w.colors}};
      const issues=runtime.validateConfig(config,"pet");if(issues.length)throw new Error(issues.join("; "));
      identities.set(d.characterId,identitySignature);return {d,meta,wear,config,registryId};
    }
    // A runtime registration is immutable. Different costumes/revisions require a new
    // isolated adapter/runtime; never replace the identity behind an existing id.
    const signature=canonical(d);
    if(registered.has(registryId)){
      if(registered.get(registryId)!==signature)throw new Error("registered identity revision/content conflict");
      return {d,meta,wear,config:null,registryId};
    }
    if(Object.prototype.hasOwnProperty.call(runtime.list().people,registryId))throw new Error("runtime ID already occupied");
    runtime.registerCharacter({id:registryId,base:d.baseRig,define:(base,kit)=>{
      const body=kit.bodies[m.bodyPreset],outfit=kit.outfits[w.outfitId],hair=kit.hair[m.hairPreset];
      if(!body||!outfit||typeof hair!=="function")throw new Error("trusted template unavailable");
      const def={...base,...outfit,...body,...m.proportions,...m.features,name:d.displayName,hair:hair(),faceShape:{...base.faceShape,...m.faceShape},brows:{...base.brows,...m.brows},colors:{...base.colors,...outfit.colors,...m.colors,...w.colors},restPose:{...base.restPose,...d.acting.defaultPose}};
      if(w.shoes==="closed")def.shoes=kit.closedShoes();
      if(m.hairPreset==="bald")def.backHair="none";
      if(m.faceDetail==="roundGlasses"||m.faceDetail==="wrinkles")def.faceExtras=(p,c)=>kit.parts[m.faceDetail](c);
      else if(m.faceDetail==="shortBeard"||m.faceDetail==="moustache")def.beard=(p,c)=>kit.parts[m.faceDetail](c);
      return def;
    }});
    registered.set(registryId,signature);identities.set(d.characterId,identitySignature);return {d,meta,wear,config:null,registryId};
  }
  function create(host,definition){
    const p=prepare(definition),d=p.d;
    const actor=d.family==="human"?runtime.createCharacter(host,{id:p.registryId,config:null,wear:p.wear}):runtime.createPet(host,{species:d.species,config:p.config,wear:p.wear});
    if(d.family==="pet"&&Object.keys(d.acting.defaultPose).length){for(const [k,v] of Object.entries(d.acting.defaultPose))actor.rig.state[k]=v;actor.rig.render()}
    const assertAction=name=>{if(!p.meta.actions.includes(name)||!actor.rig.actions.includes(name))throw new Error("unsupported action: "+name);return name};
    return Object.freeze({...actor,characterId:d.characterId,registryId:p.registryId,definition:d,metadata:p.meta,assertAction});
  }
  return Object.freeze({prepare,create,preview: create});
}
