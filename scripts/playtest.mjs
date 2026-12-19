// Real headless Chromium playtest. Requires locally installed playwright and Chromium.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(process.argv[2]||'playtest-output');
const three=process.argv[3];
if(!three)throw new Error('Provide the path to the downloaded Three.js module.');
await mkdir(output,{recursive:true});
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
  if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8'}[extname(path)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':mime});res.end(await readFile(path));
 }catch(e){if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
let browser,page;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',error=>errors.push(String(error)));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js',route=>route.fulfill({path:three,contentType:'text/javascript'}));
 page.setDefaultTimeout(90000);
 await page.goto('http://127.0.0.1:'+server.address().port+'/prototype/index.html');
 await page.locator('canvas').waitFor();
 await page.locator('#enter').click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Münzen'));
 await page.waitForFunction(()=>Number(document.querySelector('canvas').dataset.drawCalls)>0);
 const calls=Number(await page.locator('canvas').getAttribute('data-draw-calls'));
 console.log('Initial visible-scene draw calls:',calls);
 assert.ok(calls<1000,'Unexpected draw-call regression: '+calls);
 await page.screenshot({path:resolve(output,'village-world.png')});
 await page.keyboard.press('v');
 await page.getByText('Dorfgemeinschaft',{exact:true}).waitFor();
 await page.locator('#sound').click();assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
 await page.locator('#sound').click();assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
 await page.getByText(/8 Bewohner/).waitFor();
 await page.screenshot({path:resolve(output,'village-simulation.png')});
 await page.getByRole('button',{name:'Schließen',exact:true}).click();
 await page.keyboard.press('i');
 await page.getByText('Reisebeutel',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Schließen',exact:true}).click();
 await page.evaluate(()=>document.exitPointerLock?.());
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wow-three-v1')));
 assert.equal(saved.settlement.agents.length,8);
 assert.ok(Object.keys(saved.resources).length>10);
 assert.equal(saved.wildlife.animals.length,8);
 assert.ok(Math.abs(saved.player.pitch)<.2,'Spawn camera must look forward, not at the sky');
 await page.reload();
 await page.locator('#enter').click();
 await page.keyboard.press('v');
 await page.getByText(/8 Bewohner/).waitFor();
 await page.getByRole('button',{name:'Schließen',exact:true}).click();
 await page.keyboard.press('b');
 await page.getByText('Tierwelt',{exact:true}).waitFor();
 await page.getByText(/8 Tiere/).waitFor();
 await page.screenshot({path:resolve(output,'wildlife-overview.png')});
 // Test an animal interaction in a seeded save, using the public game UI.
 await page.evaluate(()=>{
  const key='wow-three-v1',state=JSON.parse(localStorage.getItem(key)),a=state.wildlife.animals[0];
  Object.assign(state.player,{x:a.x+1.5,z:a.z,yaw:Math.PI/2,pitch:-.28,grain:2});
  delete state.holdings;delete state.player.wool;delete state.player.cloth;delete state.player.textiles;
  delete state.market.stock.wool;delete state.market.stock.cloth; // exercise legacy save migration
  localStorage.setItem(key,JSON.stringify(state));
 });
 await page.reload();
 await page.locator('#enter').click();
 await page.waitForFunction(()=>document.getElementById('target').textContent.includes('beobachten'),{},{timeout:20000});
 await page.keyboard.press('e');
 await page.getByText('Tier beobachten',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Getreide füttern (1)',exact:true}).click();
 await page.getByText(/Vertrauen 35/).waitFor();
 await page.screenshot({path:resolve(output,'animal-interaction.png')});
 // Tame an adult in a test fixture, then exercise actual shearing, site purchase and production controls.
 await page.locator('#save').click();
 await page.evaluate(()=>{
  const key='wow-three-v1',state=JSON.parse(localStorage.getItem(key)),a=state.wildlife.animals[0];
  Object.assign(a,{owner:'traveler',trust:100,hunger:0,age:99});
  Object.assign(state.player,{x:a.x+1.5,z:a.z,yaw:Math.PI/2,pitch:-.28});
  localStorage.setItem(key,JSON.stringify(state));
 });
 await page.reload();await page.locator('#enter').click();
 await page.waitForFunction(()=>document.getElementById('target').textContent.includes('beobachten'),{},{timeout:20000});
 await page.keyboard.press('e');
 await page.getByRole('button',{name:'Schaf scheren',exact:true}).click();
 await page.getByText(/Wolle wächst nach/).waitFor();
 await page.screenshot({path:resolve(output,'sheep-shearing.png')});
 await page.locator('#save').click();
 await page.evaluate(()=>{
  const key='wow-three-v1',state=JSON.parse(localStorage.getItem(key)),p=state.holdings.plots[0];
  Object.assign(state.player,{x:p.x,z:p.z+4.5,yaw:0,pitch:0,coins:12,plank:3,stone:2});
  localStorage.setItem(key,JSON.stringify(state));
 });
 await page.reload();await page.locator('#enter').click();
 await page.keyboard.press('l');
 await page.getByText('Grundstücke',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Fläche ansehen',exact:true}).first().click();
 await page.locator('#panel input').fill('Falkenweberei');
 await page.getByRole('button',{name:'Grundstück erwerben',exact:true}).click();
 await page.getByText('Falkenweberei · Dein Grundstück',{exact:true}).waitFor();
 await page.getByRole('button',{name:/Weberei bauen/}).click();
 await page.getByText('Falkenweberei · Weberei',{exact:true}).waitFor();
 const woolRow=page.locator('.marketRow').filter({hasText:'Wolle'});
 for(let i=0;i<2;i++)await woolRow.getByRole('button',{name:'Einlagern',exact:true}).click();
 await page.getByText('Wolle · Lager 2/16 · Beutel 0',{exact:true}).waitFor();
 await page.screenshot({path:resolve(output,'owned-weaving-workshop.png')});
 await page.getByText('Stoff · Lager 1/16 · Beutel 0',{exact:true}).waitFor({timeout:180000});
 await page.locator('.marketRow').filter({hasText:'Stoff'}).getByRole('button',{name:'Entnehmen',exact:true}).click();
 await page.getByText('Stoff · Lager 0/16 · Beutel 1',{exact:true}).waitFor();
 await page.screenshot({path:resolve(output,'woven-cloth.png')});
 await page.locator('#save').click();
 const businessSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('wow-three-v1')));
 assert.equal(businessSave.holdings.plots[0].businessName,'Falkenweberei');
 assert.equal(businessSave.holdings.plots[0].completed,1);
 assert.equal(businessSave.player.textiles.cloth[0].animalIds[0],1);
 await page.reload();await page.locator('#enter').click();
 await page.keyboard.press('l');
 await page.getByRole('button',{name:'Betrieb ansehen',exact:true}).click();
 await page.getByText('Falkenweberei · Weberei',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Schließen',exact:true}).click();
 await page.locator('#save').click();
 await page.evaluate(()=>{
  const key='wow-three-v1',state=JSON.parse(localStorage.getItem(key)),river=19+3*Math.sin(-3*.09);
  Object.assign(state.player,{x:river-5,z:-3,yaw:-Math.PI/2,pitch:-.08});
  localStorage.setItem(key,JSON.stringify(state));
 });
 await page.reload();await page.locator('#enter').click();
 await page.screenshot({path:resolve(output,'river-bridge.png')});
 // Walk the bridge with real keyboard input, then check the saved world position.
 await page.keyboard.down('Shift');await page.keyboard.down('w');
 await page.waitForTimeout(9000);
 await page.keyboard.up('w');await page.keyboard.up('Shift');
 await page.evaluate(()=>document.exitPointerLock?.());
 await page.locator('#save').click();
 const crossed=await page.evaluate(()=>JSON.parse(localStorage.getItem('wow-three-v1')).player);
 assert.ok(crossed.x>19+3*Math.sin(-3*.09)+3.25,'Traveler did not cross the river: '+crossed.x);
 assert.deepEqual(errors,[]);
 console.log('Chromium/WebGL playtest passed; screenshots saved to '+output);
}catch(error){
 console.error(error);
 if(page){await page.screenshot({path:resolve(output,'failure.png')}).catch(()=>{});console.error(await page.locator('#target').textContent().catch(()=>''));}
 process.exitCode=1;
}finally{
 await browser?.close();
 await new Promise(ok=>server.close(ok));
}
