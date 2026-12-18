import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeItems,addCraftedItem,sellCraftedItem,itemSalePrice} from '../prototype/items.mjs';
test('crafted objects retain material, quality and unique identifiers',()=>{
 const p={plank:1};const item=addCraftedItem(p,{id:'oak-saw',material:'oak',operation:'saw',quality:81,weightKg:1.44,value:6});
 assert.equal(item.material,'oak');assert.equal(item.quality,81);assert.equal(item.uid,'crafted-0');
 assert.equal(addCraftedItem(p,{...item}).uid,'crafted-1');
});
test('selling documented items reduces both item count and scalar inventory',()=>{
 const p={plank:1};addCraftedItem(p,{id:'pine-carve',material:'pine',operation:'carve',quality:50});
 const item=sellCraftedItem(p);assert.equal(item.material,'pine');assert.equal(p.plank,0);assert.equal(p.items.length,0);
});
test('legacy planks remain sellable after save migration',()=>{
 const p={plank:2};normalizeItems(p);assert.equal(sellCraftedItem(p).origin,'legacy');assert.equal(p.plank,1);
});
test('quality determines value and malformed items are rejected',()=>{
 assert.ok(itemSalePrice({quality:90})>itemSalePrice({quality:20}));
 assert.throws(()=>addCraftedItem({}, {id:'bad',quality:101}),RangeError);
});
