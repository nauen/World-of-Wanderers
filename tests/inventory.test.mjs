import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWoodInventory,collectWood,consumeWood,reconcileMarketWood} from '../prototype/inventory.mjs';
test('migrates legacy wood to oak without losing resources',()=>{const p={wood:7};normalizeWoodInventory(p);assert.deepEqual(p.woodTypes,{oak:7,pine:0});assert.equal(p.wood,7)});
test('collect and consume exact wood species',()=>{const p={wood:0};collectWood(p,'pine',3);collectWood(p,'oak',2);assert.equal(consumeWood(p,'oak',3),false);assert.equal(consumeWood(p,'pine',2),true);assert.deepEqual(p.woodTypes,{oak:2,pine:1});assert.equal(p.wood,3)});
test('repeated normalization does not duplicate stock',()=>{const p={wood:3,woodTypes:{oak:2,pine:1}};normalizeWoodInventory(p);normalizeWoodInventory(p);assert.equal(p.wood,3)});
test('market purchase tracks pine in typed inventory',()=>{const p={wood:0,woodTypes:{oak:0,pine:0}};p.wood++;reconcileMarketWood(p,0,'buy');assert.equal(p.woodTypes.pine,1)});
test('invalid quantities rejected',()=>{assert.throws(()=>collectWood({wood:0},'pine',-1),RangeError);assert.throws(()=>consumeWood({wood:0},'cedar',1),RangeError)});
