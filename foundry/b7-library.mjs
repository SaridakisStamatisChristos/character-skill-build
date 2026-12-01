import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createFoundry,canonical,parseDefinition,cleanData} from './core.mjs';

const exact=(value,keys,label)=>{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join('|')!==[...keys].sort().join('|'))throw Error('invalid '+label+' fields');
};
const nonempty=(v,label)=>{if(typeof v!=='string'||!v.trim()||v.length>300)throw Error('invalid '+label);};
const equal=(a,b)=>canonical(a)===canonical(b);

export function createPeopleLibrary(foundry,definitions,metadata){
  const cast=foundry.resolveAll(definitions),m=cleanData(metadata);
  exact(m,['schemaVersion','collectionId','status','source','entries','bodyProfiles'],'collection');
  if(m.schemaVersion!==1||m.collectionId!=='b7_people_pilot'||m.status!=='candidate_pending_visual_review'||cast.length!==12||!Array.isArray(m.entries)||!Array.isArray(m.bodyProfiles)||m.entries.length!==12||m.bodyProfiles.length!==12)throw Error('invalid pilot collection');
  nonempty(m.source,'source');
  const actors=new Map(cast.map(d=>[d.characterId,d])),profiles=new Map(),entries=new Map(),usedProfiles=new Set();
  for(const p of m.bodyProfiles){
    exact(p,['id','family','basePreset','proportions','license','source','variation'],'body profile');
    if(!/^b7_body_[a-z0-9_]+$/.test(p.id)||profiles.has(p.id)||p.family!=='biped'||p.license!=='MIT')throw Error('invalid or duplicate body profile');
    nonempty(p.source,'profile source');nonempty(p.variation,'profile variation');
    profiles.set(p.id,p);
  }
  for(const e of m.entries){
    exact(e,['characterId','role','age','bodyProfileId','alternateOutfit','designNotes'],'entry');
    if(entries.has(e.characterId)||!actors.has(e.characterId)||!profiles.has(e.bodyProfileId)||usedProfiles.has(e.bodyProfileId))throw Error('invalid or duplicate collection mapping');
    const d=actors.get(e.characterId),p=profiles.get(e.bodyProfileId);
    if(d.family!=='human'||!d.characterId.startsWith('ace_b7_')||!['child','teen','adult','elder'].includes(e.age)||!d.acting.tags.includes(e.age)||!d.acting.tags.includes(e.role)||p.basePreset!==d.morphology.bodyPreset||!equal(p.proportions,d.morphology.proportions)||e.alternateOutfit===d.wardrobe.outfitId)throw Error('profile or identity mismatch: '+e.characterId);
    nonempty(e.designNotes,'design notes');
    foundry.withWardrobe(d,{...d.wardrobe,outfitId:e.alternateOutfit});
    entries.set(e.characterId,e);usedProfiles.add(e.bodyProfileId);
  }
  const get=id=>{if(!actors.has(id))throw Error('unknown pilot '+id);return cleanData(actors.get(id));};
  function alternateCast(){return cast.map(d=>foundry.withWardrobe(d,{...d.wardrobe,outfitId:entries.get(d.characterId).alternateOutfit}));}
  function createWithBodyProfile(id,template,{characterId,displayName,seed}){
    if(!profiles.has(id))throw Error('unknown body profile');
    if(actors.has(characterId)||template.characterId===characterId)throw Error('new identity required');
    const d=foundry.validate(template),p=profiles.get(id);
    if(d.family!=='human')throw Error('incompatible skeleton');
    const next={...d,characterId,displayName,seed,revision:1,provenance:{...d.provenance,source:'Derived from a curated B7 body profile'},morphology:{...d.morphology,bodyPreset:p.basePreset,proportions:cleanData(p.proportions)}};
    delete next.assets;delete next.visualFingerprint;
    return foundry.validate(next);
  }
  return Object.freeze({get,list:()=>cast.map(d=>({...cleanData(entries.get(d.characterId)),displayName:d.displayName,visualFingerprint:d.visualFingerprint})),profiles:()=>cleanData(m.bodyProfiles),alternateCast,createWithBodyProfile});
}
export function loadPeopleLibrary(){
  const read=p=>parseDefinition(readFileSync(new URL(p,import.meta.url),'utf8'));
  const foundry=createFoundry(read('./asset-manifest.json'));
  return createPeopleLibrary(foundry,read('./collections/b7-people.json'),read('./collections/b7-people-metadata.json'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const lib=loadPeopleLibrary(),[cmd,...args]=process.argv.slice(2);
    if(cmd==='list'&&args.length===0)console.log(JSON.stringify(lib.list(),null,2));
    else if(cmd==='profiles'&&args.length===0)console.log(JSON.stringify(lib.profiles(),null,2));
    else if(cmd==='alternate'&&args.length===1)writeFileSync(args[0],canonical(lib.alternateCast())+'\n',{flag:'wx'});
    else throw Error('Usage: node foundry/b7-library.mjs list | profiles | alternate OUTPUT.json');
  }catch(error){console.error('B7 library: '+error.message);process.exitCode=1;}
}
