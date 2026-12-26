// Port operations use the same persistent active-play clock as the resort.
const MAX=100000000;
const uint=(n,max=MAX)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
export const FISH_TIME=12, SMOKE_TIME=10, VOYAGE_TIME=32;
export const CARGO=[
 {id:'reef-cafe',name:'Kaviareň na útese',needs:{smokedFish:2,juice:2},coins:58},
 {id:'island-market',name:'Trh na susednom ostrove',needs:{fish:4,mango:3},coins:62},
 {id:'sailors',name:'Zásoby pre námorníkov',needs:{smokedFish:3,smoothie:2},coins:92},
 {id:'sunset',name:'Večera pri západe slnka',needs:{smokedFish:2,salad:3},coins:94}
];
const freeBoat=id=>({id,job:null,until:0});
export function freshHarbor(){return {open:false,fishUntil:null,smokeUntil:null,boats:[],dispatched:0,fulfilled:0,revenue:0};}
export function normalizeHarbor(raw,clock){
 const h=freshHarbor();if(raw?.open!==true)return h;h.open=true;
 for(const [key,duration] of [['fishUntil',FISH_TIME],['smokeUntil',SMOKE_TIME]]){
  const n=raw[key];if(Number.isSafeInteger(n)&&n>0&&n<=clock+duration)h[key]=n;
 }
 h.dispatched=uint(raw.dispatched);h.fulfilled=uint(raw.fulfilled,h.dispatched);h.revenue=uint(raw.revenue);
 const count=raw.boats?.length===2&&h.fulfilled>=4?2:1,seen=new Set();
 for(let id=1;id<=count;id++){
  const b=raw.boats?.[id-1];let boat=freeBoat(id);
  if(b?.id===id&&Number.isSafeInteger(b.job)&&b.job>=0&&b.job<h.dispatched&&!seen.has(b.job)&&Number.isSafeInteger(b.until)&&b.until>0&&b.until<=clock+VOYAGE_TIME){boat={id,job:b.job,until:b.until};seen.add(b.job);}
  h.boats.push(boat);
 }
 // Discard inconsistent counters rather than invent a missing cargo receipt.
 h.fulfilled=Math.min(h.fulfilled,h.dispatched-seen.size);
 return h;
}
export function openHarbor(e){if(e.harbor.open)return false;e.harbor={...freshHarbor(),open:true,boats:[freeBoat(1)]};return true;}
export function nextCargo(e){return CARGO[e.harbor.dispatched%CARGO.length];}
export function cargoSummary(e){const h=e.harbor,c=e.resort.clock;return {free:h.boats.filter(b=>b.job===null).length,sailing:h.boats.filter(b=>b.job!==null&&b.until>c).length,ready:h.boats.filter(b=>b.job!==null&&b.until<=c).length};}
export function harborInfo(e,kind,cap){
 const h=e.harbor,c=e.resort.clock,i=e.inventory;
 if(!h.open)return {ok:false,label:'Prístav zatvorený'};
 if(kind==='fish'){
  if(h.fishUntil===null)return {ok:i.fish<=cap-3,label:'Nahodiť sieť · 12 s'};
  if(h.fishUntil>c)return {ok:false,label:'Lov · '+(h.fishUntil-c)+' s'};
  return {ok:i.fish<=cap-3,label:'Vytiahnuť sieť · 3 ryby'};
 }
 if(kind==='smoke'){
  if(h.smokeUntil===null)return {ok:i.fish>=2&&i.wood>=1&&i.smokedFish<=cap-2,label:'Údiť · 2 ryby + 1 drevo'};
  if(h.smokeUntil>c)return {ok:false,label:'Údenie · '+(h.smokeUntil-c)+' s'};
  return {ok:i.smokedFish<=cap-2,label:'Vybrať 2 údené ryby'};
 }
 if(kind==='cargo'){
  const ready=h.boats.find(b=>b.job!==null&&b.until<=c);
  if(ready){const price=CARGO[ready.job%CARGO.length].coins;return {ok:e.coins<=MAX-price&&h.revenue<=MAX-price,label:'Prevziať platbu · +'+price+' mincí'};}
  const order=nextCargo(e);if(!h.boats.some(b=>b.job===null))return {ok:false,label:'Lode sú na mori'};
  return {ok:h.dispatched<MAX&&Object.entries(order.needs).every(([k,n])=>i[k]>=n),label:'Naložiť zásielku · '+order.coins+' mincí'};
 }
 if(kind==='harbor-upgrade'){
  if(h.boats.length>=2)return {ok:false,label:'Flotila je rozšírená'};
  if(h.fulfilled<4)return {ok:false,label:'Druhá loď · od 4 dodávok'};
  return {ok:e.coins>=180&&i.wood>=12,label:'Kúpiť loď · 180 mincí + 12 dreva'};
 }
 return {ok:false,label:'Nedostupné'};
}
export function harborAction(e,kind,cap){
 if(!harborInfo(e,kind,cap).ok)return false;
 const h=e.harbor,c=e.resort.clock,i=e.inventory;
 if(kind==='fish'){
  if(h.fishUntil===null)h.fishUntil=c+FISH_TIME;else{i.fish+=3;h.fishUntil=null;}
 }else if(kind==='smoke'){
  if(h.smokeUntil===null){i.fish-=2;i.wood--;h.smokeUntil=c+SMOKE_TIME;}else{i.smokedFish+=2;h.smokeUntil=null;}
 }else if(kind==='cargo'){
  const ready=h.boats.find(b=>b.job!==null&&b.until<=c);
  if(ready){const price=CARGO[ready.job%CARGO.length].coins;e.coins+=price;h.revenue+=price;h.fulfilled++;Object.assign(ready,freeBoat(ready.id));}
  else {const b=h.boats.find(b=>b.job===null),order=nextCargo(e);for(const [k,n] of Object.entries(order.needs))i[k]-=n;b.job=h.dispatched++;b.until=c+VOYAGE_TIME;}
 }else if(kind==='harbor-upgrade'){e.coins-=180;i.wood-=12;h.boats.push(freeBoat(2));}
 else return false;
 return true;
}
