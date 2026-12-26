// Fixed-step resort simulation. It advances only while exploration is active.
export const GUEST_INTERVAL=9, GUEST_WALK=4, GUEST_PATIENCE=70, QUEUE_LIMIT=4;
export const FARM_GROW=22;
export const FARM_ITEMS={'farm-coconut':'coconut','farm-lime':'lime','farm-mango':'mango'};
export const STAFF=[
 {id:'cook',label:'Kuchár',served:8,coins:48,wood:4,interval:10},
 {id:'vendor',label:'Predavač',served:18,coins:112,wood:8,interval:12}
];
const LIMIT=100000000;
const uint=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
export function freshResort(){
 return {clock:0,nextGuest:9,serial:1,queue:[{id:1,item:'juice',arrived:0,ready:0}],departures:[],plots:{},staff:[],nextWork:{},missed:0};
}
export function normalizeResort(raw){
 if(!raw||typeof raw!=='object')return freshResort();
 const r=freshResort();r.clock=uint(raw.clock,LIMIT);r.nextGuest=Math.max(r.clock,Math.min(r.clock+GUEST_INTERVAL,uint(raw.nextGuest,LIMIT)));r.serial=uint(raw.serial,LIMIT);r.missed=uint(raw.missed,LIMIT);
 const seen=new Set();
 r.queue=(Array.isArray(raw.queue)?raw.queue:[]).filter(g=>g&&Number.isSafeInteger(g.id)&&g.id>0&&g.id<=r.serial&&!seen.has(g.id)&&['juice','coconut','lime','salad','smoothie'].includes(g.item)&&Number.isSafeInteger(g.arrived)&&g.arrived>=0&&g.arrived<=r.clock&&Number.isSafeInteger(g.ready)&&g.ready>=g.arrived&&g.ready<=g.arrived+GUEST_WALK&&r.clock-g.ready<GUEST_PATIENCE&&seen.add(g.id)).slice(0,QUEUE_LIMIT).map(g=>({id:g.id,item:g.item,arrived:g.arrived,ready:g.ready}));
 r.departures=(Array.isArray(raw.departures)?raw.departures:[]).filter(g=>g&&Number.isSafeInteger(g.id)&&g.id>0&&g.id<=r.serial&&Number.isSafeInteger(g.at)&&g.at>=0&&g.at<=r.clock&&r.clock-g.at<6).slice(-8).map(g=>({id:g.id,at:g.at}));
 for(const id of Object.keys(FARM_ITEMS)){const ready=raw.plots?.[id];if(Number.isSafeInteger(ready)&&ready>0&&ready<=r.clock+FARM_GROW)r.plots[id]=ready;}
 for(const worker of STAFF){if(!Array.isArray(raw.staff)||!raw.staff.includes(worker.id))break;r.staff.push(worker.id);r.nextWork[worker.id]=Math.max(r.clock,Math.min(r.clock+worker.interval,uint(raw.nextWork?.[worker.id],LIMIT)));}
 return r;
}
export function nextGuest(e){return e.resort.queue[0]??null;}
export function saleInfo(e){
 const g=nextGuest(e);
 if(!g)return {ok:false,label:'Čakáme na turistov'};
 if(g.ready>e.resort.clock)return {ok:false,label:'Hosť prichádza…'};
 const price=({juice:8,coconut:4,lime:4,salad:13,smoothie:15}[g.item]??0)+2*e.upgrade;
 const names={juice:'nápoj',coconut:'kokos',lime:'limetu',salad:'šalát',smoothie:'smoothie'};
 return {ok:e.inventory[g.item]>0&&e.coins<=LIMIT-price&&e.served<LIMIT,label:'Predať '+names[g.item]+' · +'+price+' mincí',item:g.item,price};
}
export function serveGuest(e){
 const info=saleInfo(e);if(!info.ok)return false;
 const g=e.resort.queue.shift();e.inventory[g.item]--;e.coins+=info.price;e.served++;e.resort.departures.push({id:g.id,at:e.resort.clock});return true;
}
export function farmInfo(e,id,cap){
 const item=FARM_ITEMS[id];if(!item)return {ok:false,label:'Neznámy záhon'};
 const ready=e.resort.plots[id],name=item==='lime'?'limetu':item==='mango'?'mango':'kokos';
 if(ready===undefined)return {ok:e.inventory[item]>=1&&e.coins>=2,label:'Zasadiť '+name+' · 2 mince'};
 if(ready>e.resort.clock)return {ok:false,label:'Rastie · '+(ready-e.resort.clock)+' s'};
 return {ok:e.inventory[item]<=cap-4,label:'Zozbierať 4 ks'};
}
export function farmAction(e,id,cap){
 if(!farmInfo(e,id,cap).ok)return false;
 const item=FARM_ITEMS[id];if(e.resort.plots[id]===undefined){e.inventory[item]--;e.coins-=2;e.resort.plots[id]=e.resort.clock+FARM_GROW;}
 else {e.inventory[item]+=4;delete e.resort.plots[id];}return true;
}
export function staffInfo(e){
 const w=STAFF[e.resort.staff.length];if(!w)return {ok:false,label:'Obaja zamestnanci pracujú'};
 if(e.served<w.served)return {ok:false,label:w.label+' · od '+w.served+' hostí'};
 return {ok:e.coins>=w.coins&&e.inventory.wood>=w.wood,label:w.label+' · '+w.coins+' mincí + '+w.wood+' drevo'};
}
export function hireStaff(e){
 if(!staffInfo(e).ok)return false;const w=STAFF[e.resort.staff.length];e.coins-=w.coins;e.inventory.wood-=w.wood;e.resort.staff.push(w.id);e.resort.nextWork[w.id]=e.resort.clock+w.interval;return true;
}
// Mutates only a normalized copy in economyTick. No offline catch-up or fabricated resources.
export function stepResort(e,cap){
 const r=e.resort;if(r.clock>=LIMIT)return false;r.clock++;
 const expired=r.queue.filter(g=>r.clock-g.ready>=GUEST_PATIENCE);
 r.queue=r.queue.filter(g=>r.clock-g.ready<GUEST_PATIENCE);r.missed=Math.min(LIMIT,r.missed+expired.length);
 for(const g of expired)r.departures.push({id:g.id,at:r.clock});
 r.departures=r.departures.filter(g=>r.clock-g.at<6).slice(-8);
 if(r.clock>=r.nextGuest){
  r.nextGuest=Math.min(LIMIT,r.clock+GUEST_INTERVAL);
  if(r.queue.length<QUEUE_LIMIT&&r.serial<LIMIT){
   const id=++r.serial;const item=e.grove&&id%7===0?'smoothie':e.grove&&id%6===0?'salad':e.served>=6&&id%4===0?'coconut':e.served>=12&&id%5===0?'lime':'juice';
   r.queue.push({id,item,arrived:r.clock,ready:r.clock+GUEST_WALK});
  }
 }
 for(const w of STAFF){
  if(!r.staff.includes(w.id)||r.clock<r.nextWork[w.id])continue;
  r.nextWork[w.id]=Math.min(LIMIT,r.clock+w.interval);
  if(w.id==='cook'&&e.inventory.coconut>0&&e.inventory.lime>0&&e.inventory.juice<cap){e.inventory.coconut--;e.inventory.lime--;e.inventory.juice++;}
  if(w.id==='vendor')serveGuest(e);
 }
 return true;
}
