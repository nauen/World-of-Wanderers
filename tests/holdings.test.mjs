import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldings,claimPlot,buildPlot,transferPlotGoods,stepHoldings,setPlotActive,restoreHoldings,STORAGE_LIMIT} from '../prototype/holdings.mjs';
import {createWildlife} from '../prototype/wildlife.mjs';
import {shearAnimal,shearStatus,normalizeTextiles,addTextile,reconcileTextileTrade,textileBonus} from '../prototype/textiles.mjs';
import {createMarket,quote,trade} from '../prototype/economy.mjs';
import {addCraftedItem} from '../prototype/items.mjs';

const traveler=(p)=>({x:p.x+2,z:p.z,coins:12,plank:3,stone:2,grain:2,wool:0,cloth:0,items:[]});
function built(type='loom'){
 const h=createHoldings(),p=h.plots[0],player=traveler(p);
 assert.ok(claimPlot(h,p.id,player,'Waldwerk').ok);
 assert.ok(buildPlot(h,p.id,player,type).ok);
 return {h,p,player};
}
test('claiming requires proximity, money and a name; double purchase is rejected',()=>{
 const h=createHoldings(),p=h.plots[0],player=traveler(p);
 player.x=999;assert.equal(claimPlot(h,p.id,player,'A').ok,false);
 player.x=p.x+2;assert.equal(claimPlot(h,p.id,player,' ').ok,false);
 player.coins=5;assert.equal(claimPlot(h,p.id,player,'A').ok,false);
 player.coins=12;assert.ok(claimPlot(h,p.id,player,'  Waldwerk  ').ok);
 assert.equal(p.businessName,'Waldwerk');assert.equal(player.coins,6);
 assert.equal(claimPlot(h,p.id,player,'B').ok,false);assert.equal(player.coins,6);
});
test('construction consumes generic and unique boards, costs stone and refuses unsafe locations',()=>{
 const h=createHoldings(),p=h.plots[0],player=traveler(p);
 addCraftedItem(player,{id:'pine-carve',material:'pine',operation:'carve',quality:67});
 assert.ok(claimPlot(h,p.id,player,'Weber').ok);
 player.x=p.x;assert.equal(buildPlot(h,p.id,player,'loom').reason,'stand-clear');
 player.x=p.x+2;assert.ok(buildPlot(h,p.id,player,'loom').ok);
 assert.equal(player.plank,0);assert.equal(player.items.length,0);assert.equal(player.stone,0);
 assert.equal(buildPlot(h,p.id,player,'field').ok,false);
});
test('a loom consumes two distinct fleece units after four hours, preserving provenance',()=>{
 const {h,p,player}=built();
 addTextile(player,'wool',{quality:85,coat:2,animalIds:[1]});
 addTextile(player,'wool',{quality:73,coat:2,animalIds:[2]});
 for(let i=0;i<2;i++)assert.ok(transferPlotGoods(h,p.id,player,'wool','deposit').ok);
 assert.equal(player.wool,0);assert.equal(p.stock.wool,2);
 for(let i=0;i<3;i++)assert.deepEqual(stepHoldings(h,0),[]);
 assert.equal(p.stock.cloth,0);
 const result=stepHoldings(h,0);assert.equal(result.length,1);
 assert.equal(p.stock.wool,0);assert.equal(p.stock.cloth,1);
 assert.ok(transferPlotGoods(h,p.id,player,'cloth','withdraw').ok);
 assert.deepEqual(player.textiles.cloth[0].animalIds,[1,2]);
 assert.equal(player.textiles.cloth[0].coat,2);assert.equal(p.stock.cloth,0);
});
test('paused, empty and full businesses cannot generate products or consume material',()=>{
 const {h,p,player}=built();
 for(let i=0;i<8;i++)stepHoldings(h,0);
 assert.equal(p.progress,0);
 for(let i=0;i<2;i++)addTextile(player,'wool',{quality:80,coat:0,animalIds:[1]});
 for(let i=0;i<2;i++)transferPlotGoods(h,p.id,player,'wool','deposit');
 setPlotActive(h,p.id,player,false);for(let i=0;i<8;i++)stepHoldings(h,0);
 assert.equal(p.stock.wool,2);assert.equal(p.progress,0);
 setPlotActive(h,p.id,player,true);
 for(let i=0;i<STORAGE_LIMIT;i++)addTextile(p.stock,'cloth',{quality:45,coat:null,animalIds:[]});
 for(let i=0;i<8;i++)stepHoldings(h,0);
 assert.equal(p.stock.wool,2);assert.equal(p.stock.cloth,STORAGE_LIMIT);
});
test('fields require seed, pause during winter and never exceed storage capacity',()=>{
 const {h,p,player}=built('field');
 for(let i=0;i<16;i++)stepHoldings(h,2);
 assert.equal(p.stock.grain,0);
 assert.ok(transferPlotGoods(h,p.id,player,'grain','deposit').ok);
 for(let i=0;i<24;i++)stepHoldings(h,3);
 assert.equal(p.progress,0);
 for(let i=0;i<8;i++)stepHoldings(h,2);
 assert.equal(p.stock.grain,3);
 for(let i=0;i<300;i++)stepHoldings(h,2);
 assert.ok(p.stock.grain<=STORAGE_LIMIT);assert.ok(p.stock.grain>=STORAGE_LIMIT-1);
});
test('deposits and withdrawals are bounded and invalid locations are rejected',()=>{
 const {h,p,player}=built('field');player.grain=20;
 for(let i=0;i<STORAGE_LIMIT;i++)assert.ok(transferPlotGoods(h,p.id,player,'grain','deposit').ok);
 assert.equal(transferPlotGoods(h,p.id,player,'grain','deposit').ok,false);
 assert.equal(player.grain,4);
 player.x=999;assert.equal(transferPlotGoods(h,p.id,player,'grain','withdraw').ok,false);
 player.x=p.x;assert.ok(transferPlotGoods(h,p.id,player,'grain','withdraw').ok);
 assert.equal(player.grain,5);assert.equal(p.stock.grain,15);
});
test('holdings save restores progress, names, provenance and fixed coordinates',()=>{
 const {h,p,player}=built();
 addTextile(player,'wool',{quality:82,coat:1,animalIds:[6]});
 transferPlotGoods(h,p.id,player,'wool','deposit');
 p.progress=2;
 assert.deepEqual(restoreHoldings(JSON.parse(JSON.stringify(h))),h);
 const corrupted=JSON.parse(JSON.stringify(h));corrupted.plots[0].x=999;
 assert.equal(restoreHoldings(corrupted).plots[0].x,p.x);
 assert.equal(restoreHoldings(null).plots.length,3);
});
test('shearing needs a mature owned sheep, requires proximity and has a 24-hour regrowth cycle',()=>{
 const w=createWildlife(),a=w.animals[0],p={x:a.x,z:a.z,wool:0,cloth:0};
 assert.equal(shearAnimal(w,a.id,p).ok,false);
 a.owner='traveler';a.age=1;assert.equal(shearAnimal(w,a.id,p).ok,false);
 a.age=99;p.x=999;assert.equal(shearAnimal(w,a.id,p).reason,'distance');p.x=a.x;
 const r=shearAnimal(w,a.id,p);assert.ok(r.ok);assert.equal(p.wool,r.amount);
 assert.equal(p.textiles.wool[0].animalIds[0],a.id);assert.equal(shearStatus(w,a,p),'growing');
 w.hour+=24;assert.equal(shearStatus(w,a,p),'ready');
 a.hunger=99;assert.equal(shearStatus(w,a,p),'hungry');
});
test('larger hardier sheep yield more and finer wool',()=>{
 const w=createWildlife(),[a,b]=w.animals;
 for(const sheep of [a,b]){sheep.owner='traveler';sheep.hunger=0;}
 a.traits.size=70;a.traits.hardiness=25;b.traits.size=140;b.traits.hardiness=90;
 const r=shearAnimal(w,a.id,{x:a.x,z:a.z}),s=shearAnimal(w,b.id,{x:b.x,z:b.z});
 assert.ok(s.amount>r.amount);assert.ok(s.quality>r.quality);
});
test('textile market scarcity affects prices and purchases have no invented provenance',()=>{
 const m=createMarket({cloth:5}),p={coins:100,cloth:0,wool:0};
 normalizeTextiles(p);
 assert.ok(quote(createMarket({cloth:0}),'cloth')>quote(m,'cloth'));
 assert.ok(trade(m,p,'cloth','buy').ok);
 reconcileTextileTrade(p,'cloth','buy',0);
 assert.equal(p.textiles.cloth[0].quality,40);assert.deepEqual(p.textiles.cloth[0].animalIds,[]);
 assert.ok(trade(m,p,'cloth','sell').ok);
 const sold=reconcileTextileTrade(p,'cloth','sell',1);
 assert.equal(p.cloth,0);assert.equal(p.textiles.cloth.length,0);assert.equal(textileBonus(sold),0);
 assert.ok(textileBonus({quality:95,animalIds:[1]})>0);
});
