import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
test('offline shell precaches versioned module graph, local Three.js and isolates other requests',async()=>{
 const code=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),handlers={},files=[],deleted=[];const scope='https://example.test/Island-Reborn/';
 const version=code.match(/VERSION='([^']+)'/)[1];
 const cache={addAll:async reqs=>files.push(...reqs.map(r=>r.url)),match:async()=>new Response('cached'),put:async()=>{}};
 let online=false,skipped=0;
 const sandbox={URL,Request,Response,Set,Promise,caches:{open:async()=>cache,keys:async()=>['island-reborn-shell-old','unrelated','island-reborn-shell-'+version],delete:async k=>deleted.push(k)},self:{registration:{scope},clients:{claim:async()=>{}},skipWaiting:()=>skipped++,addEventListener:(type,fn)=>handlers[type]=fn},fetch:async()=>{if(online)return new Response('fresh');throw Error('offline')}};
 vm.runInNewContext(code,sandbox);let result;
 handlers.install({waitUntil:p=>result=p});await result;
 for(const url of files){const path=new URL(url).pathname.slice(new URL(scope).pathname.length);if(path)assert.ok(existsSync(new URL('../'+path,import.meta.url)),path);}
 const localModules=files.filter(u=>new URL(u).pathname.endsWith('.js'));
 for(const url of localModules){const path=new URL(url).pathname.slice(new URL(scope).pathname.length),source=readFileSync(new URL('../'+path,import.meta.url),'utf8');for(const m of source.matchAll(/from\s+['"]([^'"]+)['"]/g)){if(m[1].startsWith('.'))assert.ok(files.includes(new URL(m[1],url).href),m[1]);}}
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const m of html.matchAll(/(?:src|href)="(src\/[^"]+)"/g)){assert.ok(m[1].endsWith('?v='+version));assert.ok(files.includes(new URL(m[1],scope).href));}
 assert.ok(files.includes(scope+'vendor/three-r180/three.module.js'));assert.ok(files.includes(scope+'vendor/three-r180/three.core.js'));
 handlers.activate({waitUntil:p=>result=p});await result;assert.deepEqual(deleted,['island-reborn-shell-old']);
 handlers.message({data:{type:'ACTIVATE_UPDATE'}});assert.equal(skipped,1);
 let responded=false;for(const url of ['https://external.test/music.mp3',scope+'src/main.js',scope+'src/main.js?v=old'])handlers.fetch({request:new Request(url),respondWith:()=>responded=true});assert.equal(responded,false);
 handlers.fetch({request:new Request(scope+'src/main.js?v='+version),respondWith:p=>result=p});assert.equal(await (await result).text(),'cached');
 const navigation={url:scope+'?refresh=123',method:'GET',mode:'navigate'};online=true;handlers.fetch({request:navigation,respondWith:p=>result=p});assert.equal(await (await result).text(),'fresh');
 online=false;handlers.fetch({request:navigation,respondWith:p=>result=p});assert.equal(await (await result).text(),'cached');
});
