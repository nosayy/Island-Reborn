// Cache only the static game shell. No user/account data or third-party requests.
const CACHE='island-reborn-shell-0.0.10.0';
const FILES=[
 './','./index.html','./src/ui/styles.css','./src/main.js',
 './src/core/renovation-sites.js','./src/core/projects.js','./src/core/progress.js',
 './src/core/economy.js','./src/core/resort.js','./src/core/hotel.js','./src/core/harbor.js','./src/core/story.js','./src/core/offline.js',
 './src/adventure/controller.js','./src/adventure/scene.js','./src/adventure/render-mode.js','./src/adventure/scene3d.js','./src/adventure/projection.js','./src/adventure/world-art.js','./src/adventure/actors.js','./src/adventure/character-rig.js','./src/adventure/third-person.js','./src/adventure/navigation.js','./src/adventure/work-effects.js','./src/adventure/surfaces.js','./src/world/island.js'
];
const BASE=self.registration.scope;
const allowed=new Set(FILES.map(path=>new URL(path,BASE).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new Request(new URL(path,BASE),{cache:'reload'})))));
});
// Do not force takeover: the new cache becomes active once old game tabs close.
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('island-reborn-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET'||!allowed.has(request.url))return;
 // A whole cached release stays consistent until the next service-worker activation.
 event.respondWith(caches.open(CACHE).then(async cache=>{
  const hit=await cache.match(request);if(hit)return hit;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
 }));
});
