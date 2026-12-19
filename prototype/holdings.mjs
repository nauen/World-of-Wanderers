import {addTextile,takeTextile,normalizeTextiles,weave,TEXTILES} from './textiles.mjs';
import {sellCraftedItem} from './items.mjs';
/** A small registry of buildable sites; buildings are choices, not character classes. */
export const SITES=Object.freeze([
 Object.freeze({id:'east',name:'Flusswiese',x:7,z:-8}),
 Object.freeze({id:'south',name:'Südwiese',x:2,z:13}),
 Object.freeze({id:'west',name:'Waldrand',x:-21,z:-3})
]);
export const STRUCTURES=Object.freeze({
 loom:Object.freeze({name:'Weberei',plank:3,stone:2,hours:4}),
 field:Object.freeze({name:'Getreidefeld',plank:1,stone:1,hours:8})
});
export const CLAIM_COST=6,STORAGE_LIMIT=16;
const goods=['grain',...TEXTILES];
const count=(n)=>Number.isSafeInteger(n)&&n>=0?n:0;
const close=(p,player)=>Math.hypot(p.x-player.x,p.z-player.z)<=5;
export function createHoldings(){
 return {hour:0,plots:SITES.map(s=>({...s,owner:null,businessName:'',building:null,active:false,progress:0,completed:0,stock:{grain:0,wool:0,cloth:0,textiles:{wool:[],cloth:[]}}}))};
}
export function claimPlot(holdings,id,player,name){
 const p=holdings.plots.find(p=>p.id===id);
 if(!p||p.owner||!close(p,player))return {ok:false,reason:'unavailable'};
 const label=typeof name==='string'?name.trim().slice(0,36):'';
 if(!label)return {ok:false,reason:'name'};
 if(count(player.coins)<CLAIM_COST)return {ok:false,reason:'coins'};
 player.coins-=CLAIM_COST;p.owner='traveler';p.businessName=label;
 return {ok:true};
}
export function buildPlot(holdings,id,player,type){
 const p=holdings.plots.find(p=>p.id===id),b=Object.hasOwn(STRUCTURES,type)?STRUCTURES[type]:null;
 if(!p||p.owner!=='traveler'||p.building||!b||!close(p,player))return {ok:false,reason:'unavailable'};
 if(type==='loom'&&Math.hypot(p.x-player.x,p.z-player.z)<1.6)return {ok:false,reason:'stand-clear'};
 if(count(player.plank)<b.plank||count(player.stone)<b.stone)return {ok:false,reason:'materials'};
 // Consume generic and documented boards consistently, so construction cannot duplicate crafted items.
 for(let i=0;i<b.plank;i++)sellCraftedItem(player);
 player.stone-=b.stone;p.building=type;p.active=true;
 return {ok:true};
}
export function transferPlotGoods(holdings,id,player,good,side){
 const p=holdings.plots.find(p=>p.id===id);
 if(!p||p.owner!=='traveler'||!p.building||!close(p,player)||!goods.includes(good)||!['deposit','withdraw'].includes(side))return {ok:false,reason:'unavailable'};
 if(p.building==='field'&&good!=='grain'||p.building==='loom'&&good==='grain')return {ok:false,reason:'incompatible'};
 const from=side==='deposit'?player:p.stock,to=side==='deposit'?p.stock:player;
 if(count(from[good])<1||(side==='deposit'&&count(to[good])>=STORAGE_LIMIT))return {ok:false,reason:'stock'};
 if(TEXTILES.includes(good)){
  normalizeTextiles(from);normalizeTextiles(to);
  addTextile(to,good,takeTextile(from,good));
 }else{from[good]--;to[good]=count(to[good])+1;}
 return {ok:true};
}
export function setPlotActive(holdings,id,player,active){
 const p=holdings.plots.find(p=>p.id===id);
 if(!p||p.owner!=='traveler'||!p.building||!close(p,player)||typeof active!=='boolean')return false;
 p.active=active;return true;
}
export function stepHoldings(holdings,season){
 holdings.hour++;
 const outputs=[];
 for(const p of holdings.plots){
  if(p.owner!=='traveler'||!p.active||!p.building)continue;
  const s=p.stock,b=STRUCTURES[p.building];
  if(p.building==='field'){
   if(season===3||s.grain<1||s.grain>=STORAGE_LIMIT)continue;
  }else if(s.wool<2||s.cloth>=STORAGE_LIMIT)continue;
  p.progress++;
  if(p.progress<b.hours)continue;
  p.progress=0;p.completed++;
  if(p.building==='loom'){
   const raw=[takeTextile(s,'wool'),takeTextile(s,'wool')];
   const lot=weave(raw,Math.min(100,30+p.completed*2));addTextile(s,'cloth',lot);
   outputs.push({id:p.id,good:'cloth',count:1,quality:lot.quality});
  }else{
   const harvest=season===2?3:2;
   s.grain=Math.min(STORAGE_LIMIT,s.grain-1+harvest);
   outputs.push({id:p.id,good:'grain',count:harvest-1});
  }
 }
 return outputs;
}
export function restoreHoldings(saved){
 const fresh=createHoldings();
 if(!saved||!Array.isArray(saved.plots))return fresh;
 fresh.hour=count(saved.hour);
 for(const p of fresh.plots){
  const old=saved.plots.find(q=>q.id===p.id);
  if(!old||old.owner!=='traveler')continue;
  p.owner='traveler';p.businessName=typeof old.businessName==='string'&&old.businessName.trim()?old.businessName.slice(0,36):p.name;
  if(!Object.hasOwn(STRUCTURES,old.building))continue;
  p.building=old.building;p.active=old.active===true;p.completed=count(old.completed);
  p.progress=Math.min(STRUCTURES[p.building].hours-1,count(old.progress));
  for(const g of goods)p.stock[g]=Math.min(STORAGE_LIMIT,count(old.stock?.[g]));
  p.stock.textiles=old.stock?.textiles;normalizeTextiles(p.stock);
 }
 return fresh;
}
