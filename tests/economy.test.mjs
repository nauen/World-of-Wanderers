import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarket,quote,trade,advanceMarket} from '../prototype/economy.mjs';
test('scarcity increases purchase price',()=>{
 const full=createMarket({wood:30}),scarce=createMarket({wood:0});
 assert.ok(quote(scarce,'wood')>quote(full,'wood'));
});
test('trade conserves goods and coins',()=>{
 const m=createMarket(),p={wood:0,stone:0,plank:0,grain:0,coins:100};
 const stock=m.stock.wood,coins=p.coins;
 const result=trade(m,p,'wood','buy',2);
 assert.equal(result.ok,true);assert.equal(p.wood,2);assert.equal(m.stock.wood,stock-2);assert.equal(p.coins,coins-result.total);
 const sale=trade(m,p,'wood','sell',1);
 assert.equal(sale.ok,true);assert.equal(p.wood,1);assert.equal(m.stock.wood,stock-1);
});
test('rejects invalid quantities, overspending and inventory duplication',()=>{
 const m=createMarket({wood:0}),p={wood:0,stone:0,plank:0,grain:0,coins:0};
 assert.equal(trade(m,p,'wood','buy',1).ok,false);
 assert.equal(trade(m,p,'wood','sell',1).ok,false);
 assert.equal(trade(m,p,'wood','sell',-1).ok,false);
 assert.equal(trade(m,p,'wood','sell',1.5).ok,false);
 assert.equal(p.wood,0);assert.equal(p.coins,0);
});
test('daily economy advances deterministically',()=>{
 const a=createMarket(),b=createMarket();
 advanceMarket(a,20);advanceMarket(b,20);
 assert.deepEqual(a,b);assert.equal(a.tick,20);
});
