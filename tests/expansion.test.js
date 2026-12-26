import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PROJECTS} from '../src/core/projects.js';
import {freshProgress,applyCommand,normalize,balance,groveAccess} from '../src/core/progress.js';
import {GROVE_NODES,economyAction,economyTick,freshEconomy,isLand,nearby,COOLDOWN} from '../src/core/economy.js';
const cmd=(id,now=10000)=>{const n=GROVE_NODES.find(n=>n.id===id);return {type:'economy-action',nodeId:id,area:'grove',position:{x:n.x,y:n.y},now}};
function dock(p){for(const x of PROJECTS.slice(0,3))p=applyCommand(p,{type:'renovate',id:x.id,choice:0});return p}
test('grove requires restored dock and a valid unlock path; currency is charged once',()=>{
 let p=freshProgress();assert.equal(applyCommand(p,{type:'unlock-grove'}),p);p.economy.served=15;p.economy.coins=40;p.economy.inventory.wood=6;
 p=dock(p);assert.ok(groveAccess(p).ok);p=applyCommand(p,{type:'unlock-grove'});assert.equal(p.economy.grove,true);assert.equal(p.economy.coins,0);assert.equal(p.economy.inventory.wood,0);assert.equal(applyCommand(p,{type:'unlock-grove'}),p);assert.deepEqual(normalize(p),p);
});
test('grove stations are individually reachable and actions are gated by area',()=>{
 let e=freshEconomy();assert.equal(economyAction(e,cmd('grove-mango')),null);
 e.grove=true;for(const n of GROVE_NODES){assert.ok(isLand(n.x,n.y));assert.equal(nearby(n,'grove').id,n.id);}
 assert.equal(economyAction(e,{...cmd('grove-mango'),area:'bay'}),null);
 e=economyAction(e,cmd('grove-mango'));assert.equal(e.inventory.mango,1);assert.equal(economyAction(e,cmd('grove-mango')),null);
 e=economyAction(e,cmd('grove-coconut'));e=economyAction(e,cmd('salad-kitchen'));
 assert.equal(e.inventory.salad,1);assert.equal(e.inventory.mango,0);assert.equal(e.inventory.coconut,0);assert.equal(economyAction(e,cmd('salad-kitchen')),null);
 e=economyAction(e,cmd('grove-mango',10000+COOLDOWN));e=economyAction(e,cmd('grove-lime'));e=economyAction(e,cmd('smoothie-kitchen'));
 assert.equal(e.inventory.smoothie,1);e.resort.queue=[{id:1,item:'smoothie',arrived:0,ready:0}];const sold=economyAction(e,{nodeId:'market',position:{x:520,y:390},now:20000});assert.equal(sold.inventory.smoothie,0);assert.equal(sold.coins,15);
});
test('mango planting grows and advanced orders spawn only with expansion',()=>{
 let e=freshEconomy();e.grove=true;e.inventory.mango=1;e.coins=2;e=economyAction(e,cmd('farm-mango'));assert.equal(e.inventory.mango,0);
 for(let i=0;i<22;i++)e=economyTick(e);e=economyAction(e,cmd('farm-mango'));assert.equal(e.inventory.mango,4);
 e.resort.queue=[];e.resort.serial=5;e.resort.nextGuest=e.resort.clock;e=economyTick(e);assert.equal(e.resort.queue[0].item,'salad');
});
