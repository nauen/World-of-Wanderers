// Material-specific inventory. Legacy wood count is maintained as a derived compatibility field.
export const WOODS=Object.freeze(['oak','pine']);
export function normalizeWoodInventory(player){
 if(!player||typeof player!=='object')throw new TypeError('Invalid player');
 const legacy=Number.isSafeInteger(player.wood)&&player.wood>=0?player.wood:0;
 const source=player.woodTypes;
 if(!source||typeof source!=='object'){
   player.woodTypes={oak:legacy,pine:0};
 }else{
   const oak=Number.isSafeInteger(source.oak)&&source.oak>=0?source.oak:0;
   const pine=Number.isSafeInteger(source.pine)&&source.pine>=0?source.pine:0;
   player.woodTypes={oak,pine};
 }
 player.wood=player.woodTypes.oak+player.woodTypes.pine;
 return player.woodTypes;
}
export function collectWood(player,type,quantity=1){
 normalizeWoodInventory(player);
 if(!WOODS.includes(type)||!Number.isSafeInteger(quantity)||quantity<=0)throw new RangeError('Invalid wood collection');
 player.woodTypes[type]+=quantity;player.wood+=quantity;
 return player.wood;
}
export function consumeWood(player,type,quantity){
 normalizeWoodInventory(player);
 if(!WOODS.includes(type)||!Number.isSafeInteger(quantity)||quantity<=0)throw new RangeError('Invalid wood consumption');
 if(player.woodTypes[type]<quantity)return false;
 player.woodTypes[type]-=quantity;player.wood-=quantity;
 return true;
}
export function reconcileMarketWood(player,previousTotal,side){
 normalizeWoodInventory(player);
 // Market transactions change scalar wood; keep typed stock consistent.
 const expected=side==='buy'?previousTotal+1:previousTotal-1;
 if(player.wood!==expected)throw new Error('Market wood count mismatch');
 if(side==='buy')player.woodTypes.pine++;
 else if(player.woodTypes.pine>0)player.woodTypes.pine--;
 else if(player.woodTypes.oak>0)player.woodTypes.oak--;
 else throw new Error('Missing typed wood');
 return player.woodTypes;
}
