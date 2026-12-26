import {test} from 'node:test';
import assert from 'node:assert/strict';
import {terrainData,shoreFactor,renderSize,qualityProfile,AREA_STYLE} from '../src/adventure/environment.js';
import {freshProgress,applyCommand,normalize} from '../src/core/progress.js';
import {buildWorld} from '../src/adventure/world-art.js';
test('coastal geometry is deterministic, finite, has flat playable land and irregular underwater shore',()=>{
 for(const area of Object.keys(AREA_STYLE)){
  const a=terrainData(area),b=terrainData(area);assert.deepEqual(a,b);assert.equal(a.positions.length,a.colors.length);assert.equal(a.positions.length/3,a.uvs.length/2);
  assert.ok(a.positions.every(Number.isFinite)&&a.colors.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert.ok(a.indices.every(i=>i>=0&&i<a.positions.length/3));
  for(let i=0;i<a.positions.length;i+=3){const [x,y,z]=a.positions.slice(i,i+3);if(Math.hypot(x/8.625,z/5.625)<=1)assert.equal(y,0);}
  assert.ok(a.positions.some((v,i)=>i%3===1&&v<-.3));assert.notEqual(shoreFactor(0,AREA_STYLE[area].seed),shoreFactor(.5,AREA_STYLE[area].seed));
 }
 assert.notDeepEqual(terrainData('bay',0).colors,terrainData('bay',1).colors);
});
test('graphics presets cap pixel counts, preserve quality and never modify gameplay',()=>{
 const p=freshProgress(),q=applyCommand(p,{type:'settings',quality:'high'});
 assert.equal(q.settings.quality,'high');assert.deepEqual(q.economy,p.economy);assert.deepEqual(normalize(q),q);
 assert.equal(normalize({...q,settings:{quality:'bad'}}).settings.quality,'balanced');
 assert.equal(qualityProfile('eco').shadow,0);assert.ok(qualityProfile('high').shadow>qualityProfile('balanced').shadow);
 for(const key of ['eco','balanced','high']){const size=renderSize(430,932,3,key);assert.ok(size.width*size.height<=qualityProfile(key).pixels);assert.ok(Math.abs(size.width/size.height-430/932)<.003);}
 const a=renderSize(430,932,3,'eco'),b=renderSize(430,932,3,'high');assert.ok(a.width<b.width);
});
test('each area includes feathered palms and varied rocks without duplicating main terrain discs',()=>{
 const p=freshProgress();for(const area of Object.keys(AREA_STYLE)){const a=[];buildWorld(area,p,s=>a.push(s));assert.ok(a.some(s=>s.shape==='frond'));assert.ok(a.some(s=>s.shape==='rock'));assert.ok(!a.some(s=>s.shape==='box'&&s.sx>60));}
});
