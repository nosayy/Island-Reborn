import {joystickVector} from './third-person.js?v=0.0.13.1';
import {obstacles,walkStep,planPath,safeSpawn} from './navigation.js?v=0.0.13.1';
import {actionFor} from './actors.js?v=0.0.13.1';
import {inventoryGain} from './work-effects.js?v=0.0.13.1';
import {nextSite,atSite} from '../core/renovation-sites.js?v=0.0.13.1';
import {balance} from '../core/progress.js?v=0.0.13.1';
import {nextCargo,cargoSummary,CARGO} from '../core/harbor.js?v=0.0.13.1';
import {START,nodesFor,isLand,nearby,actionInfo,contractStars,nextContract,capacity,RESOURCES} from '../core/economy.js?v=0.0.13.1';
import {groveAccess,hotelAccess,harborAccess} from '../core/progress.js?v=0.0.13.1';
import {roomStats,HOTEL_PRODUCTS} from '../core/hotel.js?v=0.0.13.1';
import {nextGuest} from '../core/resort.js?v=0.0.13.1';
import {createRenderMode} from './render-mode.js?v=0.0.13.1';
export function createAdventure({progress,onChange,onRenovate=()=>{},onTravel=()=>{}}){
 const $=id=>document.getElementById(id),canvas=$('adventure-map'),scene=createRenderMode(canvas,$('adventure-render-status'));
 let area='bay',position={...START},target=null,active=false,frame=0,last=0,keys=new Set(),pointerKeys=new Map(),lastUI=0,simTime=0,fpsFrames=0,fpsStart=0,lastAction=null,path=[],drag=null,joy={x:0,y:0},joystickId=null;
 const joystick=$('joystick'),orientation=globalThis.matchMedia?.('(orientation: landscape)');
 const sideways=()=>orientation?.matches===true;
 const directions={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
 function paintJoy(){joystick.style?.setProperty('--jx',joy.x*25+'px');joystick.style?.setProperty('--jy',joy.y*25+'px');}
 function clearInput(){keys.clear();pointerKeys.clear();target=null;path=[];drag=null;joystickId=null;joy={x:0,y:0};paintJoy();}
 function canInput(){return active&&!sideways()&&!document.hidden&&!document.querySelector('dialog[open]');}
 function blocks(){return obstacles(area,progress.state);}
 function pickDestination(e){const p=scene.point(e,area);const n=nodesFor(area).filter(n=>Math.hypot(n.x-p.x,n.y-p.y)<46).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];const dest=n?{x:n.x,y:n.y}:p;if(!isLand(dest.x,dest.y))return;path=planPath(position,dest,blocks(),!!n);target=path.at(-1)||null;}
 function manual(dx,dy,distance){const len=Math.hypot(dx,dy);if(!len)return;const d=scene.direction(dx/len,dy/len);target=null;path=[];position=walkStep(position,{x:position.x+d.x*100,y:position.y+d.y*100},distance,blocks());}
 function refresh(now){
  const mode=progress.state.settings.graphics;$('graphics-toggle').textContent=mode==='2d'?'Prepnúť na 3D':'Prepnúť na 2D';
  $('camera-toggle').disabled=!scene.is3D();$('camera-toggle').textContent=progress.state.settings.camera==='third'?'Mapa':'3D';$('camera-toggle').setAttribute?.('aria-label',progress.state.settings.camera==='third'?'Mapa':'3D pohľad');$('adventure-controls').classList?.toggle('third-person',scene.isPerspective());$('look-help').hidden=!scene.isPerspective();
  const e=progress.state.economy,n=nearby(position,area),info=actionInfo(e,n,now);
  const site=nextSite(progress.state,area),siteButton=$('renovation-action');$('renovation-site').hidden=!site;
  if(site){const close=atSite(site,position),affordable=balance(progress.state)>=site.cost;$('renovation-name').textContent=site.name+' · '+site.cost+' ✦';siteButton.textContent=close?(affordable?'Renovovať':'Chýbajú body'):'Prejsť na miesto';siteButton.disabled=close&&!affordable;}
  $('adventure-action').textContent=info.label;$('adventure-action').disabled=!info.ok;
  $('nearby-label').textContent=n?.label||(scene.isPerspective()?'Priblíž sa k surovinám alebo budovám.':'Vyber miesto na mape alebo použi šípky.');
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
  if(!canInput())return;const node=nearby(position,area),before=contractStars(progress.state.economy);
  if(!node)return;const now=Date.now(),inventory={...progress.state.economy.inventory};
  if(progress.dispatch({type:'economy-action',nodeId:node.id,area,position:{...position},now})){
   lastAction={...actionFor(node.kind,area,now),node:{x:node.x,y:node.y},gain:inventoryGain(inventory,progress.state.economy.inventory)};
   const gained=contractStars(progress.state.economy)-before;
   $('adventure-feedback').textContent=gained?'Zmluva splnená! Získavaš '+gained+' ✦.':node.kind==='harvest'?'Surovina v batohu.':(node.kind==='craft'||node.kind==='recipe')?'Produkt pripravený!':node.kind==='sell'?'Hosť spokojný! Mince získané.':node.kind==='farm'?'Záhon aktualizovaný.':node.kind==='staff'?'Nový zamestnanec pracuje!':node.kind==='reception'?'Rezervácia alebo odhlásenie vybavené.':node.kind==='housekeeping'?'Upratovanie začalo.':node.kind==='hotel-upgrade'?'Nová izba je pripravená.':node.kind==='fish'?'Rybárska sieť aktualizovaná.':node.kind==='smoke'?'Udiareň aktualizovaná.':node.kind==='cargo'?'Náklad alebo platba vybavená.':node.kind==='harbor-upgrade'?'Druhá loď je pripravená!':'Stánok vylepšený!';
   onChange();refresh(Date.now());
  }
 }
 function tick(t){
  if(!active)return;if(sideways()){clearInput();last=t;fpsStart=0;fpsFrames=0;frame=requestAnimationFrame(tick);return;}const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;
  if(!fpsStart)fpsStart=t;fpsFrames++;if(t-fpsStart>=1000){$('adventure-fps').textContent=Math.round(fpsFrames*1000/(t-fpsStart))+' FPS';fpsStart=t;fpsFrames=0;}
  const paused=document.hidden||!!document.querySelector('dialog[open]');if(paused)clearInput();
  if(!paused){simTime+=dt;while(simTime>=1){simTime-=1;const before=contractStars(progress.state.economy),saved=progress.saved;progress.dispatch({type:'resort-tick'});const gained=contractStars(progress.state.economy)-before;if(gained){$('adventure-feedback').textContent='Zamestnanec dokončil zmluvu! +'+gained+' ✦';}if(gained||saved!==progress.saved)onChange();}}
  let dx=joy.x,dy=joy.y;for(const k of [...keys,...pointerKeys.values()]){const d=directions[k];if(d){dx+=d[0];dy+=d[1]}}
  if(dx||dy){manual(dx,dy,170*dt*Math.min(1,Math.hypot(dx,dy)));}
  else if(path.length){const waypoint=path[0],dist=Math.hypot(position.x-waypoint.x,position.y-waypoint.y);if(dist<3){path.shift();if(!path.length)target=null;}else {const next=walkStep(position,waypoint,170*dt,blocks());if(next===position){path=[];target=null;}else position=next;}}
  const now=Date.now();scene.draw(progress.state,position,target,nearby(position,area),now,simTime,area,lastAction);
  if(t-lastUI>100){refresh(now);lastUI=t}frame=requestAnimationFrame(tick);
 }
 canvas.addEventListener('pointerdown',e=>{if(!canInput()||!e.isPrimary)return;if(!scene.isPerspective()){pickDestination(e);return;}drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!canInput()||!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6){drag.moved=true;target=null;path=[];}if(drag.moved)scene.orbit(dx,dy);drag.x=e.clientX;drag.y=e.clientY;});
 canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const tap=!drag.moved;drag=null;if(tap&&canInput())pickDestination(e);});
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{drag=null;});
 joystick.addEventListener('pointerdown',e=>{if(!canInput()||joystickId!==null)return;e.preventDefault();joystickId=e.pointerId;joystick.setPointerCapture?.(e.pointerId);joy=joystickVector(e,joystick.getBoundingClientRect());target=null;path=[];paintJoy();});
 joystick.addEventListener('pointermove',e=>{if(e.pointerId===joystickId&&canInput()){joy=joystickVector(e,joystick.getBoundingClientRect());paintJoy();}});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(type,e=>{if(e.pointerId===joystickId){joystickId=null;joy={x:0,y:0};paintJoy();}});
 document.addEventListener('keydown',e=>{if(!canInput())return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(directions[key]){e.preventDefault();keys.add(key)}else if((key==='q'||key==='r')&&scene.isPerspective()){e.preventDefault();scene.orbit(key==='q'?-12:12,0);}else if(key==='e'&&!e.repeat){e.preventDefault();act();}});
 document.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
 orientation?.addEventListener?.('change',clearInput);window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
 for(const b of document.querySelectorAll('[data-direction]')){
  b.addEventListener('pointerdown',e=>{if(!canInput())return;e.preventDefault();b.setPointerCapture(e.pointerId);pointerKeys.set(e.pointerId,b.dataset.direction);const d=directions[b.dataset.direction];manual(d[0],d[1],9);refresh(Date.now());});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>pointerKeys.delete(e.pointerId));
  b.addEventListener('click',e=>{if(e.detail!==0||!canInput())return;const d=directions[b.dataset.direction];manual(d[0],d[1],35);refresh(Date.now());});
 }
 function travel(next){if(!active||sideways()||area===next||document.hidden)return;onTravel();if(document.querySelector('dialog[open]'))return;if(next==='grove'&&!progress.state.economy.grove){if(!progress.dispatch({type:'unlock-grove'}))return;onChange();}if(next==='lagoon'&&!progress.state.economy.hotel.open){if(!progress.dispatch({type:'unlock-hotel'}))return;onChange();}if(next==='harbor'&&!progress.state.economy.harbor.open){if(!progress.dispatch({type:'unlock-harbor'}))return;onChange();}clearInput();lastAction=null;area=next;position=safeSpawn(START,blocks());$('adventure-feedback').textContent=next==='harbor'?'Vitaj v rybárskom prístave!':next==='lagoon'?'Vitaj v hoteli Lagúna!':next==='grove'?'Vitaj v mangovom sade!':'Vitaj späť v zátoke!';refresh(Date.now());}
 $('area-bay').onclick=()=>travel('bay');$('area-grove').onclick=()=>travel('grove');$('area-lagoon').onclick=()=>travel('lagoon');$('area-harbor').onclick=()=>travel('harbor');
 $('adventure-action').onclick=act;
 $('renovation-action').onclick=()=>{
  if(!canInput())return;const site=nextSite(progress.state,area);if(!site)return;
  if(!atSite(site,position)){path=planPath(position,site,blocks());target=path.at(-1)||null;if(!target)$('adventure-feedback').textContent='Cesta je blokovaná. Priblíž sa joystickom.';return;}
  if(balance(progress.state)<site.cost)return;clearInput();onRenovate(site,{area,position:{...position}},()=>{lastAction={...actionFor('renovation',area,Date.now()),node:{x:site.x,y:site.y}};position=safeSpawn(position,blocks());$('adventure-feedback').textContent='Renovácia dokončená! '+site.name;refresh(Date.now());});
 };
 $('camera-toggle').onclick=()=>{if(!scene.is3D())return;clearInput();const camera=progress.state.settings.camera==='third'?'wide':'third';if(progress.dispatch({type:'settings',camera})){onChange();refresh(Date.now());}};
 $('graphics-toggle').onclick=()=>{const graphics=progress.state.settings.graphics==='2d'?'3d':'2d';if(progress.dispatch({type:'settings',graphics})){scene.setMode(graphics);onChange();refresh(Date.now());}};
 return {open(){if(active)return;active=true;scene.open(progress.state.settings.graphics);last=performance.now();lastUI=0;simTime=0;fpsFrames=0;fpsStart=0;$('adventure-fps').textContent='— FPS';refresh(Date.now());frame=requestAnimationFrame(tick)},close(){active=false;cancelAnimationFrame(frame);clearInput();scene.close();lastAction=null;},refresh(){refresh(Date.now())}};
}
