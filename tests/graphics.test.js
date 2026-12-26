import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectPoint,unprojectPoint,pointerMap,pickMap,stationMarker} from '../src/adventure/projection.js';
import {buildWorld,worldSignature} from '../src/adventure/world-art.js';
import {createRenderMode} from '../src/adventure/render-mode.js';
import {nodesFor,isLand} from '../src/core/economy.js';
import {freshProgress,applyCommand,normalize} from '../src/core/progress.js';

const areas=['bay','grove','lagoon','harbor'];
test('orthographic coordinates round-trip and all 27 station markers target their exact gameplay location',()=>{
 for(const area of areas)for(const n of nodesFor(area)){
  const s=projectPoint(n),p=unprojectPoint(s);
  assert.ok(Math.abs(p.x-n.x)<1e-8&&Math.abs(p.y-n.y)<1e-8);
  assert.ok(s.x>0&&s.x<800&&s.y>0&&s.y<530);
  assert.deepEqual(pickMap(stationMarker(n),nodesFor(area)),{x:n.x,y:n.y});
  assert.ok(isLand(p.x,p.y));
 }
 const m=pointerMap({clientX:205,clientY:152.5},{left:5,top:20,width:400,height:265});
 assert.deepEqual(m,{x:400,y:265});
});
test('all four worlds contain deterministic finite models; only visual changes rebuild them',()=>{
 const p=freshProgress(),shapes=new Set(['box','disc','sphere','roof','leaf','trunk','frond','rock']);
 for(const area of areas){
  const a=[],b=[];buildWorld(area,p,s=>a.push(s));buildWorld(area,p,s=>b.push(s));assert.deepEqual(a,b);assert.ok(a.length>140);
  for(const s of a){assert.ok(shapes.has(s.shape));for(const k of ['x','y','z','sx','sy','sz','rx','ry','rz'])assert.ok(Number.isFinite(s[k]),k);assert.ok(s.sx>0&&s.sy>0&&s.sz>0);}
 }
 const before=worldSignature('bay',p);p.economy.coins=12;p.economy.resort.clock=13;assert.equal(worldSignature('bay',p),before);
 p.renovations.beach=1;assert.notEqual(worldSignature('bay',p),before);
});
test('graphics mode persists without changing motion setting or economy',()=>{
 const a=freshProgress(),b=applyCommand(a,{type:'settings',reducedMotion:true}),c=applyCommand(b,{type:'settings',graphics:'2d'});
 assert.equal(c.settings.reducedMotion,true);assert.equal(c.settings.graphics,'2d');assert.deepEqual(c.economy,b.economy);assert.deepEqual(normalize(c),c);
 assert.equal(normalize({...c,settings:{graphics:'invalid'}}).settings.graphics,'3d');
});
function harness(){
 const classes=new Set(),status={},ctx=new Proxy({measureText:s=>({width:s.length*8}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}});
 const canvas={parentElement:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}},getContext:()=>ctx,getBoundingClientRect:()=>({width:800,height:530,left:0,top:0})};
 return {classes,canvas,status};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('3D switches only after first successful frame and context loss falls back to 2D',async()=>{
 const h=harness();let disposed=0,lost,draws=0;
 const scene=createRenderMode(h.canvas,h.status,{loadThree:async()=>({}),create3D:(_t,_c,_h,onLost)=>{lost=onLost;return {draw(){draws++;return true},point(){return {x:23,y:45}},dispose(){disposed++;}}}});
 scene.open('3d');await settle();assert.ok(!h.classes.has('spatial'));
 scene.draw(freshProgress(),{x:390,y:370},null,null,0,0,'bay');assert.equal(draws,1);assert.ok(h.classes.has('spatial'));assert.deepEqual(scene.point({},'bay'),{x:23,y:45});
 lost();assert.equal(disposed,1);assert.ok(!h.classes.has('spatial'));assert.match(h.status.textContent,/nedostupné/);
 scene.close();assert.equal(disposed,1);
});
test('closing or switching mode during an asynchronous 3D load cannot attach a stale renderer',async()=>{
 const h=harness();let resolve,created=0;
 const scene=createRenderMode(h.canvas,h.status,{loadThree:()=>new Promise(r=>resolve=r),create3D:()=>{created++;return {dispose(){}}}});
 scene.open('3d');scene.setMode('2d');resolve({});await settle();assert.equal(created,0);
 scene.setMode('3d');scene.close();resolve({});await settle();assert.equal(created,0);assert.ok(!h.classes.has('spatial'));
});
test('network failure leaves 2D fallback active and supports manual retry',async()=>{
 const h=harness();let count=0;
 const scene=createRenderMode(h.canvas,h.status,{loadThree:async()=>{if(++count===1)throw Error('offline');return {};},create3D:()=>({draw:()=>true,dispose(){}})});
 scene.open('3d');await settle();assert.match(h.status.textContent,/nedostupné/);scene.setMode('2d');scene.setMode('3d');await settle();assert.equal(count,2);scene.draw();assert.ok(h.classes.has('spatial'));scene.close();
});
