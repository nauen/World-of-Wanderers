import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundscape,makeNoise} from '../prototype/audio.mjs';
test('procedural audio samples are deterministic, finite and bounded',()=>{
 const a=makeNoise(512,17),b=makeNoise(512,17);
 assert.deepEqual(a,b);assert.notDeepEqual(a,makeNoise(512,18));assert.equal(a.length,512);
 assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
 assert.throws(()=>makeNoise(-1),RangeError);
});
test('soundscape gracefully degrades where Web Audio is unavailable',()=>{
 const sound=createSoundscape();
 assert.equal(sound.start(),false);
 assert.equal(sound.toggle(),false);assert.equal(sound.enabled,false);
 sound.effect('coin');sound.update(.1,{moving:true});assert.equal(sound.toggle(),true);
});
