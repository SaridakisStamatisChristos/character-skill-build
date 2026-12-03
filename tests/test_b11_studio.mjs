import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFoundry,canonical} from '../foundry/core.mjs';
import {history,duplicate,nextRevision,importLocal} from '../studio/foundry-model.mjs';
const foundry=createFoundry(JSON.parse(readFileSync(new URL('../foundry/asset-manifest.json',import.meta.url))));
const source=JSON.parse(readFileSync(new URL('../foundry/collections/b7-people.json',import.meta.url)))[0];
test('duplicate, history, deterministic export, immutable revisions',()=>{
 const d=duplicate(foundry,source,'ace_local_test','Test');const h=history(foundry,d);
 assert.equal(h.dirty,false);
 h.edit(x=>x.wardrobe.outfitId='hoodie');
 assert.equal(h.value.visualFingerprint,d.visualFingerprint);
 assert.equal(h.dirty,true);assert.equal(h.undo().wardrobe.outfitId,d.wardrobe.outfitId);
 assert.equal(h.redo().wardrobe.outfitId,'hoodie');
 assert.equal(h.baseline.wardrobe.outfitId,d.wardrobe.outfitId);
 assert.equal(source.characterId,'ace_b7_amira');
 assert.equal(nextRevision(foundry,h.value,[]).revision,1);
 assert.equal(nextRevision(foundry,h.value,[{characterId:d.characterId,revision:1}]).revision,2);
 assert.throws(()=>nextRevision(foundry,h.value,[{characterId:d.characterId,revision:2}]),/Historical/);
 assert.equal(canonical(importLocal(foundry,canonical(h.value))),canonical(h.value));
});
test('failed edits leave history intact and invalid IDs cannot publish',()=>{
 const h=history(foundry,duplicate(foundry,source,'ace_local_test','Test'));
 const before=canonical(h.value);assert.throws(()=>h.edit(x=>x.morphology.proportions.headSize=Infinity));
 assert.equal(canonical(h.value),before);assert.equal(h.canUndo,false);
 assert.throws(()=>duplicate(foundry,source,'../evil','Bad'));
 assert.throws(()=>nextRevision(foundry,source,[]));
 assert.throws(()=>importLocal(foundry,'{"__proto__":{}}'));
});
