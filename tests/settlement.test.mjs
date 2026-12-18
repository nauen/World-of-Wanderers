import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarket} from '../prototype/economy.mjs';
import {createSettlement,chooseActivity,stepSettlement,settlementSummary} from '../prototype/settlement.mjs';
import {findPath} from '../prototype/navigation.mjs';
const resources=()=>[{id:'oak',type:'tree',stock:3},{id:'rock',type:'rock',stock:4}];
test('residents adapt to needs and season',()=>{
 const s=createSettlement(),m=createMarket(),a=s.agents[0];
 assert.equal(chooseActivity(a,s,m,resources(),0,2),'sleep');
 a.hunger=50;assert.equal(chooseActivity(a,s,m,resources(),0,10),'eat');
 a.hunger=10;a.energy=10;assert.equal(chooseActivity(a,s,m,resources(),0,10),'rest');
 a.energy=100;m.stock.grain=0;m.stock.wood=30;m.stock.stone=30;m.stock.plank=30;
 assert.equal(chooseActivity(a,s,m,resources(),0,10),'farm');
 assert.notEqual(chooseActivity(a,s,m,resources(),3,10),'farm');
});
test('food consumption reduces stock and individual hunger',()=>{
 const s=createSettlement(),m=createMarket({grain:1});s.agents.forEach(a=>a.hunger=60);
 stepSettlement(s,m,[],3,18);
 assert.equal(m.stock.grain,0);
 assert.equal(s.log.filter(e=>e.activity==='eat').length,1);
 assert.ok(s.agents.some(a=>a.hunger<40));
});
test('identical villages evolve deterministically without negative goods',()=>{
 const a=createSettlement(),b=createSettlement(),ma=createMarket(),mb=createMarket(),ra=resources(),rb=resources();
 for(let t=0;t<24*12;t++){const h=t%24,seas=Math.floor(t/72)%4;stepSettlement(a,ma,ra,seas,h);stepSettlement(b,mb,rb,seas,h);}
 assert.deepEqual(a,b);assert.deepEqual(ma,mb);assert.deepEqual(ra,rb);
 assert.ok(Object.values(ma.stock).every(n=>Number.isInteger(n)&&n>=0));
 assert.ok(ra.every(r=>r.stock>=0));
 assert.ok(settlementSummary(a).hunger>=0);
});
test('timber regenerates on third day, stone never regenerates',()=>{
 const s=createSettlement(),m=createMarket(),rs=[{id:'a',type:'tree',stock:0},{id:'b',type:'rock',stock:0}];
 for(let i=0;i<3;i++)stepSettlement(s,m,rs,0,0);
 assert.equal(rs[0].stock,1);assert.equal(rs[1].stock,0);
});
test('pathfinding routes around a barrier instead of crossing it',()=>{
 const blocked=(x,z)=>x===0&&z!==2;
 const path=findPath({x:-2,z:0},{x:2,z:0},blocked,{min:-3,max:3});
 assert.ok(path.length>4);assert.ok(path.every(p=>!blocked(p.x,p.z)));assert.deepEqual(path.at(-1),{x:2,z:0});
 assert.deepEqual(findPath({x:-2,z:0},{x:2,z:0},(x,z)=>x===0,{min:-3,max:3}),[]);
});
