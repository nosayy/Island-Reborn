import {actionFor} from './actors.js';
import {nextCargo,cargoSummary,CARGO} from '../core/harbor.js';
import {START,nodesFor,isLand,stepPosition,nearby,actionInfo,contractStars,nextContract,capacity,RESOURCES} from '../core/economy.js';
import {groveAccess,hotelAccess,harborAccess} from '../core/progress.js';
import {roomStats,HOTEL_PRODUCTS} from '../core/hotel.js';
import {nextGuest} from '../core/resort.js';
import {createRenderMode} from './render-mode.js';
export function createAdventure({progress,onChange}){
 const $=id=>document.getElementById(id),canvas=$('adventure-map'),scene=createRenderMode(canvas,$('adventure-render-status'));
 let area='bay',position={...START},target=null,active=false,frame=0,last=0,keys=new Set(),pointerKeys=new Map(),lastUI=0,simTime=0,fpsFrames=0,fpsStart=0,lastAction=null;
 const directions={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
 function clearInput(){keys.clear();pointerKeys.clear();target=null;}
 function refresh(now){
  const mode=progress.state.settings.graphics;$('graphics-toggle').textContent=mode==='2d'?'Prepnúť na 3D':'Prepnúť na 2D';
  $('camera-toggle').disabled=!scene.is3D();$('camera-toggle').textContent=progress.state.settings.camera==='close'?'Celý ostrov':'Priblížiť';
  const e=progress.state.economy,n=nearby(position,area),info=actionInfo(e,n,now);
  $('adventure-action').textContent=info.label;$('adventure-action').disabled=!info.ok;
  $('nearby-label').textContent=n?.label||'Vyber miesto na mape alebo použi šípky.';
  $('coins').textContent=e.coins;$('served').textContent=e.served;$('capacity').textContent=capacity(e);
  for(const key of Object.keys(e.inventory))$('inv-'+key).textContent=e.inventory[key];
  const goal=nextContract(e);$('contract').textContent=goal===null?'Všetky míľniky splnené!':`Hostia: ${e.served}/${goal} · odmena 1 ✦`;
  $('upgrade-level').textContent=e.upgrade+'/2';
  const guest=nextGuest(e),names={juice:'nápoj',coconut:'kokos',lime:'limeta',salad:'ovocný šalát',smoothie:'mangové smoothie'};$('guest-queue').textContent=e.resort.queue.length+'/4';$('guest-order').textContent=guest?(guest.ready>e.resort.clock?'Prichádza: ':'Objednávka: ')+names[guest.item]:'Čakáme na turistov';$('staff-count').textContent=e.resort.staff.length+'/2';const access=groveAccess(progress.state);$('area-title').textContent=area==='harbor'?'Prístav':area==='lagoon'?'Lagúna':area==='grove'?'Mangový sad':'Zátoka';$('area-status').textContent=e.grove?(area==='harbor'?'Lov, údiareň a dodávky na susedné ostrovy.':area==='lagoon'?'Ubytuj hostí, odhlás ich po pobyte a uprac izby.':area==='grove'?'Vyrob šalát alebo smoothie a predaj v zátoke.':'Sad je otvorený.'):access.label;$('area-grove').disabled=!e.grove&&!access.ok;$('area-grove').textContent=e.grove?'Mangový sad':'Odomknúť sad';$('area-bay').disabled=area==='bay';const hotel=hotelAccess(progress.state);$('area-lagoon').disabled=area==='lagoon'||!e.hotel.open&&!hotel.ok;$('area-lagoon').textContent=e.hotel.open?'Lagúna':'Otvoriť hotel';$('hotel-access').textContent=e.hotel.open?'':hotel.label;$('hotel-panel').hidden=area!=='lagoon';$('guest-panel').hidden=area==='lagoon'||area==='harbor';
  const port=harborAccess(progress.state);$('area-harbor').disabled=area==='harbor'||!e.harbor.open&&!port.ok;$('area-harbor').textContent=e.harbor.open?'Prístav':'Otvoriť prístav';$('harbor-access').textContent=e.harbor.open?'':port.label;$('harbor-panel').hidden=area!=='harbor';$('fish-inventory').hidden=!e.harbor.open;$('smoke-inventory').hidden=!e.harbor.open;
  if(area==='harbor'){
   const h=e.harbor,order=nextCargo(e),stats=cargoSummary(e),clock=e.resort.clock;
   $('cargo-order').textContent=order.name+' · '+order.coins+' mincí';
   $('cargo-needs').textContent=Object.entries(order.needs).map(([k,n])=>RESOURCES[k]+': '+e.inventory[k]+'/'+n).join(' · ');
   $('cargo-boats').textContent=h.boats.length+'/2';$('cargo-completed').textContent=h.fulfilled;$('cargo-revenue').textContent=h.revenue;
   $('cargo-status').textContent='Voľné '+stats.free+' · na mori '+stats.sailing+' · platby '+stats.ready;
   $('cargo-voyages').textContent=h.boats.map(b=>'Loď '+b.id+': '+(b.job===null?'v prístave':CARGO[b.job%CARGO.length].name+' · '+(b.until<=clock?'platba pripravená':(b.until-clock)+' s'))).join(' | ');
  }
  if(area==='lagoon'){const h=e.hotel,s=roomStats(e),b=h.queue[0];$('hotel-rooms').textContent=s.total;$('hotel-bookings').textContent=h.queue.length;$('hotel-stays').textContent=h.stays;$('hotel-revenue').textContent=h.revenue;$('hotel-order').textContent=b?'Rezervácia: 1 '+HOTEL_PRODUCTS[b.item].label:'Čakáme na rezervácie';$('hotel-room-status').textContent='Čisté '+s.clean+' · obsadené '+s.occupied+' · na odhlásenie '+s.ready+' · špinavé '+s.dirty+' · upratuje sa '+s.cleaning;}

 }
 function act(){
  if(!active||document.hidden||document.querySelector('dialog[open]'))return;const node=nearby(position,area),before=contractStars(progress.state.economy);
  if(!node)return;const now=Date.now();
  if(progress.dispatch({type:'economy-action',nodeId:node.id,area,position:{...position},now})){
   lastAction=actionFor(node.kind,area,now);
   const gained=contractStars(progress.state.economy)-before;
   $('adventure-feedback').textContent=gained?'Zmluva splnená! Získavaš '+gained+' ✦.':node.kind==='harvest'?'Surovina v batohu.':(node.kind==='craft'||node.kind==='recipe')?'Produkt pripravený!':node.kind==='sell'?'Hosť spokojný! Mince získané.':node.kind==='farm'?'Záhon aktualizovaný.':node.kind==='staff'?'Nový zamestnanec pracuje!':node.kind==='reception'?'Rezervácia alebo odhlásenie vybavené.':node.kind==='housekeeping'?'Upratovanie začalo.':node.kind==='hotel-upgrade'?'Nová izba je pripravená.':node.kind==='fish'?'Rybárska sieť aktualizovaná.':node.kind==='smoke'?'Udiareň aktualizovaná.':node.kind==='cargo'?'Náklad alebo platba vybavená.':node.kind==='harbor-upgrade'?'Druhá loď je pripravená!':'Stánok vylepšený!';
   onChange();refresh(Date.now());
  }
 }
 function tick(t){
  if(!active)return;const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;
  if(!fpsStart)fpsStart=t;fpsFrames++;if(t-fpsStart>=1000){$('adventure-fps').textContent=Math.round(fpsFrames*1000/(t-fpsStart))+' FPS';fpsStart=t;fpsFrames=0;}
  const paused=document.hidden||!!document.querySelector('dialog[open]');if(paused)clearInput();
  if(!paused){simTime+=dt;while(simTime>=1){simTime-=1;const before=contractStars(progress.state.economy),saved=progress.saved;progress.dispatch({type:'resort-tick'});const gained=contractStars(progress.state.economy)-before;if(gained){$('adventure-feedback').textContent='Zamestnanec dokončil zmluvu! +'+gained+' ✦';}if(gained||saved!==progress.saved)onChange();}}
  let dx=0,dy=0;for(const k of [...keys,...pointerKeys.values()]){const d=directions[k];if(d){dx+=d[0];dy+=d[1]}}
  if(dx||dy){target=null;const length=Math.hypot(dx,dy);position=stepPosition(position,{x:position.x+dx/length*100,y:position.y+dy/length*100},170*dt);}
  else if(target){const dist=Math.hypot(position.x-target.x,position.y-target.y);if(dist<3)target=null;else position=stepPosition(position,target,170*dt);}
  const now=Date.now();scene.draw(progress.state,position,target,nearby(position,area),now,simTime,area,lastAction);
  if(t-lastUI>100){refresh(now);lastUI=t}frame=requestAnimationFrame(tick);
 }
 canvas.addEventListener('pointerdown',e=>{if(!active||!e.isPrimary||document.hidden||document.querySelector('dialog[open]'))return;const p=scene.point(e,area);const n=nodesFor(area).find(n=>Math.hypot(n.x-p.x,n.y-p.y)<46);const dest=n?{x:n.x,y:n.y}:p;if(isLand(dest.x,dest.y))target=dest;});
 document.addEventListener('keydown',e=>{if(!active||document.querySelector('dialog[open]'))return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(directions[key]){e.preventDefault();keys.add(key)}else if(key==='e'&&!e.repeat){e.preventDefault();act();}});
 document.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
 window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
 for(const b of document.querySelectorAll('[data-direction]')){
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pointerKeys.set(e.pointerId,b.dataset.direction);target=null;const d=directions[b.dataset.direction];position=stepPosition(position,{x:position.x+d[0]*9,y:position.y+d[1]*9},9);refresh(Date.now());});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>pointerKeys.delete(e.pointerId));
  b.addEventListener('click',e=>{if(e.detail!==0||!active)return;const d=directions[b.dataset.direction];target=null;position=stepPosition(position,{x:position.x+d[0]*35,y:position.y+d[1]*35},35);refresh(Date.now());});
 }
 function travel(next){if(!active||area===next||document.hidden||document.querySelector('dialog[open]'))return;if(next==='grove'&&!progress.state.economy.grove){if(!progress.dispatch({type:'unlock-grove'}))return;onChange();}if(next==='lagoon'&&!progress.state.economy.hotel.open){if(!progress.dispatch({type:'unlock-hotel'}))return;onChange();}if(next==='harbor'&&!progress.state.economy.harbor.open){if(!progress.dispatch({type:'unlock-harbor'}))return;onChange();}clearInput();lastAction=null;area=next;position={...START};$('adventure-feedback').textContent=next==='harbor'?'Vitaj v rybárskom prístave!':next==='lagoon'?'Vitaj v hoteli Lagúna!':next==='grove'?'Vitaj v mangovom sade!':'Vitaj späť v zátoke!';refresh(Date.now());}
 $('area-bay').onclick=()=>travel('bay');$('area-grove').onclick=()=>travel('grove');$('area-lagoon').onclick=()=>travel('lagoon');$('area-harbor').onclick=()=>travel('harbor');
 $('adventure-action').onclick=act;
 $('camera-toggle').onclick=()=>{if(!scene.is3D())return;const camera=progress.state.settings.camera==='close'?'wide':'close';if(progress.dispatch({type:'settings',camera})){onChange();refresh(Date.now());}};
 $('graphics-toggle').onclick=()=>{const graphics=progress.state.settings.graphics==='2d'?'3d':'2d';if(progress.dispatch({type:'settings',graphics})){scene.setMode(graphics);onChange();refresh(Date.now());}};
 return {open(){if(active)return;active=true;scene.open(progress.state.settings.graphics);last=performance.now();lastUI=0;simTime=0;fpsFrames=0;fpsStart=0;$('adventure-fps').textContent='— FPS';refresh(Date.now());frame=requestAnimationFrame(tick)},close(){active=false;cancelAnimationFrame(frame);clearInput();scene.close();lastAction=null;},refresh(){refresh(Date.now())}};
}
