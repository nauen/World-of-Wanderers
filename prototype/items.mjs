// Item instances retain provenance and quality instead of collapsing into a generic count.
export function normalizeItems(player){
 if(!Array.isArray(player.items))player.items=[];
 player.items=player.items.filter(item=>item&&typeof item.id==='string'&&typeof item.material==='string'&&Number.isInteger(item.quality)&&item.quality>=1&&item.quality<=100);
 return player.items;
}
export function addCraftedItem(player,crafted){
 const items=normalizeItems(player);
 if(!crafted||typeof crafted.id!=='string'||!Number.isInteger(crafted.quality)||crafted.quality<1||crafted.quality>100)throw new RangeError('Invalid crafted item');
 const sequence=Number.isSafeInteger(player.itemSequence)&&player.itemSequence>=0?player.itemSequence:0;
 const item={uid:'crafted-'+sequence,id:crafted.id,material:crafted.material,operation:crafted.operation,quality:crafted.quality,weightKg:crafted.weightKg,value:crafted.value,origin:'player'};
 player.itemSequence=sequence+1;
 items.push(item);
 return item;
}
export function sellCraftedItem(player){
 const items=normalizeItems(player);
 if(!Number.isSafeInteger(player.plank)||player.plank<1)return null;
 // Legacy generic planks have no provenance; sell these before documented crafted items.
 const legacy=player.plank-items.length;
 if(legacy>0){player.plank--;return {id:'legacy-plank',quality:null,value:5,origin:'legacy'};}
 if(items.length===0)return null;
 const item=items.shift();player.plank--;return item;
}
export function itemSalePrice(item){
 if(!item)return 0;
 return item.quality===null?5:Math.max(1,Math.round(2+item.quality/16));
}
