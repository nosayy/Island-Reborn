import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NODES,START,REACH,COOLDOWN,CONTRACT_GOALS,stepPosition,isLand,nearby,freshEconomy,economyAction,actionInfo,contractStars,normalizeEconomy,capacity} from '../src/core/economy.js';
import {freshProgress,applyCommand,balance,normalize,LocalRepository,ProgressService} from '../src/core/progress.js';
const cmd=(id,now=10000,position)=>{const n=NODES.find(n=>n.id===id);return {type:'economy-action',nodeId:id,position:position||{x:n.x,y:n.y},now}};
test('all stations are reachable on land and movement is bounded',()=>{
 for(const n of NODES){assert.ok(isLand(n.x,n.y));assert.equal(nearby(n).id,n.id);let p={...START};for(let i=0;i<100;i++)p=stepPosition(p,n,10);assert.ok(Math.hypot(n.x-p.x,n.y-p.y)<REACH);}
 assert.equal(isLand(0,0),false);const edge={x:744,y:266};assert.deepEqual(stepPosition(edge,{x:900,y:266},100),edge);
 assert.deepEqual(stepPosition(START,{x:NaN,y:0},10),START);
});
test('harvest validates range, data, cooldown, and capacity',()=>{
 let e=freshEconomy();assert.equal(economyAction(e,cmd('palm-west',10000,START)),null);assert.equal(economyAction(e,cmd('palm-west',NaN)),null);
 const first=economyAction(e,cmd('palm-west'));assert.equal(first.inventory.coconut,1);assert.equal(e.inventory.coconut,0);
 assert.equal(economyAction(first,cmd('palm-west',10000+COOLDOWN-1)),null);
 e=economyAction(first,cmd('palm-west',10000+COOLDOWN));assert.equal(e.inventory.coconut,2);
 e.inventory.coconut=capacity(e);assert.equal(economyAction(e,cmd('palm-east')),null);
});
test('complete gathering, crafting and selling cycle awards a durable star',()=>{
 let p=freshProgress();
 assert.equal(applyCommand(p,cmd('market')),p);assert.equal(applyCommand(p,cmd('workshop')),p);
 for(const id of ['palm-west','lime-north','workshop','market'])p=applyCommand(p,cmd(id));
 assert.equal(p.economy.coins,8);assert.equal(p.economy.served,1);assert.equal(p.economy.inventory.juice,0);assert.equal(balance(p),1);
 const after=applyCommand(p,cmd('market'));assert.equal(after,p);
 p=applyCommand(p,{type:'renovate',id:'beach',choice:1});assert.equal(balance(p),0);assert.equal(p.renovations.beach,1);
 assert.deepEqual(normalize(p),p);
});
test('upgrades consume resources atomically and respect max level',()=>{
 let e=freshEconomy();assert.equal(economyAction(e,cmd('upgrade')),null);
 e.coins=100;e.inventory.wood=12;
 e=economyAction(e,cmd('upgrade'));assert.equal(e.upgrade,1);assert.equal(e.coins,76);assert.equal(e.inventory.wood,8);
 e=economyAction(e,cmd('upgrade'));assert.equal(e.upgrade,2);assert.equal(e.coins,16);assert.equal(e.inventory.wood,0);assert.equal(capacity(e),40);
 assert.equal(economyAction(e,cmd('upgrade')),null);
 e=economyAction(e,cmd('palm-west'));assert.equal(e.inventory.coconut,2);
});
test('all 18 alternative stars are attainable without match-three',()=>{
 let p=freshProgress(),time=10000;
 for(let i=0;i<CONTRACT_GOALS.at(-1);i++){
  while(!p.economy.resort.queue.length||p.economy.resort.queue[0].ready>p.economy.resort.clock)p=applyCommand(p,{type:'resort-tick'});
  const item=p.economy.resort.queue[0].item;
  for(const id of item==='juice'?['palm-west','lime-north','workshop','market']:item==='lime'?['lime-north','market']:['palm-west','market']){const next=applyCommand(p,cmd(id,time));assert.notEqual(next,p);p=next;}time+=COOLDOWN;
 }
 assert.equal(contractStars(p.economy),CONTRACT_GOALS.length);assert.equal(balance(p),18);assert.ok(p.economy.coins>=312);
});
test('migration keeps old puzzle and renovation state; corrupted economy values are capped',()=>{
 const old={schema:1,revision:2,completed:[1],renovations:{beach:0},settings:{reducedMotion:true}};
 const p=normalize(old);assert.equal(p.renovations.beach,0);assert.deepEqual(p.economy,freshEconomy());assert.equal(balance(p),0);
 const e=normalizeEconomy({coins:-1,served:2.5,upgrade:20,inventory:{wood:999,lime:-5,juice:'2'},harvested:{'palm-west':-1,unknown:1}});
 assert.equal(e.coins,0);assert.equal(e.served,0);assert.equal(e.upgrade,2);assert.equal(e.inventory.wood,40);assert.equal(e.inventory.lime,0);assert.deepEqual(e.harvested,{});
});
test('economy progress survives storage reload and shared star budget',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 const service=new ProgressService(new LocalRepository(storage));
 for(const id of ['palm-west','lime-north','workshop','market'])assert.ok(service.dispatch(cmd(id)));
 service.dispatch({type:'renovate',id:'beach',choice:0});service.dispatch({type:'claim-quest',id:'arrival'});service.dispatch({type:'claim-quest',id:'first-customer'});
 assert.equal(balance(service.state),2);assert.deepEqual(new ProgressService(new LocalRepository(storage)).state,service.state);
});
