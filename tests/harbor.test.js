import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,applyCommand,normalize,harborAccess,LocalRepository} from '../src/core/progress.js';
import {PROJECTS} from '../src/core/projects.js';
import {HARBOR_NODES,capacity} from '../src/core/economy.js';
import {CARGO,FISH_TIME,SMOKE_TIME,VOYAGE_TIME,nextCargo,cargoSummary} from '../src/core/harbor.js';
const action=(p,nodeId,extra={})=>{const n=HARBOR_NODES.find(n=>n.id===nodeId);return applyCommand(p,{type:'economy-action',nodeId,area:'harbor',position:{x:n.x,y:n.y},now:10000,...extra});};
const tick=(p,n)=>{for(let i=0;i<n;i++)p=applyCommand(p,{type:'resort-tick'});return p;};
function readyHotel(){
 let p=freshProgress();p.economy.served=129;p.economy.coins=600;p.economy.inventory.wood=40;p.economy.upgrade=2;
 for(const project of PROJECTS){if(project.area==='grove'&&!p.economy.grove)p=applyCommand(p,{type:'unlock-grove'});p=applyCommand(p,{type:'renovate',id:project.id,choice:0});}
 return applyCommand(p,{type:'unlock-hotel'});
}
function open(){const p=readyHotel();p.economy.hotel.stays=3;return applyCommand(p,{type:'unlock-harbor'});}
test('harbor is gated by hotel stays, coins and wood and unlock charges once',()=>{
 let p=readyHotel();assert.equal(harborAccess(p).ok,false);assert.equal(applyCommand(p,{type:'unlock-harbor'}),p);assert.equal(action(p,'harbor-fish'),p);
 p.economy.hotel.stays=3;p.economy.coins=119;assert.equal(harborAccess(p).ok,false);p.economy.coins=120;p.economy.inventory.wood=7;assert.equal(harborAccess(p).ok,false);p.economy.inventory.wood=8;
 p=applyCommand(p,{type:'unlock-harbor'});assert.equal(p.economy.coins,0);assert.equal(p.economy.inventory.wood,0);assert.equal(p.economy.harbor.boats.length,1);assert.equal(applyCommand(p,{type:'unlock-harbor'}),p);assert.deepEqual(normalize(p),p);
 assert.equal(action(p,'harbor-fish',{area:'bay'}),p);assert.equal(action(p,'harbor-fish',{position:{x:400,y:400}}),p);
});
test('fishing and smoking require active time, ingredients and free inventory space',()=>{
 let p=open();p=action(p,'harbor-fish');assert.equal(p.economy.inventory.fish,0);assert.equal(action(p,'harbor-fish'),p);p=tick(p,FISH_TIME);
 p.economy.inventory.fish=capacity(p.economy)-2;assert.equal(action(p,'harbor-fish'),p);p.economy.inventory.fish=0;p=action(p,'harbor-fish');assert.equal(p.economy.inventory.fish,3);
 p.economy.inventory.wood=0;assert.equal(action(p,'harbor-smoke'),p);p.economy.inventory.wood=1;p=action(p,'harbor-smoke');assert.equal(p.economy.inventory.fish,1);assert.equal(p.economy.inventory.wood,0);assert.equal(action(p,'harbor-smoke'),p);
 p=tick(p,SMOKE_TIME);p.economy.inventory.smokedFish=capacity(p.economy)-1;assert.equal(action(p,'harbor-smoke'),p);p.economy.inventory.smokedFish=0;p=action(p,'harbor-smoke');assert.equal(p.economy.inventory.smokedFish,2);assert.equal(action(p,'harbor-smoke'),p);
});
test('cargo loading is atomic; payment is earned after voyage and cannot be collected twice',()=>{
 let p=open();p.economy.inventory.smokedFish=2;p.economy.inventory.juice=1;assert.equal(action(p,'harbor-cargo'),p);
 p.economy.inventory.juice=2;const coins=p.economy.coins;p=action(p,'harbor-cargo');assert.equal(p.economy.inventory.smokedFish,0);assert.equal(p.economy.inventory.juice,0);assert.equal(p.economy.coins,coins);assert.equal(cargoSummary(p.economy).sailing,1);assert.equal(action(p,'harbor-cargo'),p);
 p=tick(p,VOYAGE_TIME-1);assert.equal(action(p,'harbor-cargo'),p);p=tick(p,1);p=action(p,'harbor-cargo');assert.equal(p.economy.coins,coins+CARGO[0].coins);assert.equal(p.economy.harbor.fulfilled,1);assert.equal(action(p,'harbor-cargo'),p);assert.equal(nextCargo(p.economy).id,CARGO[1].id);
});
test('four rotating orders unlock second boat and two independent voyages persist across save',()=>{
 let p=open();assert.equal(action(p,'harbor-upgrade'),p);
 for(const order of CARGO){assert.equal(nextCargo(p.economy).id,order.id);for(const [k,n] of Object.entries(order.needs))p.economy.inventory[k]=n;p=action(p,'harbor-cargo');p=tick(p,VOYAGE_TIME);p=action(p,'harbor-cargo');}
 assert.equal(p.economy.harbor.fulfilled,4);p.economy.inventory.wood=12;const coins=p.economy.coins;p=action(p,'harbor-upgrade');assert.equal(p.economy.coins,coins-180);assert.equal(p.economy.inventory.wood,0);assert.equal(p.economy.harbor.boats.length,2);
 for(const order of CARGO.slice(0,2)){for(const [k,n] of Object.entries(order.needs))p.economy.inventory[k]=n;p=action(p,'harbor-cargo');}
 assert.equal(cargoSummary(p.economy).sailing,2);const m=new Map(),repo=new LocalRepository({getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)});assert.ok(repo.save(p));assert.deepEqual(repo.load().progress,p);
 p=tick(repo.load().progress,VOYAGE_TIME);const before=p.economy.coins;p=action(p,'harbor-cargo');p=action(p,'harbor-cargo');assert.equal(p.economy.harbor.fulfilled,6);assert.equal(p.economy.coins,before+CARGO[0].coins+CARGO[1].coins);assert.equal(cargoSummary(p.economy).free,2);assert.deepEqual(normalize(p),p);
});
test('old saves acquire empty port state without losing prior progression',()=>{
 const old=readyHotel();delete old.economy.harbor;delete old.economy.inventory.fish;delete old.economy.inventory.smokedFish;
 const p=normalize(old);assert.equal(p.economy.harbor.open,false);assert.equal(p.economy.inventory.fish,0);assert.deepEqual(p.renovations,old.renovations);assert.equal(p.economy.coins,old.economy.coins);
});
