import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const html=readFileSync(new URL('../prototype/index.html',import.meta.url),'utf8');
test('the browser entry point contains syntactically valid JavaScript modules',()=>{
 const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script);
 const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:script,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
test('Three.js owns the sole animation scheduler',()=>{
 assert.equal((html.match(/renderer\.setAnimationLoop\(/g)||[]).length,1);
 assert.ok(!html.includes('requestAnimationFrame(frame)'));
});
