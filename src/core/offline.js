export async function registerOffline(status){
 if(!('serviceWorker' in navigator)||!globalThis.isSecureContext){status.textContent='Offline režim vyžaduje HTTPS';return false;}
 try{
  // Resolve from the game root even when hosted below /Island-Reborn/.
  await navigator.serviceWorker.register(new URL('../../sw.js',import.meta.url),{scope:new URL('../../',import.meta.url).href});
  status.textContent=navigator.serviceWorker.controller?'Hra dostupná offline':'Pripravujem offline súbory…';
  navigator.serviceWorker.addEventListener('controllerchange',()=>{status.textContent='Hra dostupná offline';});
  return true;
 }catch{status.textContent='Offline súbory nedostupné';return false;}
}
