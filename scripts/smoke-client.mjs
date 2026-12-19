// Run with the pinned Three.js module downloaded into a local file.
// This exercises actual scene geometry and game logic, not rasterization or pointer lock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(!process.argv[2])throw new Error('Provide the local three@0.169.0 module path.');
class Element{
 constructor(){this.children=[];this.style={};this.classList={toggle(){}};this.textContent='';}
 append(e){this.children.push(e)} prepend(e){this.children.unshift(e)}
 replaceChildren(){this.children=[]} requestPointerLock(){}
}
const els=new Map();
globalThis.document={body:new Element(),getElementById(id){if(!els.has(id))els.set(id,new Element());return els.get(id)},createElement(){return new Element()},addEventListener(){},pointerLockElement:null};
globalThis.window={addEventListener(){}};
globalThis.innerWidth=1280;globalThis.innerHeight=720;globalThis.devicePixelRatio=1;
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
globalThis.MockRenderer=class{constructor(){this.domElement=new Element();this.shadowMap={};}setSize(){}setPixelRatio(){}setAnimationLoop(cb){this.cb=cb}render(){}};
globalThis.MockClock=class{getDelta(){return .1}};
const client=new URL('../prototype/index.html',import.meta.url);
const html=readFileSync(client,'utf8');
let source=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
source=source.replace(/from '(\.\/[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL(path,client).href));
source=source.replace("import * as THREE from 'three';","import * as RealThree from "+JSON.stringify(pathToFileURL(resolve(process.argv[2])).href)+";\nconst THREE={...RealThree,WebGLRenderer:globalThis.MockRenderer,Clock:globalThis.MockClock};");
source+='\nexport {player,market,settlement,resources,frame,craft,transact,toggle,save,villagers,wildlife,animalMeshes,feedSelectedAnimal,breedSelectedAnimals,holdings,plotMeshes,shearSelectedAnimal,selectPlot,claimSelectedPlot,buildSelectedPlot,transferSelectedPlot,blocked,riverX,resourceBatches,syncResourceVisual};';
const game=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
game.frame();
document.getElementById('enter').onclick();
assert.ok(game.resources.some(r=>r.woodType==='pine'));
assert.ok(game.resourceBatches.length<20);
assert.ok(game.resourceBatches.reduce((n,m)=>n+m.count,0)>game.resources.length);
const sampleRock=game.resources.find(r=>r.type==='rock');
assert.ok(sampleRock.instances.length>0);
sampleRock.stock=0;game.syncResourceVisual(sampleRock);assert.equal(sampleRock.drawnStock,0);
for(let x=game.riverX(-3)-4;x<=game.riverX(-3)+4;x+=.25)assert.equal(game.blocked(x,-3),false,'Bridge must be traversable');
assert.equal(game.blocked(game.riverX(7),7),true,'Water away from bridge blocks walking');
assert.equal(game.blocked(game.riverX(-3),-1.6),true,'Bridge rail blocks stepping into water');
assert.ok(game.resources.some(r=>r.woodType==='oak'));
const start=game.villagers.map(v=>v.group.position.clone());
let moved=false;
for(let i=0;i<1300;i++){
 game.frame();
 if(game.villagers.some((v,j)=>v.group.position.distanceTo(start[j])>1))moved=true;
}
assert.ok(game.settlement.hour>=20);assert.ok(moved);
game.player.x=-7;game.player.z=5;
const balance=game.player.coins;
game.transact('wood','buy');
assert.ok(game.player.coins<balance);assert.equal(game.player.woodTypes.pine,1);
game.player.x=1;game.player.z=3;
game.craft('pine','carve');
assert.equal(game.player.items.length,1);assert.equal(game.player.woodTypes.pine,0);
game.player.x=-7;game.player.z=5;
game.transact('plank','sell');
assert.equal(game.player.items.length,0);assert.equal(game.player.plank,0);
assert.equal(game.wildlife.animals.length,8);
const animals=game.wildlife.animals.slice(0,2);
game.player.grain=6; // Set up a traveler with feed to exercise the production loop.
for(let i=0;i<3;i++){
 for(const a of animals){
  game.player.x=a.x;game.player.z=a.z;
  game.feedSelectedAnimal(a.id);
 }
 for(let f=0;f<65;f++)game.frame();
}
assert.ok(animals.every(a=>a.owner==='traveler'));assert.equal(game.player.grain,0);
animals[1].x=animals[0].x+1;animals[1].z=animals[0].z;
game.player.x=animals[0].x;game.player.z=animals[0].z;
game.breedSelectedAnimals(animals[0].id,animals[1].id);
assert.ok(animals[0].pregnancy);
for(let f=0;f<1950;f++)game.frame();
assert.equal(game.wildlife.animals.length,9);assert.equal(game.animalMeshes.size,9);
const ewe=game.wildlife.animals[0];
game.player.x=ewe.x;game.player.z=ewe.z;
game.shearSelectedAnimal(ewe.id);
assert.ok(game.player.wool>=2);assert.equal(game.player.textiles.wool[0].animalIds[0],ewe.id);
const plot=game.holdings.plots[0];
game.player.x=plot.x+2;game.player.z=plot.z;
game.player.coins=12;game.player.plank=3;game.player.stone=2; // fixture construction materials
game.selectPlot(plot.id);
game.claimSelectedPlot(plot.id,'Nordweber');
assert.equal(plot.owner,'traveler');assert.equal(game.player.coins,6);
game.buildSelectedPlot(plot.id,'loom');
assert.equal(plot.building,'loom');assert.equal(game.plotMeshes.get(plot.id).building,'loom');
assert.equal(game.player.plank,0);assert.equal(game.player.stone,0);
for(let i=0;i<2;i++)game.transferSelectedPlot(plot.id,'wool','deposit');
assert.equal(plot.stock.wool,2);
for(let f=0;f<260;f++)game.frame();
assert.equal(plot.stock.cloth,1);assert.equal(plot.stock.wool,0);
game.transferSelectedPlot(plot.id,'cloth','withdraw');
assert.equal(game.player.cloth,1);assert.equal(game.player.textiles.cloth[0].animalIds[0],ewe.id);
game.player.x=-7;game.player.z=5;
const balanceBeforeCloth=game.player.coins;
game.transact('cloth','sell');
assert.equal(game.player.cloth,0);assert.ok(game.player.coins>balanceBeforeCloth);
game.toggle('herd');assert.ok(document.getElementById('panel').children.some(e=>e.textContent.includes('1 Geburten')));
game.toggle('village');assert.ok(document.getElementById('panel').children.length>=10);
game.save();
const saved=JSON.parse(storage.get('wow-three-v1'));
assert.equal(saved.settlement.hour,game.settlement.hour);assert.ok(Object.keys(saved.resources).length>10);
// Import a fresh instance with the saved data still in the same mocked storage.
const restored=await import('data:text/javascript;base64,'+Buffer.from(source+'\n// reload').toString('base64'));
assert.equal(restored.settlement.hour,saved.settlement.hour);
assert.equal(restored.player.coins,saved.player.coins);
assert.deepEqual(restored.wildlife,saved.wildlife);assert.equal(restored.animalMeshes.size,9);
assert.deepEqual(restored.holdings,saved.holdings);assert.equal(restored.plotMeshes.get(plot.id).building,'loom');
assert.equal(restored.resources[0].stock,saved.resources[restored.resources[0].id]);
console.log('Integrated client smoke test passed:',game.settlement.hour,'simulated hours,',game.resources.length,'resource nodes,',game.resourceBatches.length,'instanced batches; save reload verified.');
