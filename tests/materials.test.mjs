import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIALS,materialQuality,makeItem,craftFromInventory} from '../prototype/materials.mjs';
test('material properties are stable and distinguishable',()=>{assert.ok(MATERIALS.oak.density>MATERIALS.pine.density);assert.ok(MATERIALS.granite.hardness>MATERIALS.limestone.hardness)});
test('higher skill improves quality',()=>assert.ok(materialQuality('oak','saw',90)>materialQuality('oak','saw',0)));
test('different woods produce different products',()=>{const a=makeItem('oak','saw',20),b=makeItem('pine','saw',20);assert.notEqual(a.weightKg,b.weightKg);assert.notEqual(a.quality,b.quality)});
test('crafting consumes inventory atomically',()=>{const p={wood:2,plank:0};assert.equal(craftFromInventory(p,'oak','saw',30).ok,true);assert.equal(p.wood,0);assert.equal(p.plank,1);assert.equal(craftFromInventory(p,'oak','saw',30).ok,false);assert.equal(p.plank,1)});
test('invalid materials and skills are rejected',()=>{assert.throws(()=>makeItem('granite','saw'),RangeError);assert.throws(()=>materialQuality('oak','saw',101),RangeError)});
