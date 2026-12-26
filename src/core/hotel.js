// Hotel bookings, rooms and housekeeping share the resort's active-play clock.
export const BOOKING_INTERVAL=18, BOOKING_PATIENCE=90, STAY_TIME=36, CLEAN_TIME=7, MAX_ROOMS=4;
const MAX=100000000;
const uint=(n,max=MAX)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
export const HOTEL_PRODUCTS={juice:{label:'nápoj',price:24},salad:{label:'šalát',price:32},smoothie:{label:'smoothie',price:36}};
const cleanRoom=id=>({id,state:'clean',until:0,item:null});
export function freshHotel(){return {open:false,rooms:[],queue:[],serial:0,nextBooking:0,stays:0,revenue:0,missed:0};}
export function normalizeHotel(raw,clock){
 const h=freshHotel();if(raw?.open!==true)return h;h.open=true;h.stays=uint(raw.stays);h.revenue=uint(raw.revenue);h.missed=uint(raw.missed);h.serial=uint(raw.serial);
 h.nextBooking=Math.max(clock,Math.min(clock+BOOKING_INTERVAL,uint(raw.nextBooking)));
 const count=Math.max(2,Math.min(MAX_ROOMS,Array.isArray(raw.rooms)?raw.rooms.length:0));
 for(let id=1;id<=count;id++){
  const r=raw.rooms?.[id-1];let room=cleanRoom(id);
  if(r?.id===id){
   if(r.state==='dirty')room={id,state:'dirty',until:0,item:null};
   else if(r.state==='cleaning'&&Number.isSafeInteger(r.until)&&r.until>clock&&r.until<=clock+CLEAN_TIME)room={id,state:'cleaning',until:r.until,item:null};
   else if(r.state==='occupied'&&Object.hasOwn(HOTEL_PRODUCTS,r.item)&&Number.isSafeInteger(r.until)&&r.until>=0&&r.until<=clock+STAY_TIME)room={id,state:'occupied',until:r.until,item:r.item};
  }
  h.rooms.push(room);
 }
 const seen=new Set();h.queue=(Array.isArray(raw.queue)?raw.queue:[]).filter(b=>b&&Number.isSafeInteger(b.id)&&b.id>0&&b.id<=h.serial&&!seen.has(b.id)&&Object.hasOwn(HOTEL_PRODUCTS,b.item)&&Number.isSafeInteger(b.arrived)&&b.arrived>=0&&b.arrived<=clock&&clock-b.arrived<BOOKING_PATIENCE&&seen.add(b.id)).slice(0,3).map(b=>({id:b.id,item:b.item,arrived:b.arrived}));return h;
}
export function openHotel(e){if(e.hotel.open)return false;e.hotel={...freshHotel(),open:true,rooms:[cleanRoom(1),cleanRoom(2)],queue:[{id:1,item:'juice',arrived:e.resort.clock}],serial:1,nextBooking:e.resort.clock+BOOKING_INTERVAL};return true;}
export function roomStats(e){const h=e.hotel;return {clean:h.rooms.filter(r=>r.state==='clean').length,occupied:h.rooms.filter(r=>r.state==='occupied').length,dirty:h.rooms.filter(r=>r.state==='dirty').length,cleaning:h.rooms.filter(r=>r.state==='cleaning').length,ready:h.rooms.filter(r=>r.state==='occupied'&&r.until<=e.resort.clock).length,total:h.rooms.length};}
export function hotelUpgradeCost(e){const n=e.hotel.rooms.length;return n===2?{stays:3,coins:72,wood:8}:n===3?{stays:8,coins:140,wood:12}:null;}
export function hotelInfo(e,kind){
 const h=e.hotel,clock=e.resort.clock;if(!h.open)return {ok:false,label:'Najprv otvor hotel'};
 if(kind==='reception'){
  const ready=h.rooms.find(r=>r.state==='occupied'&&r.until<=clock);
  if(ready){const price=HOTEL_PRODUCTS[ready.item].price;return {ok:e.coins<=MAX-price&&h.revenue<=MAX-price&&h.stays<MAX,label:'Odhlásiť hosťa · +'+price+' mincí'};}
  const booking=h.queue[0];if(!booking)return {ok:false,label:'Čakáme na rezerváciu'};
  if(!h.rooms.some(r=>r.state==='clean'))return {ok:false,label:'Žiadna čistá izba'};
  const item=HOTEL_PRODUCTS[booking.item];return {ok:e.inventory[booking.item]>0,label:'Ubytovať · 1 '+item.label};
 }
 if(kind==='housekeeping'){
  const dirty=h.rooms.find(r=>r.state==='dirty');if(dirty)return {ok:true,label:'Upratať izbu '+dirty.id};
  return {ok:false,label:h.rooms.some(r=>r.state==='cleaning')?'Upratovanie prebieha':'Izby sú čisté'};
 }
 if(kind==='hotel-upgrade'){
  const c=hotelUpgradeCost(e);if(!c)return {ok:false,label:'Hotel je plne rozšírený'};
  if(h.stays<c.stays)return {ok:false,label:'Izba navyše · od '+c.stays+' pobytov'};
  return {ok:e.coins>=c.coins&&e.inventory.wood>=c.wood,label:'Pridať izbu · '+c.coins+' mincí + '+c.wood+' drevo'};
 }
 return {ok:false,label:'Nedostupné'};
}
export function hotelAction(e,kind){
 if(!hotelInfo(e,kind).ok)return false;const h=e.hotel,clock=e.resort.clock;
 if(kind==='reception'){
  const ready=h.rooms.find(r=>r.state==='occupied'&&r.until<=clock);
  if(ready){const price=HOTEL_PRODUCTS[ready.item].price;e.coins+=price;h.revenue+=price;h.stays++;Object.assign(ready,{state:'dirty',until:0,item:null});}
  else {const room=h.rooms.find(r=>r.state==='clean'),booking=h.queue.shift();e.inventory[booking.item]--;Object.assign(room,{state:'occupied',until:clock+STAY_TIME,item:booking.item});}
 }else if(kind==='housekeeping'){const room=h.rooms.find(r=>r.state==='dirty');Object.assign(room,{state:'cleaning',until:clock+CLEAN_TIME,item:null});}
 else if(kind==='hotel-upgrade'){const c=hotelUpgradeCost(e);e.coins-=c.coins;e.inventory.wood-=c.wood;h.rooms.push(cleanRoom(h.rooms.length+1));}
 else return false;
 return true;
}
export function stepHotel(e){
 const h=e.hotel,clock=e.resort.clock;if(!h.open)return;
 for(const room of h.rooms)if(room.state==='cleaning'&&room.until<=clock)Object.assign(room,cleanRoom(room.id));
 const expired=h.queue.filter(b=>clock-b.arrived>=BOOKING_PATIENCE).length;h.queue=h.queue.filter(b=>clock-b.arrived<BOOKING_PATIENCE);h.missed=Math.min(MAX,h.missed+expired);
 if(clock>=h.nextBooking){h.nextBooking=Math.min(MAX,clock+BOOKING_INTERVAL);if(h.queue.length<3&&h.serial<MAX){const id=++h.serial;const item=id%3===0?'smoothie':id%2===0?'salad':'juice';h.queue.push({id,item,arrived:clock});}}
}
