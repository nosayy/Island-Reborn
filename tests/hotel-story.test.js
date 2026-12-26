import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,applyCommand,normalize,hotelAccess,balance,LocalRepository,ProgressService} from '../src/core/progress.js';
import {PROJECTS} from '../src/core/projects.js';
import {LAGOON_NODES,freshEconomy,economyAction,economyTick,isLand,nearby} from '../src/core/economy.js';
import {openHotel,roomStats,STAY_TIME,CLEAN_TIME,BOOKING_PATIENCE,HOTEL_PRODUCTS} from '../src/core/hotel.js';
import {QUESTS,DELIVERIES,currentQuest,normalizeStory} from '../src/core/story.js';
const cmd=(id,now=10000)=>{const n=LAGOON_NODES.find(n=>n.id===id);return {type:'economy-action',nodeId:id,area:'lagoon',position:{x:n.x,y:n.y},now}};
const action=(e,id,now)=>economyAction(e,cmd(id,now));
const ticks=(e,n)=>{for(let i=0;i<n;i++)e=economyTick(e);return e;};
function allRenovations(p){
 for(const project of PROJECTS){if(project.area==='grove'&&!p.economy.grove)p=applyCommand(p,{type:'unlock-grove'});p=applyCommand(p,{type:'renovate',id:project.id,choice:0});}
 return p;
}
function resortHotel(){let p=freshProgress();p.economy.served=129;p.economy.coins=120;p.economy.inventory.wood=16;p=allRenovations(p);return applyCommand(p,{type:'unlock-hotel'});}
test('hotel unlock requires grove renovations and supports resource progression',()=>{
 let p=freshProgress();assert.equal(applyCommand(p,{type:'unlock-hotel'}),p);assert.equal(action(p.economy,'lagoon-reception'),null);
 p=resortHotel();assert.equal(p.economy.hotel.open,true);assert.equal(p.economy.hotel.rooms.length,2);assert.equal(balance(p),0);assert.equal(applyCommand(p,{type:'unlock-hotel'}),p);
 let q=freshProgress();q.economy.served=129;q.economy.coins=250;q.economy.inventory.wood=30;q=allRenovations(q);
 assert.ok(hotelAccess(q).ok);const coins=q.economy.coins,wood=q.economy.inventory.wood;q=applyCommand(q,{type:'unlock-hotel'});assert.equal(q.economy.coins,coins-80);assert.equal(q.economy.inventory.wood,wood-10);assert.equal(q.economy.hotel.open,true);assert.deepEqual(normalize(q),q);
});
test('lagoon is traversable and check-in consumes real supplies without paying early',()=>{
 let e=freshEconomy();openHotel(e);for(const n of LAGOON_NODES){assert.ok(isLand(n.x,n.y));assert.equal(nearby(n,'lagoon').id,n.id);}
 assert.equal(action(e,'lagoon-reception'),null);e.inventory.juice=1;const first=action(e,'lagoon-reception');assert.equal(first.inventory.juice,0);assert.equal(first.coins,0);assert.equal(first.hotel.stays,0);assert.equal(roomStats(first).occupied,1);assert.equal(action(first,'lagoon-reception'),null);
});
test('hotel checkout pays one time and housekeeping has a real timer',()=>{
 let e=freshEconomy();openHotel(e);e.inventory.juice=1;e=action(e,'lagoon-reception');e=ticks(e,STAY_TIME-1);assert.equal(roomStats(e).ready,0);e=ticks(e,1);assert.equal(roomStats(e).ready,1);e=action(e,'lagoon-reception');assert.equal(e.coins,24);assert.equal(e.hotel.revenue,24);assert.equal(e.hotel.stays,1);assert.equal(roomStats(e).dirty,1);
 assert.equal(action(e,'lagoon-reception'),null);e=action(e,'lagoon-housekeeping');assert.equal(roomStats(e).cleaning,1);assert.equal(action(e,'lagoon-housekeeping'),null);e=ticks(e,CLEAN_TIME-1);assert.equal(roomStats(e).cleaning,1);e=ticks(e,1);assert.equal(roomStats(e).clean,2);assert.equal(e.coins,24);
});
test('room expansions are gated, debit resources and cap at four',()=>{
 let e=freshEconomy();openHotel(e);e.coins=400;e.inventory.wood=20;assert.equal(action(e,'lagoon-upgrade'),null);
 e.hotel.stays=3;e=action(e,'lagoon-upgrade');assert.equal(e.hotel.rooms.length,3);assert.equal(e.coins,328);assert.equal(e.inventory.wood,12);assert.equal(action(e,'lagoon-upgrade'),null);
 e.hotel.stays=8;e=action(e,'lagoon-upgrade');assert.equal(e.hotel.rooms.length,4);assert.equal(e.coins,188);assert.equal(e.inventory.wood,0);assert.equal(action(e,'lagoon-upgrade'),null);
});
test('booking capacity and patience are bounded with a persistent hotel',()=>{
 const p=resortHotel();let e=ticks(p.economy,BOOKING_PATIENCE+60);assert.ok(e.hotel.queue.length<=3);assert.ok(e.hotel.missed>0);
 p.economy=e;const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const repo=new LocalRepository(storage);repo.save(p);const service=new ProgressService(repo);assert.deepEqual(service.state.economy.hotel,e.hotel);
});
test('eight completed stays and four rooms can be reached with ordinary hotel commands',()=>{
 let e=freshEconomy();openHotel(e);e.coins=400;e.inventory.wood=20;
 for(let i=0;i<8;i++){
  while(!e.hotel.queue.length)e=economyTick(e);
  const item=e.hotel.queue[0].item;e.inventory[item]=1;e=action(e,'lagoon-reception');assert.ok(e);
  e=ticks(e,STAY_TIME);const prev=e.hotel.stays,coins=e.coins;e=action(e,'lagoon-reception');assert.equal(e.hotel.stays,prev+1);assert.equal(e.coins,coins+HOTEL_PRODUCTS[item].price);
  e=action(e,'lagoon-housekeeping');e=ticks(e,CLEAN_TIME);
  if(e.hotel.stays===3||e.hotel.stays===8)e=action(e,'lagoon-upgrade');
 }
 assert.equal(e.hotel.stays,8);assert.equal(e.hotel.rooms.length,4);assert.ok(e.hotel.revenue>=192);
});
test('story quests are sequential, requirements are real and rewards cannot be collected twice',()=>{
 let p=freshProgress();assert.equal(currentQuest(p).id,'arrival');assert.equal(applyCommand(p,{type:'claim-quest',id:'arrival'}),p);assert.equal(applyCommand(p,{type:'claim-quest',id:'pier'}),p);
 p.economy.served=1;p=applyCommand(p,{type:'renovate',id:'beach',choice:0});p=applyCommand(p,{type:'claim-quest',id:'arrival'});assert.equal(p.economy.coins,8);assert.equal(applyCommand(p,{type:'claim-quest',id:'arrival'}),p);assert.equal(currentQuest(p).id,'first-customer');assert.deepEqual(normalizeStory({quests:['pier','arrival','arrival'],deliveries:['fake','pier-picnic','pier-picnic']}),{quests:['arrival'],deliveries:['pier-picnic']});
});
test('multi-item delivery consumes all required items atomically and persists one-time reward',()=>{
 let p=resortHotel();const d=DELIVERIES[0];p.economy.inventory.coconut=3;p.economy.inventory.juice=1;
 assert.equal(applyCommand(p,{type:'claim-delivery',id:d.id}),p);assert.equal(p.economy.inventory.coconut,3);p.economy.inventory.juice=2;
 const coins=p.economy.coins;p=applyCommand(p,{type:'claim-delivery',id:d.id});assert.equal(p.economy.inventory.coconut,0);assert.equal(p.economy.inventory.juice,0);assert.equal(p.economy.coins,coins+d.reward);assert.deepEqual(p.story.deliveries,[d.id]);assert.equal(applyCommand(p,{type:'claim-delivery',id:d.id}),p);assert.deepEqual(normalize(p),p);
});
test('all story chapters and deliveries can be claimed when world requirements are met',()=>{
 let p=resortHotel();p.economy.served=129;p.economy.resort.staff=['cook','vendor'];p.economy.hotel.stays=8;p.economy.hotel.rooms.push({id:3,state:'clean',until:0,item:null},{id:4,state:'clean',until:0,item:null});
 for(const q of QUESTS){const next=applyCommand(p,{type:'claim-quest',id:q.id});assert.notEqual(next,p,q.id);p=next;}
 for(const d of DELIVERIES){for(const [k,n] of Object.entries(d.needs))p.economy.inventory[k]=n;const next=applyCommand(p,{type:'claim-delivery',id:d.id});assert.notEqual(next,p,d.id);p=next;}
 assert.equal(currentQuest(p),null);assert.equal(p.story.deliveries.length,5);assert.equal(p.story.quests.length,9);assert.equal(p.economy.coins,QUESTS.reduce((a,q)=>a+q.reward,0)+DELIVERIES.reduce((a,d)=>a+d.reward,0));
});
