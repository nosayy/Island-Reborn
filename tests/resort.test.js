import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshEconomy,economyAction,economyTick,NODES,capacity,contractStars} from '../src/core/economy.js';
import {FARM_GROW,GUEST_INTERVAL,GUEST_WALK,GUEST_PATIENCE,QUEUE_LIMIT,STAFF,saleInfo} from '../src/core/resort.js';
import {normalize,freshProgress,applyCommand,balance,LocalRepository,ProgressService} from '../src/core/progress.js';
const action=(e,id,now=10000)=>{const n=NODES.find(n=>n.id===id);return economyAction(e,{nodeId:id,position:{x:n.x,y:n.y},now})};
const advance=(e,seconds)=>{for(let i=0;i<seconds;i++)e=economyTick(e);return e;};
test('guest queues are bounded, arrival delay is enforced, and patience expires',()=>{
 let e=freshEconomy();e.inventory.juice=5;e=action(e,'market');
 assert.equal(e.served,1);assert.equal(action(e,'market'),null);
 e=advance(e,GUEST_INTERVAL);assert.equal(e.resort.queue.length,1);assert.equal(saleInfo(e).ok,false);
 e=advance(e,GUEST_WALK);assert.equal(saleInfo(e).ok,true);e=action(e,'market');assert.equal(e.served,2);
 e=advance(e,GUEST_PATIENCE+GUEST_INTERVAL*8);assert.ok(e.resort.missed>0);assert.ok(e.resort.queue.length<=QUEUE_LIMIT);
 const ids=e.resort.queue.map(x=>x.id);assert.equal(new Set(ids).size,ids.length);
});
test('orders require the correct item; no duplicate sales',()=>{
 let e=freshEconomy();e.served=12;e.resort.queue=[{id:1,item:'lime',arrived:0,ready:0}];e.inventory.juice=5;
 assert.equal(action(e,'market'),null);e.inventory.lime=1;e=action(e,'market');
 assert.equal(e.inventory.juice,5);assert.equal(e.inventory.lime,0);assert.equal(e.coins,4);assert.equal(e.served,13);assert.equal(action(e,'market'),null);
});
test('farm requires seed and coins, grows only during active ticks, and harvests once',()=>{
 let e=freshEconomy();assert.equal(action(e,'farm-lime'),null);e.coins=4;e.inventory.lime=1;
 e=action(e,'farm-lime');assert.equal(e.coins,2);assert.equal(e.inventory.lime,0);assert.equal(action(e,'farm-lime'),null);
 const saved=normalize({...freshProgress(),economy:e});assert.equal(saved.economy.resort.plots['farm-lime'],FARM_GROW);
 e=advance(e,FARM_GROW-1);assert.equal(action(e,'farm-lime'),null);e=advance(e,1);assert.equal(e.resort.plots['farm-lime'],e.resort.clock);
 e=action(e,'farm-lime');assert.equal(e.inventory.lime,4);assert.equal(e.resort.plots['farm-lime'],undefined);
});
test('full inventory cannot silently waste a ready crop',()=>{
 let e=freshEconomy();e.coins=2;e.inventory.coconut=1;e=action(e,'farm-coconut');e=advance(e,FARM_GROW);e.inventory.coconut=capacity(e)-3;
 assert.equal(action(e,'farm-coconut'),null);assert.ok(e.resort.plots['farm-coconut']);
});
test('staff unlocks are gated and consume funds; cook never creates ingredients',()=>{
 let e=freshEconomy();e.coins=500;e.inventory.wood=20;
 assert.equal(action(e,'staff'),null);e.served=STAFF[0].served;e=action(e,'staff');assert.equal(e.coins,452);assert.deepEqual(e.resort.staff,['cook']);assert.equal(action(e,'staff'),null);
 e=advance(e,STAFF[0].interval);assert.equal(e.inventory.juice,0);
 e.inventory.coconut=1;e.inventory.lime=1;e=advance(e,STAFF[0].interval);assert.equal(e.inventory.juice,1);assert.equal(e.inventory.coconut,0);assert.equal(e.inventory.lime,0);
 e=advance(e,STAFF[0].interval*3);assert.equal(e.inventory.juice,1);
});
test('vendor serves eligible guest only once and credits contract automatically',()=>{
 let e=freshEconomy();e.coins=500;e.inventory.wood=20;e.served=20;e=action(e,'staff');e=action(e,'staff');
 assert.deepEqual(e.resort.staff,['cook','vendor']);assert.equal(action(e,'staff'),null);
 e.inventory.juice=1;const before=e.coins;e=advance(e,STAFF[1].interval);assert.equal(e.served,21);assert.equal(e.coins,before+8);assert.equal(e.inventory.juice,0);assert.equal(contractStars(e),6);
 e=advance(e,STAFF[1].interval);assert.equal(e.served,21);assert.equal(e.coins,before+8);
});
test('old saves keep inventory, currencies and stars; resort simulation survives reload',()=>{
 const old={...freshProgress(),economy:{inventory:{coconut:3,lime:2,wood:4,juice:1},coins:33,served:6,upgrade:1,harvested:{}}};
 const p=normalize(old);assert.equal(balance(p),3);assert.equal(p.economy.inventory.coconut,3);assert.equal(p.economy.coins,33);assert.equal(p.economy.resort.queue.length,1);
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const service=new ProgressService(new LocalRepository(storage));for(let i=0;i<15;i++)service.dispatch({type:'resort-tick'});
 const restored=new ProgressService(new LocalRepository(storage));assert.deepEqual(restored.state,service.state);assert.equal(restored.state.economy.resort.clock,15);
});
