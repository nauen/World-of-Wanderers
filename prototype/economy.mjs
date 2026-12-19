// Deterministic local economy model. Pure JavaScript; works in browsers and Node.
export const GOODS = Object.freeze(['wood','stone','plank','grain','wool','cloth']);
export const BASE_PRICES = Object.freeze({wood:3,stone:2,plank:5,grain:2,wool:4,cloth:12});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function createMarket(initial={}) {
  const stock={wood:18,stone:12,plank:4,grain:25,wool:2,cloth:1,...initial};
  for(const good of GOODS) {
    if(!Number.isInteger(stock[good])||stock[good]<0) throw new RangeError('Invalid stock: '+good);
  }
  return {stock,history:[],tick:0};
}
export function quote(market,good,side='buy') {
  if(!GOODS.includes(good)) throw new RangeError('Unknown good: '+good);
  if(side!=='buy'&&side!=='sell') throw new RangeError('Invalid trade side');
  const target={wood:18,stone:12,plank:8,grain:25,wool:8,cloth:5}[good];
  const scarcity=clamp(target/(market.stock[good]+Math.max(1,target*.25)),.5,2.5);
  const mid=Math.max(1,Math.round(BASE_PRICES[good]*scarcity));
  return side==='buy'?Math.max(1,Math.ceil(mid*1.2)):Math.max(1,Math.floor(mid*.8));
}
export function trade(market,inventory,good,side,quantity=1) {
  if(!Number.isSafeInteger(quantity)||quantity<=0||quantity>1000) return {ok:false,reason:'Invalid quantity'};
  if(!GOODS.includes(good)||!['buy','sell'].includes(side)) return {ok:false,reason:'Invalid trade'};
  const price=quote(market,good,side),total=price*quantity;
  if(!Number.isSafeInteger(inventory.coins)||inventory.coins<0) return {ok:false,reason:'Invalid balance'};
  if(!Number.isSafeInteger(inventory[good])||inventory[good]<0) return {ok:false,reason:'Invalid inventory'};
  if(side==='buy'&&(market.stock[good]<quantity||inventory.coins<total)) return {ok:false,reason:'Not enough stock or coins'};
  if(side==='sell'&&inventory[good]<quantity) return {ok:false,reason:'Not enough goods'};
  if(side==='buy'){market.stock[good]-=quantity;inventory[good]+=quantity;inventory.coins-=total;}
  else {market.stock[good]+=quantity;inventory[good]-=quantity;inventory.coins+=total;}
  market.history.push({tick:market.tick,good,side,quantity,unitPrice:price});
  if(market.history.length>100) market.history.shift();
  return {ok:true,unitPrice:price,total};
}
export function advanceMarket(market,days=1){
  if(!Number.isInteger(days)||days<0||days>365) throw new RangeError('Invalid days');
  for(let i=0;i<days;i++){
    market.tick++;
    // NPC consumption and small local production; intentionally deterministic.
    market.stock.grain=Math.max(0,market.stock.grain-2)+3;
    market.stock.wood=Math.max(0,market.stock.wood-1)+1;
    if(market.tick%3===0)market.stock.stone++;
    if(market.stock.wood>=2&&market.stock.stone>=1&&market.tick%2===0){
      market.stock.wood-=2;market.stock.stone--;market.stock.plank++;
    }
  }
  return market;
}
