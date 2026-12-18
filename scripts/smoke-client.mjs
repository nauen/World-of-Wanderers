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
source+='\nexport {player,market,settlement,resources,frame,craft,transact,toggle,save,villagers,wildlife,animalMeshes,feedSelectedAnimal,breedSelectedAnimals};';
const game=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
game.frame();
document.getElementById('enter').onclick();
assert.ok(game.resources.some(r=>r.woodType==='pine'));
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
assert.equal(restored.resources[0].stock,saved.resources[restored.resources[0].id]);
console.log('Integrated client smoke test passed:',game.settlement.hour,'simulated hours,',game.resources.length,'resource nodes; save reload verified.');
