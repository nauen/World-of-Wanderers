/** Deterministic, persistent local animal ecology. Positions are driven by the client. */
export const SPECIES=Object.freeze({
 sheep:{name:'Schaf',plural:'Schafe',adultHours:48,gestation:30,feed:'grain'},
 deer:{name:'Reh',plural:'Rehe',adultHours:72,gestation:42,feed:'grain'}
});
const CAPACITY=32;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function random(world){
 world.rng=(Math.imul(world.rng,1664525)+1013904223)>>>0;
 return world.rng/4294967296;
}
function makeAnimal(world,species,sex,x,z,traits,age=0){
 return {id:world.nextId++,species,sex,x,z,homeX:x,homeZ:z,age,hunger:25,trust:0,owner:null,
  lastFed:-999,pregnancy:null,cooldown:0,traits:{size:traits.size,hardiness:traits.hardiness,coat:traits.coat}};
}
export function createWildlife(){
 const w={hour:0,rng:47219,nextId:1,animals:[],births:0};
 for(const [species,sex,x,z,size,hardiness,coat] of [
  ['sheep','female',-12,-1,96,55,0],['sheep','male',-11,1,110,67,1],
  ['sheep','female',-19,7,88,78,2],['sheep','male',-19,8,105,46,0],
  ['deer','female',-22,-10,100,66,0],['deer','male',-24,-11,112,76,1],
  ['deer','female',-25,-6,92,55,2],['deer','male',-23,-6,98,68,0]
 ]){
  w.animals.push(makeAnimal(w,species,sex,x,z,{size,hardiness,coat},SPECIES[species].adultHours+24));
 }
 return w;
}
export function feedAnimal(w,id,player){
 const a=w.animals.find(a=>a.id===id);
 if(!a)return {ok:false,reason:'missing'};
 if(Math.hypot(a.x-player.x,a.z-player.z)>3)return {ok:false,reason:'distance'};
 if(a.lastFed===w.hour)return {ok:false,reason:'cooldown'};
 const feed=SPECIES[a.species].feed;
 if(!Number.isInteger(player[feed])||player[feed]<1)return {ok:false,reason:'feed'};
 player[feed]--;
 a.hunger=Math.max(0,a.hunger-45);
 a.trust=clamp(a.trust+35,0,100);
 a.lastFed=w.hour;
 if(a.trust>=100&&!a.owner){a.owner='traveler';a.homeX=a.x;a.homeZ=a.z;}
 return {ok:true,domesticated:a.owner==='traveler'};
}
function ready(a){
 return a.owner==='traveler'&&a.age>=SPECIES[a.species].adultHours&&a.trust>=100&&a.hunger<=65&&!a.pregnancy&&a.cooldown===0;
}
export function compatibleMates(w,id){
 const a=w.animals.find(a=>a.id===id);
 if(!a||!ready(a))return [];
 return w.animals.filter(b=>b.id!==id&&b.species===a.species&&b.sex!==a.sex&&ready(b)&&Math.hypot(a.x-b.x,a.z-b.z)<=8);
}
export function breedAnimals(w,id,mateId,player){
 const a=w.animals.find(a=>a.id===id),b=w.animals.find(a=>a.id===mateId);
 if(!a||!b)return {ok:false,reason:'missing'};
 if(Math.hypot(a.x-player.x,a.z-player.z)>3)return {ok:false,reason:'distance'};
 if(!compatibleMates(w,id).some(m=>m.id===mateId))return {ok:false,reason:'incompatible'};
 if(w.animals.length+w.animals.filter(a=>a.pregnancy).length>=CAPACITY)return {ok:false,reason:'capacity'};
 const mother=a.sex==='female'?a:b,father=a.sex==='male'?a:b;
 // Store inherited traits at conception; parents remain unaffected by the outcome.
 const blend=(key,min,max)=>Math.round(clamp((mother.traits[key]+father.traits[key])/2+(random(w)-.5)*12,min,max));
 mother.pregnancy={due:w.hour+SPECIES[a.species].gestation,
  traits:{size:blend('size',65,145),hardiness:blend('hardiness',20,100),coat:random(w)<.5?mother.traits.coat:father.traits.coat},
  sex:random(w)<.5?'female':'male'};
 father.cooldown=SPECIES[a.species].gestation;mother.cooldown=SPECIES[a.species].gestation+12;
 return {ok:true,motherId:mother.id,due:mother.pregnancy.due};
}
export function stepWildlife(w,season,hour){
 w.hour++;
 const newborn=[];
 for(const a of w.animals){
  a.age++;a.cooldown=Math.max(0,a.cooldown-1);
  // Wild grazers find forage automatically; winter and physical hardiness matter.
  const winter=season===3,hardiness=a.traits.hardiness;
  a.hunger=clamp(a.hunger+(winter?3.5:2)-((hour>=7&&hour<=18)?(winter?1+hardiness/50:3.3):0),0,100);
  if(a.owner===null&&a.lastFed<w.hour-24)a.trust=Math.max(0,a.trust-1);
  if(a.pregnancy&&a.pregnancy.due<=w.hour){
   const b=makeAnimal(w,a.species,a.pregnancy.sex,a.x,a.z,a.pregnancy.traits);
   b.owner=a.owner;b.trust=100;b.hunger=15;
   newborn.push(b);a.pregnancy=null;w.births++;
  }
 }
 w.animals.push(...newborn);
 return newborn;
}
export function ageScale(a){
 return .55+.45*clamp(a.age/SPECIES[a.species].adultHours,0,1);
}
export function animalLabel(a){
 return SPECIES[a.species].name+' '+a.id+' · '+(a.sex==='female'?'weiblich':'männlich');
}

/** Shearing is a repeatable, non-destructive source of wool from healthy tame adults. */
export function shearAnimal(w,id,player){
 const a=w.animals.find(a=>a.id===id);
 if(!a)return {ok:false,reason:'missing'};
 if(!Number.isFinite(player.x)||!Number.isFinite(player.z)||Math.hypot(a.x-player.x,a.z-player.z)>3)return {ok:false,reason:'distance'};
 if(a.species!=='sheep'||a.owner!=='traveler'||a.age<SPECIES.sheep.adultHours||a.hunger>65)return {ok:false,reason:'ineligible'};
 // Legacy saves and newly created animals have an initial full fleece.
 if(w.hour<(a.nextShearHour??0))return {ok:false,reason:'cooldown'};
 const wool=player.wool??0;
 if(!Number.isSafeInteger(wool)||wool<0||wool>Number.MAX_SAFE_INTEGER-2)return {ok:false,reason:'inventory'};
 const amount=a.traits.size>=110?2:1;
 player.wool=wool+amount;
 a.nextShearHour=w.hour+48;
 return {ok:true,amount};
}
