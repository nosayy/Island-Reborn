// Real browser regression for mixed old worker/new HTML and fully offline 3D.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('.');
const legacy=`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.search)return;if(u.pathname.endsWith('/src/main.js'))e.respondWith(new Response('document.body.dataset.stale="true"',{headers:{'content-type':'text/javascript'}}));if(u.pathname.endsWith('/src/ui/styles.css'))e.respondWith(new Response('body{background:red}',{headers:{'content-type':'text/css'}}));});`;
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');const path=url.pathname;
 if(path==='/legacy-sw.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(legacy);return;}
 const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep)){res.writeHead(404);res.end();return;}
 try{const content=await readFile(file);res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css'}[extname(file)]||'application/octet-stream'),'cache-control':'no-store'});res.end(content);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({viewport:{width:430,height:932},hasTouch:true,serviceWorkers:'allow'});
 const page=await context.newPage();const external=[];context.on('request',req=>{if(!req.url().startsWith(base))external.push(req.url());});
 // Seed a minimal legacy scope without loading the real game yet.
 await page.goto(base+'legacy-sw.js');await page.evaluate(async()=>{await navigator.serviceWorker.register('/legacy-sw.js');await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('legacy-sw.js'));
 await page.evaluate(()=>localStorage.setItem('island-reborn:progress:v1',JSON.stringify({schema:1,revision:0,legacyStars:5,renovations:{beach:0,hut:1},economy:{coins:34,served:2},settings:{graphics:'3d'}})));
 await page.goto(base+'?fresh=1',{waitUntil:'domcontentloaded'});
 await page.locator('#adventure-btn').click();await page.waitForFunction(()=>document.querySelector('#adventure-render-status').textContent==='3D režim',undefined,{timeout:30000});
 assert.equal(await page.locator('#coins').textContent(),'34');assert.equal(await page.locator('#served').textContent(),'2');assert.equal(await page.locator('body').getAttribute('data-stale'),null);
 assert.equal(await page.locator('#renovation-name').textContent(),'Opraviť mólo · 2 ✦');
 await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,undefined,{timeout:30000});
 await page.locator('#pause-open').click();await page.locator('#adventure-back').click();await page.locator('#update-game').click();
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'),undefined,{timeout:30000});
 await page.waitForURL(/refresh=/);
 await page.waitForFunction(()=>document.querySelector('#offline-status').textContent==='Hra dostupná offline');
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#adventure-btn').click();
 await page.waitForFunction(()=>document.querySelector('#adventure-render-status').textContent==='3D režim',undefined,{timeout:30000});
 assert.equal(await page.locator('#coins').textContent(),'34');assert.equal(await page.locator('#served').textContent(),'2');assert.equal(await page.locator('.adventure-stage').evaluate(e=>e.classList.contains('perspective')),true);
 assert.deepEqual(external,[]);console.log('PASS old worker migration, versioned assets, stored progress, explicit update and offline local 3D');
}finally{await browser.close();await new Promise(r=>server.close(r));}
