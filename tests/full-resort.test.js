import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,applyCommand,normalize,groveAccess,hotelAccess,balance} from '../src/core/progress.js';
import {PROJECTS} from '../src/core/projects.js';
import {NODES,GROVE_NODES} from '../src/core/economy.js';
import {currentQuest,questInfo,DELIVERIES,deliveryInfo} from '../src/core/story.js';
import {readFileSync,existsSync} from 'node:fs';

test('new player can unlock the grove and hotel through actual resource transactions alone',()=>{
 let p=freshProgress(),now=10000;
 const run=command=>{const next=applyCommand(p,command);assert.notEqual(next,p,JSON.stringify(command));p=next;};
 function station(id,area='bay'){const n=(area==='grove'?GROVE_NODES:NODES).find(x=>x.id===id);now+=4000;run({type:'economy-action',nodeId:id,area,position:{x:n.x,y:n.y},now});}
 function ensure(item,count=1){
  const inv=()=>p.economy.inventory[item];
  while(inv()<count){
   if(item==='wood')station('wood-east');
   else if(item==='coconut')station('palm-west');
   else if(item==='lime')station('lime-north');
   else if(item==='mango')station('grove-mango','grove');
   else if(item==='juice'){ensure('coconut');ensure('lime');station('workshop');}
   else if(item==='salad'){ensure('mango');ensure('coconut');station('salad-kitchen','grove');}
   else if(item==='smoothie'){ensure('mango');ensure('lime');station('smoothie-kitchen','grove');}
   else throw Error(item);
  }
 }
 function advanceDevelopment(){
  for(let tries=0;tries<20;tries++){
   let changed=false;
   const q=currentQuest(p);if(questInfo(p,q)){run({type:'claim-quest',id:q.id});changed=true;}
   const next=PROJECTS[Object.keys(p.renovations).length];if(next&&balance(p)>=next.cost&&(next.area!=='grove'||p.economy.grove)){run({type:'renovate',id:next.id,choice:0});changed=true;}
   if(!p.economy.grove&&groveAccess(p).ok){run({type:'unlock-grove'});changed=true;}
   for(const d of DELIVERIES.slice(0,3)){
    if(!d.check(p)||p.story.deliveries.includes(d.id))continue;
    for(const [item,count] of Object.entries(d.needs))ensure(item,count);
    if(deliveryInfo(p,d)){run({type:'claim-delivery',id:d.id});changed=true;}
   }
   if(!p.economy.hotel.open&&hotelAccess(p).ok){run({type:'unlock-hotel'});changed=true;}
   if(!changed)break;
  }
 }
 ensure('wood',16);
 for(let i=0;i<129&&!p.economy.hotel.open;i++){
  while(!p.economy.resort.queue.length||p.economy.resort.queue[0].ready>p.economy.resort.clock)run({type:'resort-tick'});
  ensure(p.economy.resort.queue[0].item);station('market');advanceDevelopment();
 }
 assert.ok(p.economy.hotel.open);assert.ok(p.economy.grove);assert.equal(p.legacyStars,0);assert.equal(Object.keys(p.renovations).length,8);assert.ok(p.economy.served<70);assert.deepEqual(normalize(p),p);
 console.log('Hotel unlocked after',p.economy.served,'market guests with story/delivery bonuses.');
});
test('retired game mode is absent from live HTML, source entry, service worker, and file tree',()=>{
 const root=new URL('../',import.meta.url);
 for(const file of ['index.html','src/main.js','sw.js'])assert.doesNotMatch(readFileSync(new URL(file,root),'utf8'),/match.?3|puzzle|continue-btn|levels-btn|level-grid/i);
 assert.ok(!existsSync(new URL('src/core/match3.js',root)));
 assert.ok(!existsSync(new URL('src/core/levels.js',root)));
});
