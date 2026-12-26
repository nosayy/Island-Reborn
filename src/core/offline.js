export async function registerOffline(status,updateButton){
 const sw=navigator.serviceWorker;
 if(!sw||!globalThis.isSecureContext){status.textContent='Offline režim vyžaduje HTTPS';if(updateButton)updateButton.hidden=true;return false;}
 try{
  const root=new URL('../../',import.meta.url);
  const registration=await sw.register(new URL('sw.js',root),{scope:root.href,updateViaCache:'none'});
  let updating=false;
  function show(){
   if(registration.waiting&&sw.controller){status.textContent='Nová verzia je pripravená';if(updateButton)updateButton.textContent='Nainštalovať aktualizáciu';}
   else{status.textContent=sw.controller?'Hra dostupná offline':'Pripravujem offline súbory…';if(updateButton)updateButton.textContent='Skontrolovať aktualizáciu';}
  }
  function reloadFresh(){const fresh=new URL(location.href);fresh.searchParams.set('refresh',Date.now().toString());location.replace(fresh.href);}
  function watch(worker){worker?.addEventListener('statechange',()=>{show();if(updating&&worker.state==='installed'&&registration.waiting){registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});}else if(updating&&worker.state==='redundant'){updating=false;if(updateButton)updateButton.disabled=false;status.textContent='Aktualizácia sa nepodarila. Progres zostáva.';}});}
  watch(registration.installing);
  registration.addEventListener('updatefound',()=>watch(registration.installing));
  sw.addEventListener('controllerchange',()=>{show();if(updating)reloadFresh();});
  if(updateButton)updateButton.onclick=async()=>{
   if(updating)return;updating=true;updateButton.disabled=true;status.textContent='Kontrolujem aktualizáciu…';
   try{await registration.update();if(registration.waiting){registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});return;}if(registration.installing){watch(registration.installing);return;}reloadFresh();}
   catch{updating=false;updateButton.disabled=false;status.textContent='Aktualizácia nedostupná. Uložený progres zostáva.';}
  };
  show();return true;
 }catch{status.textContent='Offline súbory nedostupné';if(updateButton)updateButton.hidden=true;return false;}
}
