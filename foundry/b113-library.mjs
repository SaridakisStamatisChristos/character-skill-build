import {canonical,cleanData,sha256} from './core.mjs';
export function createOriginalLibrary(foundry,original,addition,metadata,species,mechanics){
  if(original.length!==12||addition.length!==83||metadata.entries.length!==83||metadata.bodyProfiles.length!==20||species.length!==3||mechanics.length!==2)throw Error('catalog cardinality');
  const defs=foundry.resolveAll([...original,...addition]),byId=new Map(defs.map(d=>[d.characterId,d]));
  const meta=new Map(metadata.entries.map(e=>[e.characterId,e])),profiles=new Map(metadata.bodyProfiles.map(p=>[p.id,p]));
  if(meta.size!==83||profiles.size!==20||byId.size!==95)throw Error('duplicate catalog identity');
  const originals=new Set(original.map(d=>d.characterId)),records=[],geometry=new Set(),categories={};
  if(new Set([...profiles.values()].map(p=>canonical([p.basePreset,p.proportions]))).size!==20)throw Error('duplicate body geometry');
  const add=record=>{if(records.some(x=>x.characterId===record.characterId))throw Error('duplicate identity');records.push(record);categories[record.category]=(categories[record.category]||0)+1};
  for(const d of defs){
    const m=cleanData(d.morphology);delete m.colors;
    const geometryKey=sha256(canonical({species:d.species,...m}));
    if(geometry.has(geometryKey))throw Error('duplicate nonpalette geometry');geometry.add(geometryKey);
    const e=meta.get(d.characterId);
    if(!originals.has(d.characterId)){
      if(!e)throw Error('missing metadata');
      if(d.family==='human'){
        const p=profiles.get(e.bodyProfileId);
        if(!p||p.family!=='biped'||p.license!=='MIT'||p.basePreset!==m.bodyPreset||canonical(p.proportions)!==canonical(m.proportions))throw Error('body profile mismatch');
        if(![e.category,e.role,e.age].every(t=>d.acting.tags.includes(t)))throw Error('semantic metadata mismatch');
        if(!e.alternateOutfit||e.alternateOutfit===d.wardrobe.outfitId)throw Error('missing alternate outfit');
        foundry.withWardrobe(d,{...d.wardrobe,outfitId:e.alternateOutfit});
      }else if(e.category!=='non_human')throw Error('pet category mismatch');
    }else if(e)throw Error('original metadata collision');
    add({characterId:d.characterId,displayName:d.displayName,category:e?.category||(d.acting.tags.includes('professional')?'professional':'everyday'),family:d.family,revision:d.revision,visualFingerprint:d.visualFingerprint,geometryKey,status:'candidate_pending_visual_review'});
  }
  for(const d of species)add({characterId:d.id,displayName:d.displayName,category:'non_human',family:'species',revision:d.revision,status:'candidate_pending_visual_review'});
  for(const d of mechanics)add({characterId:d.id,displayName:d.displayName||d.name||d.id,category:'non_human',family:'mechanical',revision:d.revision??1,status:'candidate_pending_visual_review'});
  const expected={everyday:30,professional:15,historical:15,fantasy:15,science_fiction:15,non_human:10};
  if(records.length!==100||canonical(categories)!==canonical(expected))throw Error('category distribution '+JSON.stringify(categories));
  return Object.freeze({list:()=>cleanData(records),profiles:()=>cleanData([...profiles.values()]),categories:()=>cleanData(categories),definition(id){if(!byId.has(id))throw Error('not a core definition');return cleanData(byId.get(id))},search(q){if(typeof q!=='string'||q.length>100)throw Error('invalid query');return cleanData(records.filter(d=>[d.characterId,d.displayName,d.category,d.family].some(v=>v.toLowerCase().includes(q.toLowerCase()))))},alternate(id){const d=byId.get(id),e=meta.get(id);if(!d||d.family!=='human'||!e)throw Error('no expansion wardrobe');return foundry.withWardrobe(d,{...d.wardrobe,outfitId:e.alternateOutfit})}});
}
