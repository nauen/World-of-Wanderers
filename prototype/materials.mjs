export const MATERIALS=Object.freeze({
 oak:Object.freeze({name:'Eiche',density:720,hardness:58,flexibility:42,durability:82,workability:52}),
 pine:Object.freeze({name:'Kiefer',density:480,hardness:32,flexibility:65,durability:48,workability:84}),
 granite:Object.freeze({name:'Granit',density:2700,hardness:92,flexibility:2,durability:94,workability:12}),
 limestone:Object.freeze({name:'Kalkstein',density:2400,hardness:47,flexibility:3,durability:55,workability:62})
});
export const OPERATIONS=Object.freeze({
 saw:Object.freeze({name:'Sägen',input:'wood',output:'plank',units:2,requires:['hardness','workability']}),
 carve:Object.freeze({name:'Schnitzen',input:'wood',output:'plank',units:1,requires:['flexibility','workability']})
});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function materialQuality(material,operation,skill=0){
 const m=MATERIALS[material],o=OPERATIONS[operation];
 if(!m||!o)throw new RangeError('Unknown material or operation');
 if(!Number.isFinite(skill)||skill<0||skill>100)throw new RangeError('Skill must be 0..100');
 const fit=o.requires.reduce((sum,key)=>sum+m[key],0)/o.requires.length;
 return Math.round(clamp(fit*.7+m.durability*.15+skill*.15,1,100));
}
export function makeItem(material,operation,skill=0){
 const m=MATERIALS[material],o=OPERATIONS[operation];
 if(!m||!o)throw new RangeError('Unknown material or operation');
 if(o.input==='wood'&&!['oak','pine'].includes(material))throw new RangeError('Requires wood');
 const quality=materialQuality(material,operation,skill);
 return {id:material+'-'+operation,material,operation,quality,weightKg:Math.round(m.density*.002*100)/100,value:Math.max(1,Math.round(quality/14))};
}
export function craftFromInventory(inventory,material,operation,skill=0){
 const item=makeItem(material,operation,skill),recipe=OPERATIONS[operation];
 if(!Number.isSafeInteger(inventory[recipe.input])||inventory[recipe.input]<recipe.units)return {ok:false,reason:'Not enough '+recipe.input};
 inventory[recipe.input]-=recipe.units;
 inventory.plank=(inventory.plank||0)+1;
 return {ok:true,item};
}
