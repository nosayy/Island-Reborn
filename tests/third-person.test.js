import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cameraPose,orbitBy,relativeDirection,joystickVector,INITIAL_YAW,INITIAL_PITCH} from '../src/adventure/third-person.js';
import {obstacles,walkable,walkStep,planPath,safeSpawn} from '../src/adventure/navigation.js';
import {freshProgress,applyCommand,normalize} from '../src/core/progress.js';
import {START,nodesFor,nearby,REACH} from '../src/core/economy.js';
import {surfaceFor} from '../src/adventure/surfaces.js';
const areas=['bay','grove','lagoon','harbor'];
test('perspective camera follows player with bounded orbit and camera-relative movement',()=>{
 const origin={yaw:INITIAL_YAW,pitch:INITIAL_PITCH},a=cameraPose(START,origin),b=cameraPose({x:START.x+40,y:START.y+40},origin);
 assert.ok(a.eye.y>a.look.y);assert.ok(a.eye.z>a.look.z);
 assert.ok(Math.abs(b.eye.x-a.eye.x-1)<1e-8&&Math.abs(b.eye.z-a.eye.z-1)<1e-8);
 const v=orbitBy(origin,10000,-9000);assert.ok(v.pitch>=.12&&v.pitch<=.87&&Math.abs(v.yaw)<=Math.PI);
 assert.deepEqual(relativeDirection(0,-1,0),{x:0,y:-1});
 const d=relativeDirection(0,-1,Math.PI/2);assert.ok(Math.abs(d.x+1)<1e-8&&Math.abs(d.y)<1e-8);
 const rect={left:0,top:0,width:100,height:100};assert.deepEqual(joystickVector({clientX:50,clientY:50},rect),{x:0,y:0});const j=joystickVector({clientX:100,clientY:100},rect);assert.ok(Math.abs(Math.hypot(j.x,j.y)-1)<1e-8);
});
test('all 27 stations have a collision-safe accessible approach from each area spawn',()=>{
 const p=freshProgress();p.economy.hotel.rooms=[{id:1,state:'clean'},{id:2,state:'clean'}];
 for(const area of areas){const blocks=obstacles(area,p),spawn=safeSpawn(START,blocks);assert.ok(walkable(spawn,blocks),area);
  for(const node of nodesFor(area)){let pos={...spawn};const path=planPath(pos,node,blocks,true);assert.ok(path.length,area+':'+node.id);
   for(const waypoint of path){for(let i=0;i<200&&Math.hypot(waypoint.x-pos.x,waypoint.y-pos.y)>2;i++){const next=walkStep(pos,waypoint,8,blocks);assert.notEqual(next,pos,node.id);assert.ok(walkable(next,blocks));pos=next;}}
   assert.ok(Math.hypot(pos.x-node.x,pos.y-node.y)<REACH,node.id);assert.equal(nearby(pos,area)?.id,node.id);
  }
 }
});
test('direct movement cannot tunnel through buildings or leave the island',()=>{
 const blocks=[{x:450,y:266,rx:25,ry:30}],start={x:390,y:266};
 assert.deepEqual(walkStep(start,{x:520,y:266},140,blocks),start);
 let p={x:390,y:266};for(let i=0;i<50;i++)p=walkStep(p,{x:800,y:266},8,blocks);
 assert.ok(p.x<=420);assert.ok(walkable(p,blocks));assert.ok(!walkable({x:799,y:266},blocks));
});
test('old saves migrate to third person while new camera preference persists',()=>{
 const old=freshProgress();old.settings={graphics:'3d',reducedMotion:true,camera:'wide'};
 const p=normalize(old);assert.equal(p.settings.camera,'third');assert.equal(p.settings.reducedMotion,true);
 const wide=applyCommand(p,{type:'settings',camera:'wide'});assert.equal(normalize(wide).settings.camera,'wide');assert.deepEqual(wide.economy,p.economy);
});
test('procedural materials distinguish terrain and buildings',()=>{
 assert.equal(surfaceFor({shape:'box',sx:80}),'water');
 assert.equal(surfaceFor({shape:'disc',sx:17,y:-.19}),'sand');
 assert.equal(surfaceFor({shape:'disc',sx:14.4,y:.001}),'grass');
 assert.equal(surfaceFor({shape:'trunk',sx:.1}),'wood');
 assert.equal(surfaceFor({shape:'roof',sx:1}),'roof');
});

test('fullscreen map uses consistent aspect ratio and reversible markers in portrait and landscape',async()=>{
 const {mapFrame,mapToScreen,screenToMap,stationMarker}=await import('../src/adventure/projection.js');
 for(const [w,h] of [[430,932],[932,430],[800,530]]){
  const frame=mapFrame(w,h);assert.ok(frame.width<=w&&frame.height<=h);assert.ok(Math.abs(frame.width/frame.height-800/530)<1e-8);
  const marker=stationMarker({x:200,y:185}),p=screenToMap(mapToScreen(marker,frame),frame);assert.ok(Math.hypot(p.x-marker.x,p.y-marker.y)<1e-8);
 }
});

test('tap approach remains closest to the selected station even when stopping within three map units',async()=>{
 const {freshProgress}=await import('../src/core/progress.js');
 const {obstacles,walkable,planPath,walkStep}=await import('../src/adventure/navigation.js');
 const {NODES,nearby}=await import('../src/core/economy.js');
 const b=obstacles('bay',freshProgress()),target=NODES[0];
 for(let x=290;x<400;x+=3)for(let y=350;y<470;y+=3){
  let p={x,y};if(!walkable(p,b)||nearby(p)?.id!=='upgrade')continue;
  const route=planPath(p,target,b,true);assert.ok(route.length);
  for(let i=0;i<1000&&route.length;i++){if(Math.hypot(p.x-route[0].x,p.y-route[0].y)<3)route.shift();else p=walkStep(p,route[0],8.5,b);}
  assert.equal(nearby(p)?.id,target.id,'wrong station from '+x+','+y);
 }
});
