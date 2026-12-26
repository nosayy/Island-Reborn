// Versioned game assets avoid mixing a newer HTML release with an older worker.
const VERSION='0.0.14.0';
const CACHE='island-reborn-shell-'+VERSION;
const FILES=[
 './','./index.html',
 ...[
 'src/ui/styles.css','src/main.js','src/core/renovation-sites.js','src/core/projects.js','src/core/progress.js',
 'src/core/economy.js','src/core/resort.js','src/core/hotel.js','src/core/harbor.js','src/core/story.js','src/core/offline.js',
 'src/adventure/controller.js','src/adventure/scene.js','src/adventure/render-mode.js','src/adventure/scene3d.js','src/adventure/projection.js',
 'src/adventure/environment.js','src/adventure/world-art.js','src/adventure/actors.js','src/adventure/character-rig.js','src/adventure/third-person.js','src/adventure/navigation.js',
 'src/adventure/work-effects.js','src/adventure/surfaces.js','src/world/island.js'
 ].map(path=>'./'+path+'?v='+VERSION),
 './vendor/three-r180/three.module.js','./vendor/three-r180/three.core.js'
];
const BASE=self.registration.scope;
const allowed=new Set(FILES.map(path=>new URL(path,BASE).href));
const root=new URL(BASE),index=new URL('index.html',BASE);
function isGamePage(request){
 const u=new URL(request.url);
 return request.mode==='navigate'&&u.origin===root.origin&&(u.pathname===root.pathname||u.pathname===index.pathname);
}
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new Request(new URL(path,BASE),{cache:'reload'})))));
});
// Never discard saves. An explicit update request can activate a fully installed worker.
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('island-reborn-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 if(isGamePage(request)){
  // Always prefer the published HTML when online; the cached shell remains intact for offline use.
  event.respondWith((async()=>{try{const response=await fetch(request,{cache:'no-store'});if(response.ok)return response;}catch{}const cache=await caches.open(CACHE);return await cache.match(index.href)||await cache.match(root.href)||Response.error();})());return;
 }
 if(!allowed.has(request.url))return;
 event.respondWith(caches.open(CACHE).then(async cache=>{
  const hit=await cache.match(request);if(hit)return hit;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
 }));
});
