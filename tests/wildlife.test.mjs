import test from 'node:test';
import assert from 'node:assert/strict';
import {createWildlife,feedAnimal,breedAnimals,compatibleMates,stepWildlife,ageScale,SPECIES,shearAnimal} from '../prototype/wildlife.mjs';
function tame(w,a){
 const player={x:a.x,z:a.z,grain:6};
 for(let i=0;i<3;i++){assert.ok(feedAnimal(w,a.id,player).ok);stepWildlife(w,0,12);}
 assert.equal(a.owner,'traveler');return player;
}
test('wildlife begins with both species, sexes and distinct heritable traits',()=>{
 const w=createWildlife();
 assert.equal(w.animals.length,8);
 assert.equal(new Set(w.animals.map(a=>a.species)).size,2);
 assert.equal(new Set(w.animals.map(a=>a.traits.size)).size,8);
 assert.ok(w.animals.every(a=>a.owner===null&&ageScale(a)===1));
});
test('feeding uses grain, requires proximity, and cannot be spammed in one hour',()=>{
 const w=createWildlife(),a=w.animals[0],player={x:999,z:999,grain:4};
 assert.equal(feedAnimal(w,a.id,player).reason,'distance');
 player.x=a.x;player.z=a.z;
 assert.ok(feedAnimal(w,a.id,player).ok);
 assert.equal(feedAnimal(w,a.id,player).reason,'cooldown');
 assert.equal(a.trust,35);assert.equal(player.grain,3);
 stepWildlife(w,0,12);assert.ok(feedAnimal(w,a.id,player).ok);
 stepWildlife(w,0,12);assert.ok(feedAnimal(w,a.id,player).domesticated);
 assert.equal(player.grain,1);assert.equal(a.owner,'traveler');
});
test('only nearby mature tame animals of opposite sexes and same species breed',()=>{
 const w=createWildlife(),[a,b,c]=w.animals;
 const p=tame(w,a);tame(w,b);tame(w,c);
 assert.deepEqual(compatibleMates(w,a.id).map(a=>a.id),[b.id]);
 assert.equal(breedAnimals(w,a.id,c.id,p).reason,'incompatible');
 assert.ok(breedAnimals(w,a.id,b.id,p).ok);
 assert.notEqual(a.pregnancy,null);assert.equal(b.pregnancy,null);
 assert.equal(breedAnimals(w,a.id,b.id,p).ok,false);
});
test('pregnancy persists safely and produces deterministic inherited traits',()=>{
 const w=createWildlife(),[a,b]=w.animals;preset(a);preset(b);
 function preset(a){a.owner='traveler';a.trust=100;a.hunger=0}
 assert.ok(breedAnimals(w,a.id,b.id,{x:a.x,z:a.z}).ok);
 const saved=JSON.parse(JSON.stringify(w));
 let born=[];
 for(let i=0;i<SPECIES.sheep.gestation;i++)born.push(...stepWildlife(saved,0,12));
 assert.equal(born.length,1);assert.equal(saved.animals.length,9);assert.equal(saved.births,1);
 const baby=born[0];
 assert.equal(baby.owner,'traveler');assert.equal(baby.age,0);assert.equal(ageScale(baby),.55);
 assert.ok(Math.abs(baby.traits.size-(a.traits.size+b.traits.size)/2)<=6);
 assert.ok([a.traits.coat,b.traits.coat].includes(baby.traits.coat));
});
test('winter makes animals hungry and hardy individuals forage more successfully',()=>{
 const w=createWildlife(),[a,b]=w.animals;
 a.hunger=b.hunger=30;a.traits.hardiness=20;b.traits.hardiness=100;
 for(let i=0;i<12;i++)stepWildlife(w,3,12);
 assert.ok(a.hunger>b.hunger);assert.ok(a.hunger>30);
});

test('wool requires a nearby fed tame adult sheep and regrows after 48 hours',()=>{
 const w=createWildlife(),[a,b]=w.animals,p={x:a.x,z:a.z};
 assert.equal(shearAnimal(w,a.id,p).reason,'ineligible');
 a.owner='traveler';a.hunger=66;
 assert.equal(shearAnimal(w,a.id,p).reason,'ineligible');
 a.hunger=0;a.age=0;
 assert.equal(shearAnimal(w,a.id,p).reason,'ineligible');
 a.age=SPECIES.sheep.adultHours;
 assert.equal(shearAnimal(w,a.id,{x:NaN,z:a.z}).reason,'distance');
 assert.equal(shearAnimal(w,a.id,{x:999,z:999}).reason,'distance');
 assert.deepEqual(shearAnimal(w,a.id,p),{ok:true,amount:1});
 assert.equal(p.wool,1);
 const restored=JSON.parse(JSON.stringify(w));
 assert.equal(shearAnimal(restored,a.id,p).reason,'cooldown');
 restored.hour+=47;
 assert.equal(shearAnimal(restored,a.id,p).reason,'cooldown');
 restored.hour++;
 assert.ok(shearAnimal(restored,a.id,p).ok);
 assert.equal(p.wool,2);
 b.owner='traveler';b.hunger=0;p.x=b.x;p.z=b.z;
 assert.equal(shearAnimal(w,b.id,p).amount,2);
 assert.equal(p.wool,4);
 const deer=w.animals.find(a=>a.species==='deer');
 deer.owner='traveler';deer.hunger=0;p.x=deer.x;p.z=deer.z;
 assert.equal(shearAnimal(w,deer.id,p).reason,'ineligible');
 assert.equal(p.wool,4);
});
