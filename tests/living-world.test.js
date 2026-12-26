import {test} from 'node:test';
import assert from 'node:assert/strict';
import {actorsForArea,actionFor,actionAnimation,samplePose,ACTOR_LIMIT,route} from '../src/adventure/actors.js';
import {cameraView,projectPoint,unprojectPoint,stationMarker,pickMap} from '../src/adventure/projection.js';
import {nodesFor} from '../src/core/economy.js';
import {freshProgress,applyCommand,normalize} from '../src/core/progress.js';
import {buildWorld,worldSignature} from '../src/adventure/world-art.js';

test('actor routes are continuous, bounded and do not mutate saved resort state',()=>{
 const p=freshProgress(),r=p.economy.resort;r.clock=10;r.queue=[{id:7,item:'juice',arrived:9,ready:13}];r.departures=[{id:3,at:9}];r.staff=['cook','vendor'];
 const snapshot=JSON.stringify(p),a=actorsForArea(p,'bay',.1),b=actorsForArea(p,'bay',.8);
 assert.equal(a.length,4);assert.equal(a[0].id,'guest-7');assert.equal(a[0].mode,'walk');assert.equal(a[0].order,null);assert.notEqual(a[0].x,b[0].x);assert.equal(a[1].id,'guest-3');
 r.clock=13;const c=actorsForArea(p,'bay');assert.equal(c[0].mode,'idle');assert.equal(c[0].order,'juice');r.clock=10;assert.equal(JSON.stringify(p),snapshot);
 assert.deepEqual(route([[0,0],[10,0],[10,20]],1),{x:10,y:20,heading:0});
 assert.deepEqual(route([[0,0],[10,0],[10,20]],0),{x:0,y:0,heading:Math.PI/2});
 assert.ok(a.length<ACTOR_LIMIT);
});
test('lagoon guests and cleaning activity mirror state and harbor activity mirrors fishing timer',()=>{
 const p=freshProgress();p.economy.resort.clock=100;
 p.economy.hotel.rooms=[{id:1,state:'occupied',until:128,item:'juice'},{id:2,state:'cleaning',until:104,item:null},{id:3,state:'clean',until:0,item:null}];
 p.economy.hotel.queue=[{id:7,item:'salad',arrived:90}];
 const a=actorsForArea(p,'lagoon');assert.ok(a.some(x=>x.id==='booking-7'&&x.order==='salad'));assert.ok(a.some(x=>x.id==='room-1'));assert.ok(a.some(x=>x.id==='clean-2'&&x.mode==='sweep'));assert.ok(!a.some(x=>x.id==='room-3'));
 assert.equal(actorsForArea(p,'harbor').find(x=>x.id==='fisher').mode,'idle');p.economy.harbor.fishUntil=111;assert.equal(actorsForArea(p,'harbor').find(x=>x.id==='fisher').mode,'cast');
});
test('confirmed actions have finite end, distinct poses, and respect reduced motion or area transition',()=>{
 const a=actionFor('harvest','bay',1000),v=actionAnimation(a,'bay',1450);
 assert.equal(v.kind,'reach');assert.ok(v.t>0&&v.t<1);assert.equal(actionAnimation(a,'grove',1450),null);assert.equal(actionAnimation(a,'bay',3000),null);assert.equal(actionAnimation(a,'bay',1450,true),null);
 assert.notEqual(samplePose('idle',1,false,v).rightArm,0);assert.notEqual(samplePose('walk',1).leftLeg,0);
 assert.deepEqual(samplePose('walk',1,true),samplePose('idle',1,true,v));assert.equal(samplePose('sweep',1).tool,true);
});
test('close camera transforms every visible marker back to exactly the same world location',()=>{
 for(const area of ['bay','grove','lagoon','harbor'])for(const center of [{x:390,y:370},{x:200,y:185},{x:620,y:310}]){
  const view=cameraView(center,true);assert.ok(view.zoom>1);
  for(const n of nodesFor(area)){
   const v=projectPoint(n,0,view),p=unprojectPoint(v,view);assert.ok(Math.abs(n.x-p.x)<1e-8&&Math.abs(n.y-p.y)<1e-8);
   assert.deepEqual(pickMap(stationMarker(n,view),nodesFor(area),view),{x:n.x,y:n.y});
  }
 }
 const p=applyCommand(freshProgress(),{type:'settings',camera:'close'});assert.equal(normalize(p).settings.camera,'close');assert.equal(normalize({...p,settings:{camera:'bad'}}).settings.camera,'third');
});
test('farm appearance updates only at real planting and maturity transitions',()=>{
 const p=freshProgress(),collect=()=>{const v=[];buildWorld('bay',p,s=>v.push(s));return v;};const empty=collect(),before=worldSignature('bay',p);
 p.economy.resort.plots['farm-coconut']=22;const growing=collect();assert.notEqual(worldSignature('bay',p),before);assert.ok(growing.length>empty.length);
 const s=worldSignature('bay',p);p.economy.resort.clock=12;assert.equal(worldSignature('bay',p),s);p.economy.resort.clock=22;assert.notEqual(worldSignature('bay',p),s);assert.ok(collect().length>growing.length);
 delete p.economy.resort.plots['farm-coconut'];assert.equal(worldSignature('bay',p),before);assert.deepEqual(collect(),empty);
});
