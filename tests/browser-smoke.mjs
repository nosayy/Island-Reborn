// Optional real-browser smoke check. No dependency is required for npm test.
// Run the game server first, then npm run test:browser with Playwright installed.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.GAME_URL||'http://127.0.0.1:8080/';
const browser=await chromium.launch({
 headless:true,
 ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
 args:process.env.SOFTWARE_WEBGL==='1'?['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-unsafe-swiftshader']
});
try{
 const context=await browser.newContext({viewport:{width:430,height:932},deviceScaleFactor:1,hasTouch:true,serviceWorkers:'block'});
 if(process.env.THREE_LOCAL_DIR)await context.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
  const name=route.request().url().split('/').pop();if(!['three.module.js','three.core.js'].includes(name)){await route.abort();return;}
  await route.fulfill({path:join(process.env.THREE_LOCAL_DIR,name),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});
 });
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const wait3D=()=>page.waitForFunction(()=>document.querySelector('#adventure-render-status').textContent==='3D režim',undefined,{timeout:30000});
 const screenshot=async area=>{if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:join(process.env.SCREENSHOT_DIR,area+'.png')});}};
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('#adventure-btn').click();await wait3D();
 await page.waitForFunction(()=>document.querySelector('.adventure-stage').classList.contains('perspective'));
 const assertFullscreen=async()=>{const r=await page.locator('.adventure-stage').boundingBox(),v=page.viewportSize();assert.ok(Math.abs(r.width-v.width)<=1&&Math.abs(r.height-v.height)<=1&&Math.abs(r.x)<=1&&Math.abs(r.y)<=1);assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),false);};
 await assertFullscreen();await screenshot('bay-third');
 await page.locator('#inventory-open').click();assert.equal(await page.locator('#game-panel').evaluate(e=>e.open),true);assert.equal(await page.locator('#game-panel-title').textContent(),'Batoh');
 await page.locator('#panel-close').click();assert.equal(await page.locator('#game-panel').evaluate(e=>e.open),false);
 await page.locator('#resort-open').click();assert.equal(await page.locator('#game-panel-title').textContent(),'Rezort');await page.locator('#panel-close').click();
 await page.locator('#pause-open').click();assert.equal(await page.locator('#game-panel-title').textContent(),'Pauza');
 await page.locator('#game-settings').click();
 for(const [quality,name] of [['eco','Úsporná · bez tieňov'],['high','Vysoká · ostrejšie tiene'],['balanced','Vyvážená · odporúčaná']]){
  await page.getByRole('button',{name,exact:true}).click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('island-reborn:progress:v1')).settings.quality),quality);
 }
 await page.locator('#modal-close').click();await wait3D();
 await page.setViewportSize({width:932,height:430});await page.locator('#rotate-notice').waitFor({state:'visible'});
 const clock=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('island-reborn:progress:v1')||'null')?.economy?.resort?.clock||0);
 const frozen=await clock();await page.waitForTimeout(1400);assert.equal(await clock(),frozen);
 await page.setViewportSize({width:430,height:932});await page.locator('#rotate-notice').waitFor({state:'hidden'});await assertFullscreen();await page.waitForTimeout(300);

 // Touch-like pointer holds on the analog control must move the actual player.
 const joy=await page.locator('#joystick').boundingBox();assert.ok(joy);
 await page.mouse.move(joy.x+joy.width*.19,joy.y+joy.height*.8);await page.mouse.down();
 await page.waitForFunction(()=>document.querySelector('#nearby-label').textContent==='Vylepšenia',undefined,{timeout:30000});await page.mouse.up();
 const stage=await page.locator('#adventure-map').boundingBox();await page.mouse.move(stage.x+stage.width*.55,stage.y+stage.height*.45);await page.mouse.down();await page.mouse.move(stage.x+stage.width*.82,stage.y+stage.height*.45,{steps:10});await page.mouse.up();await page.waitForTimeout(300);await screenshot('bay-orbit');
 await page.locator('#camera-toggle').click();await page.waitForFunction(()=>!document.querySelector('.adventure-stage').classList.contains('perspective'));await screenshot('bay-map');
 assert.equal(await page.locator('#camera-toggle').getAttribute('aria-label'),'3D pohľad');
 const marker=await page.evaluate(async()=>{
  const {stationMarker,mapFrame,mapToScreen}=await import(new URL('src/adventure/projection.js',document.baseURI));const {NODES}=await import(new URL('src/core/economy.js',document.baseURI));
  const p=stationMarker(NODES[0]),r=document.querySelector('#adventure-map').getBoundingClientRect();const v=mapToScreen(p,mapFrame(r.width,r.height));return {x:r.x+v.x,y:r.y+v.y};
 });
 await page.touchscreen.tap(marker.x,marker.y);
 try{await page.waitForFunction(()=>document.querySelector('#nearby-label').textContent==='Kokosová palma'&&!document.querySelector('#adventure-action').disabled,undefined,{timeout:45000});}
 catch(e){await screenshot('map-harvest-failed');console.error('Map destination diagnostic',marker,await page.locator('#nearby-label').textContent(),await page.locator('#adventure-action').textContent(),await page.locator('#adventure-fps').textContent());throw e;}

 await page.locator('#adventure-action').click();assert.equal(await page.locator('#inv-coconut').textContent(),'1');
 // Give the isolated test save two earned contract stars, then actually navigate and renovate.
 await page.evaluate(async()=>{const {SAVE_KEY}=await import(new URL('src/core/progress.js',document.baseURI));const p=JSON.parse(localStorage.getItem(SAVE_KEY));p.economy.served=3;localStorage.setItem(SAVE_KEY,JSON.stringify(p));});
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventure-btn').click();await wait3D();
 await page.locator('#renovation-action').click();
 await page.waitForFunction(()=>document.querySelector('#renovation-action').textContent==='Renovovať',undefined,{timeout:30000});
 await page.locator('#renovation-action').click();await page.getByRole('button',{name:'Korálová zátoka',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('#renovation-name').textContent.includes('Obnoviť chatku'));
 assert.equal(await page.evaluate(async()=>{const {SAVE_KEY}=await import(new URL('src/core/progress.js',document.baseURI));return JSON.parse(localStorage.getItem(SAVE_KEY)).renovations.beach;}),1);
 await screenshot('renovated-beach');
 await page.locator('#pause-open').click();await page.locator('#graphics-toggle').click();await page.waitForFunction(()=>document.querySelector('#adventure-render-status').textContent==='2D režim');
 await page.locator('#graphics-toggle').click();await page.locator('#resume-btn').click();await wait3D();
 // Isolated fixture: the real complete campaign is tested separately by full-resort.test.js.
 await page.evaluate(async()=>{
  const {freshProgress,applyCommand,SAVE_KEY}=await import(new URL('src/core/progress.js',document.baseURI));
  const {PROJECTS}=await import(new URL('src/core/projects.js',document.baseURI));let p=freshProgress();
  p.economy.served=129;p.economy.coins=1000;p.economy.upgrade=2;p.economy.inventory.wood=40;
  for(const project of PROJECTS){if(project.area==='grove'&&!p.economy.grove)p=applyCommand(p,{type:'unlock-grove'});p=applyCommand(p,{type:'renovate',id:project.id,choice:0});}
  p=applyCommand(p,{type:'unlock-hotel'});p.economy.hotel.stays=3;p=applyCommand(p,{type:'unlock-harbor'});localStorage.setItem(SAVE_KEY,JSON.stringify(p));
 });
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventure-btn').click();await wait3D();
 for(const area of ['grove','lagoon','harbor']){
  await page.locator('#travel-open').click();await page.locator('#area-'+area).click();await page.waitForTimeout(500);assert.equal(await page.locator('#adventure-render-status').textContent(),'3D režim');await screenshot(area);
 }
 await page.evaluate(()=>document.querySelector('.adventure-webgl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
 await page.waitForFunction(()=>document.querySelector('#adventure-render-status').textContent.includes('nedostupné'),undefined,{timeout:10000});
 assert.equal(await page.locator('.adventure-webgl').count(),0);
 assert.deepEqual(errors.filter(e=>!/WEBGL_lose_context|context lost|favicon|Failed to load resource/.test(e)),[]);
 console.log('PASS real Chromium: fullscreen portrait, landscape pause, graphics profiles, menus, all 4 scenes, perspective joystick/orbit, map touch harvest, on-site renovation, mode switch, context-loss fallback');
}finally{await browser.close();}
