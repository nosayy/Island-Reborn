import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,applyCommand,normalize,balance} from '../src/core/progress.js';
import {nextSite,atSite,RENOVATION_SITES} from '../src/core/renovation-sites.js';
import {START} from '../src/core/economy.js';
import {obstacles,planPath} from '../src/adventure/navigation.js';
import {PROJECTS} from '../src/core/projects.js';
import {cargoSlots,inventoryGain,pickupPosition,ITEM_ART} from '../src/adventure/work-effects.js';
import {samplePose} from '../src/adventure/actors.js';
import {buildWorld} from '../src/adventure/world-art.js';

test('site renovation validates area, distance, points, choice, order and persists without double spend',()=>{
 const p=freshProgress(),site=nextSite(p,'bay'),command={type:'renovate-site',id:site.id,area:'bay',position:site,choice:0};
 assert.equal(applyCommand(p,command),p);
 p.economy.served=3;
 for(const invalid of [{area:'grove'},{position:START},{position:{x:NaN,y:0}},{id:'hut'},{choice:5}])assert.equal(applyCommand(p,{...command,...invalid}),p);
 const done=applyCommand(p,command);assert.equal(done.renovations.beach,0);assert.equal(balance(done),balance(p)-1);
 assert.equal(applyCommand(done,command),done);assert.deepEqual(normalize(done),done);assert.equal(nextSite(done,'bay').id,'hut');
});
test('all eight work sites are navigable and use the same persistent renovation progression',()=>{
 let p=freshProgress();p.economy.served=129;p.economy.coins=1000;p.economy.inventory.wood=20;
 for(const project of PROJECTS){const area=project.area||'bay';if(area==='grove'&&!p.economy.grove)p=applyCommand(p,{type:'unlock-grove'});
  const site=nextSite(p,area),path=planPath(START,site,obstacles(area,p));assert.ok(path.length,project.id);assert.ok(atSite(site,path.at(-1)),project.id);
  const old=p;p=applyCommand(p,{type:'renovate-site',id:site.id,area,position:path.at(-1),choice:1});assert.notEqual(p,old);assert.equal(p.renovations[site.id],1);
 }
 assert.equal(nextSite(p,'bay'),null);assert.equal(nextSite(p,'grove'),null);assert.equal(Object.keys(RENOVATION_SITES).length,8);
});
test('resource pickups and backpack are derived from gains and inventory, including reduced quantities',()=>{
 const before={wood:1,coconut:3,lime:0},after={wood:3,coconut:2,lime:1};
 assert.deepEqual(inventoryGain(before,after),[{item:'lime',count:1},{item:'wood',count:2}]);
 assert.deepEqual(cargoSlots(after),['coconut','lime','wood','coconut']);assert.deepEqual(cargoSlots({wood:0}),[]);assert.ok(cargoSlots({wood:500}).length===4);
 assert.ok(Object.values(ITEM_ART).every(x=>x.color&&x.shape));assert.deepEqual(pickupPosition({x:0,z:0},{x:2,z:5,y:.82},0),{x:0,z:0,y:.42});
 const end=pickupPosition({x:0,z:0},{x:2,z:5,y:.82},1);assert.equal(end.x,2);assert.equal(end.z,5);assert.ok(Math.abs(end.y-.82)<1e-8);
 assert.ok(pickupPosition({x:0,z:0},{x:2,z:5,y:.82},.5).y>1);
 assert.ok(samplePose('walk',.5).leftKnee>0||samplePose('walk',.5).rightKnee>0);assert.equal(samplePose('idle',0,false,{kind:'build',t:.5}).toolKind,'hammer');
});
test('renovated shoreline and hut really change model geometry',()=>{
 let p=freshProgress();p.economy.served=129;const shapes=()=>{let a=[];buildWorld('bay',p,s=>a.push(s));return a;};
 const before=shapes();p=applyCommand(p,{type:'renovate',id:'beach',choice:0});assert.notDeepEqual(before,shapes());
 const ruin=shapes();p=applyCommand(p,{type:'renovate',id:'hut',choice:1});const repaired=shapes();assert.notDeepEqual(ruin,repaired);assert.ok(repaired.some(s=>s.shape==='roof'&&s.color==='#639aca'));assert.ok(!ruin.some(s=>s.shape==='roof'&&s.color==='#639aca'));
});
