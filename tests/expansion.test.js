import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,PROJECTS} from '../src/core/levels.js';
import {MatchGame,adjacent,matches} from '../src/core/match3.js';
import {freshProgress,applyCommand,normalize,balance,groveAccess} from '../src/core/progress.js';
import {GROVE_NODES,economyAction,economyTick,freshEconomy,isLand,nearby,COOLDOWN} from '../src/core/economy.js';
const cmd=(id,now=10000)=>{const n=GROVE_NODES.find(n=>n.id===id);return {type:'economy-action',nodeId:id,area:'grove',position:{x:n.x,y:n.y},now}};
function dock(p){for(const x of PROJECTS.slice(0,3))p=applyCommand(p,{type:'renovate',id:x.id,choice:0});return p}
test('grove requires restored dock and a valid unlock path; currency is charged once',()=>{
 let p=freshProgress();assert.equal(applyCommand(p,{type:'unlock-grove'}),p);p.economy.served=15;p.economy.coins=40;p.economy.inventory.wood=6;
 p=dock(p);assert.ok(groveAccess(p).ok);p=applyCommand(p,{type:'unlock-grove'});assert.equal(p.economy.grove,true);assert.equal(p.economy.coins,0);assert.equal(p.economy.inventory.wood,0);assert.equal(applyCommand(p,{type:'unlock-grove'}),p);assert.deepEqual(normalize(p),p);
});
test('puzzle unlock is free and old chapter remains intact',()=>{
 let p=freshProgress();for(const l of LEVELS.slice(0,12))p=applyCommand(p,{type:'complete-level',id:l.id});p=dock(p);
 const before=balance(p);p=applyCommand(p,{type:'unlock-grove'});assert.equal(p.economy.grove,true);assert.equal(balance(p),before);assert.equal(p.completed.length,12);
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
test('wave clears an entire 3x3 area and sand loses a single layer per clearing frame',()=>{
 const level={id:99,size:6,types:4,moves:5,goals:{0:99},seed:123,reef:{sand:[14],waves:[14],double:true}};
 const g=new MatchGame(level);const [a,b]=g.hint();const board=g.board.slice();[board[a],board[b]]=[board[b],board[a]];const trigger=matches(board,6)[0];
 g.waves.fill(false);g.waves[trigger]=true;g.sand.fill(0);g.sand[trigger]=2;g.remaining.sand=2;
 const result=g.swap(a,b);assert.ok(result.accepted);assert.equal(result.bursts,1);assert.equal(g.waves[trigger],false);
 const firstClear=result.frames.find(f=>f.cleared.length);const r=Math.floor(trigger/6),c=trigger%6;for(let y=Math.max(0,r-1);y<=Math.min(5,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(5,c+1);x++)assert.ok(firstClear.cleared.includes(y*6+x));
 assert.equal(g.remaining.sand,g.sand.reduce((a,b)=>a+b,0));assert.equal(firstClear.sand[trigger],2);
});
test('all six reef levels have a successful deterministic strategy within 20 seeds',()=>{
 for(const level of LEVELS.slice(12)){
  let won=false;
  for(let attempt=0;attempt<20&&!won;attempt++){
   const g=new MatchGame(level,attempt);
   while(g.status==='playing'){
    let best=null,score=-1;
    for(let a=0;a<g.board.length;a++)for(const b of [a+1,a+level.size]){
     if(!adjacent(a,b,level.size))continue;const c=g.board.slice();[c[a],c[b]]=[c[b],c[a]];
     const found=matches(c,level.size);if(!found.length)continue;
     const v=found.reduce((s,j)=>s+1+(g.remaining[c[j]]>0?5:0)+(g.sand[j]>0?28:0)+(g.waves[j]?30:0),0);
     if(v>score){best=[a,b];score=v;}
    }
    assert.ok(best);g.swap(...best);
   }
   won=g.status==='won';
  }
  assert.ok(won,'level '+level.id);
 }
});
