import {canonical,cleanData,parseDefinition} from '../foundry/core.mjs';
export const LOCAL_ID=/^ace_local_[a-z0-9_]{1,48}$/;
const copy=cleanData;
export function revise(foundry, source, patch) {
  const d=copy(source);
  delete d.assets; delete d.visualFingerprint;
  patch(d);
  return foundry.validate(d);
}
export function duplicate(foundry, source, id, name) {
  if(!LOCAL_ID.test(id)||id===source.characterId)throw Error('Choose a different ace_local_ identifier');
  return revise(foundry,source,d=>{d.characterId=id;d.revision=1;d.displayName=name;});
}
export function nextRevision(foundry, source, inventory) {
  if(!LOCAL_ID.test(source.characterId))throw Error('Duplicate a curated character before publishing');
  const latest=Math.max(0,...inventory.filter(x=>x.characterId===source.characterId).map(x=>x.revision));
  if(latest && source.revision!==latest)throw Error('Historical revision: duplicate it or load the latest version');
  if(!latest && source.revision!==1)throw Error('A new identity must start at revision 1');
  return revise(foundry,source,d=>{d.revision=latest+1;});
}
export function history(foundry, initial) {
  let past=[],future=[],current=foundry.validate(initial),baseline=copy(current);
  return {
    get value(){return copy(current);},get baseline(){return copy(baseline);},
    get canUndo(){return past.length>0;},get canRedo(){return future.length>0;},
    get dirty(){return canonical(current)!==canonical(baseline);},
    edit(patch){const next=revise(foundry,current,patch);if(canonical(next)!==canonical(current)){past.push(current);if(past.length>100)past.shift();current=next;future=[];}return copy(current);},
    undo(){if(past.length){future.push(current);current=past.pop();}return copy(current);},
    redo(){if(future.length){past.push(current);current=future.pop();}return copy(current);},
    reset(d){current=foundry.validate(d);baseline=copy(current);past=[];future=[];}
  };
}
export function importLocal(foundry,text){if(typeof text!=='string'||new TextEncoder().encode(text).length>200000)throw Error('Definition exceeds 200 KB');return foundry.validate(parseDefinition(text));}
