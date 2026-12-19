/** Individual textile units retain the fleece's origin and properties. */
export const TEXTILES=Object.freeze(['wool','cloth']);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const generic=()=>({quality:40,coat:null,animalIds:[]});
const valid=lot=>lot&&Number.isInteger(lot.quality)&&lot.quality>=1&&lot.quality<=100&&
 (lot.coat===null||[0,1,2].includes(lot.coat))&&Array.isArray(lot.animalIds)&&lot.animalIds.every(Number.isSafeInteger);
export function normalizeTextiles(inventory){
 if(!inventory.textiles||typeof inventory.textiles!=='object')inventory.textiles={};
 for(const good of TEXTILES){
  const count=Number.isSafeInteger(inventory[good])&&inventory[good]>=0?inventory[good]:0;
  let lots=Array.isArray(inventory.textiles[good])?inventory.textiles[good].filter(valid).slice(0,count):[];
  // Older saves and market goods carry no known provenance.
  while(lots.length<count)lots.push(generic());
  inventory.textiles[good]=lots;
  inventory[good]=count;
 }
 return inventory.textiles;
}
export function addTextile(inv,good,lot){
 if(!TEXTILES.includes(good)||!valid(lot))throw new RangeError('Invalid textile');
 normalizeTextiles(inv);inv.textiles[good].push({...lot,animalIds:[...lot.animalIds]});inv[good]++;
}
export function takeTextile(inv,good){
 if(!TEXTILES.includes(good))throw new RangeError('Invalid textile');
 normalizeTextiles(inv);
 if(!inv[good])return null;
 inv[good]--;return inv.textiles[good].shift();
}
export function reconcileTextileTrade(inv,good,side,previousCount){
 if(!TEXTILES.includes(good)||!['buy','sell'].includes(side))throw new RangeError('Invalid trade');
 const expected=side==='buy'?previousCount+1:previousCount-1;
 if(inv[good]!==expected)throw new Error('Textile count mismatch');
 inv[good]=previousCount;normalizeTextiles(inv);
 if(side==='buy'){addTextile(inv,good,generic());return null;}
 return takeTextile(inv,good);
}
export function textileBonus(lot){return lot?.animalIds?.length?Math.max(0,Math.floor((lot.quality-50)/20)):0;}
export function shearStatus(world,a,player){
 if(!a||a.species!=='sheep'||a.owner!=='traveler'||a.age<48)return 'unavailable';
 if(Math.hypot(a.x-player.x,a.z-player.z)>3)return 'distance';
 if(a.hunger>65)return 'hungry';
 if(Number.isFinite(a.lastSheared)&&world.hour-a.lastSheared<24)return 'growing';
 return 'ready';
}
export function shearAnimal(world,id,player){
 const a=world.animals.find(a=>a.id===id),status=shearStatus(world,a,player);
 if(status!=='ready')return {ok:false,reason:status};
 const amount=clamp(Math.round(a.traits.size/55),1,3);
 const quality=Math.round(clamp(35+a.traits.hardiness*.35+a.traits.size*.18-a.hunger*.25,1,100));
 const lot={quality,coat:a.traits.coat,animalIds:[a.id]};
 for(let i=0;i<amount;i++)addTextile(player,'wool',lot);
 a.lastSheared=world.hour;a.hunger=clamp(a.hunger+8,0,100);
 return {ok:true,amount,quality};
}
export function weave(fleeces,skill){
 if(fleeces.length!==2||!fleeces.every(valid))throw new RangeError('Two valid fleeces required');
 const quality=Math.round(clamp((fleeces[0].quality+fleeces[1].quality)*.45+skill*.1,1,100));
 return {quality,coat:fleeces[0].coat===fleeces[1].coat?fleeces[0].coat:null,animalIds:[...new Set(fleeces.flatMap(l=>l.animalIds))]};
}
