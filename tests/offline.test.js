import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
test('offline shell precaches all local module imports and ignores out-of-scope requests',async()=>{
 const code=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),handlers={},files=[],deleted=[];const scope='https://example.test/Island-Reborn/';
 const cache={addAll:async reqs=>files.push(...reqs.map(r=>r.url)),match:async()=>new Response('cached'),put:async()=>{}};
 const sandbox={URL,Request,Response,Set,Promise,caches:{open:async()=>cache,keys:async()=>['island-reborn-shell-old','unrelated','island-reborn-shell-0.0.10.0'],delete:async k=>deleted.push(k)},self:{registration:{scope},clients:{claim:async()=>{}},addEventListener:(type,fn)=>handlers[type]=fn},fetch:async()=>{throw Error('offline')}};
 vm.runInNewContext(code,sandbox);let result;
 handlers.install({waitUntil:p=>result=p});await result;
 for(const url of files){const path=url.slice(scope.length);if(path)assert.ok(existsSync(new URL('../'+path,import.meta.url)),path);}
 const localModules=files.filter(u=>u.endsWith('.js'));
 for(const url of localModules){const path=url.slice(scope.length),source=readFileSync(new URL('../'+path,import.meta.url),'utf8');for(const m of source.matchAll(/from\s+['"]([^'"]+)['"]/g)){if(m[1].startsWith('.'))assert.ok(files.includes(new URL(m[1],url).href),m[1]);}}
 handlers.activate({waitUntil:p=>result=p});await result;assert.deepEqual(deleted,['island-reborn-shell-old']);
 let responded=false;handlers.fetch({request:new Request('https://external.test/music.mp3'),respondWith:()=>responded=true});assert.equal(responded,false);
 handlers.fetch({request:new Request(scope+'index.html'),respondWith:p=>result=p});assert.equal(await (await result).text(),'cached');
});
