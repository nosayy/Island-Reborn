import {actorsForArea,actionAnimation} from './actors.js';
import {createCharacterPool} from './character-rig.js';
import {nodesFor,COOLDOWN} from '../core/economy.js';
import {buildWorld,worldSignature} from './world-art.js';
import {worldPoint,projectPoint,stationMarker,pointerMap,pickMap,VIEW_WIDTH,ELEVATION,cameraView,WIDE_VIEW} from './projection.js';
const W=800,H=530;
function makeGeometry(T){
 const roof=new T.BufferGeometry();
 // Triangular gable along the Z axis; flat normals for solid timber roof.
 roof.setAttribute('position',new T.Float32BufferAttribute([
  -.5,-.5,.5,.5,-.5,.5,0,.5,.5,
  .5,-.5,-.5,-.5,-.5,-.5,0,.5,-.5,
  -.5,-.5,-.5,-.5,-.5,.5,0,.5,.5,-.5,-.5,-.5,0,.5,.5,0,.5,-.5,
  .5,-.5,.5,.5,-.5,-.5,0,.5,-.5,.5,-.5,.5,0,.5,-.5,0,.5,.5
 ],3));roof.computeVertexNormals();
 const leaf=new T.BufferGeometry(),v=[],idx=[];
 for(let i=0;i<=6;i++){const t=i/6,x=t-.5,y=Math.sin(t*Math.PI)*.52-.17*t,w=Math.sin(t*Math.PI)*.5;v.push(x,y,w,x,y+.07,0,x,y,-w);}
 for(let i=0;i<6;i++)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;idx.push(a,b,a+1,b,b+1,a+1);}
 leaf.setAttribute('position',new T.Float32BufferAttribute(v,3));leaf.setIndex(idx);leaf.computeVertexNormals();
 return {box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(.5,10,7),disc:new T.CylinderGeometry(.5,.5,1,48),trunk:new T.CylinderGeometry(.42,.5,1,9),roof,leaf};
}
const ICON={coconut:'🥥',lime:'🍋',mango:'🥭',wood:'🪵',craft:'🍹',sell:'🛍',upgrade:'🔧',farm:'🌱',staff:'👥',recipe:'🥤',reception:'🛎',housekeeping:'🧹','hotel-upgrade':'🏠',fish:'🐟',smoke:'♨',cargo:'📦','harbor-upgrade':'⚓'};
export function createScene3D(T,overlay,host,onLost){
 let renderer;
 try{
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene();scene.background=new T.Color('#198dad');
 const height=VIEW_WIDTH*H/W,camera=new T.OrthographicCamera(-VIEW_WIDTH/2,VIEW_WIDTH/2,height/2,-height/2,.1,100);
 camera.position.set(0,30*Math.sin(ELEVATION),30*Math.cos(ELEVATION));camera.lookAt(0,0,0);camera.updateMatrixWorld();
 scene.add(new T.HemisphereLight('#fff4d8','#348895',2.45));
 const sun=new T.DirectionalLight('#fff2cd',2.6);sun.position.set(-7,12,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:36});sun.shadow.normalBias=.035;scene.add(sun);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const geometry=makeGeometry(T),materials=new Map(),staticRoot=new T.Group(),moving=new T.Group();scene.add(staticRoot,moving);
 const material=(color,shape='')=>{const key=color+':'+shape;if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:.88,side:shape==='leaf'||shape==='roof'?T.DoubleSide:T.FrontSide}));return materials.get(key);};
 const dummy=new T.Object3D();
 function clearStatic(){for(const mesh of [...staticRoot.children]){staticRoot.remove(mesh);mesh.dispose();}}
 let signature='',lastWidth=0,lastHeight=0,disposed=false,drawn=false,lastPosition=null,lastArea='',lastTime=0,heading=0,view=WIDE_VIEW;
 function rebuild(area,p){
  clearStatic();const batches=new Map();
  buildWorld(area,p,s=>{const key=s.shape+':'+s.color;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(s);});
  for(const list of batches.values()){
   const first=list[0],mesh=new T.InstancedMesh(geometry[first.shape],material(first.color,first.shape),list.length);
   for(let i=0;i<list.length;i++){const s=list[i];dummy.position.set(s.x,s.y,s.z);dummy.rotation.set(s.rx,s.ry,s.rz);dummy.scale.set(s.sx,s.sy,s.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=first.shape!=='disc';staticRoot.add(mesh);
  }
 }
 function part(parent,shape,color,x,y,z,sx,sy,sz){const m=new T.Mesh(geometry[shape],material(color,shape));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 const characterPool=createCharacterPool(T,moving,geometry);
 const boats=Array.from({length:2},()=>{const g=new T.Group();moving.add(g);part(g,'sphere','#803f32',0,-.06,0,1.8,.42,.7);part(g,'box','#c88a50',0,.12,0,1.45,.12,.58);part(g,'box','#f5e1bb',-.27,.34,0,.55,.42,.48);part(g,'box','#448eac',-.27,.38,.25,.35,.2,.04);for(let i=0;i<3;i++)part(g,'box','#a86e40',.16+i*.18,.28,0,.17,.22,.32);return g;});
 const waves=Array.from({length:18},(_,i)=>{const m=part(moving,'sphere',i%2?'#7bdfdc':'#39b9c6',0,-.52,0,.46,.014,.045);m.position.z=-7+(i*7%14);return m;});
 const birds=Array.from({length:3},()=>{const g=new T.Group();moving.add(g);part(g,'sphere','#fff1d2',0,0,0,.19,.12,.26);const l=new T.Group(),r=new T.Group();g.add(l,r);part(l,'leaf','#fff6df',-.15,0,0,.35,.12,.23);part(r,'leaf','#fff6df',.15,0,0,.35,.12,.23);return {g,l,r};});
 const smoke=Array.from({length:4},()=>part(moving,'sphere','#e3ded2',0,0,0,.2,.2,.2));
 const ctx=overlay.getContext('2d');
 function labels(p,position,target,active,now,area,actors,event){
  const dpr=Math.min(globalThis.devicePixelRatio||1,2),rect=overlay.getBoundingClientRect(),width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
  if(width!==overlay.width||height!==overlay.height){overlay.width=width;overlay.height=height;}
  ctx.setTransform(width/W,0,0,height/H,0,0);ctx.clearRect(0,0,W,H);
  if(target){const v=projectPoint(target,0,view);ctx.strokeStyle='#fff5be';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(v.x,v.y,12,8,0,0,Math.PI*2);ctx.stroke();}
  for(const n of nodesFor(area)){
   const v=stationMarker(n,view),chosen=active?.id===n.id,cooling=n.kind==='harvest'&&now-(p.economy.harvested[n.id]??-COOLDOWN)<COOLDOWN;
   if(v.x<-24||v.x>W+24||v.y<-24||v.y>H+24)continue;
   const clock=p.economy.resort.clock;let until=null;
   if(n.kind==='farm')until=p.economy.resort.plots[n.id]??null;
   else if(n.kind==='fish')until=p.economy.harbor.fishUntil;
   else if(n.kind==='smoke')until=p.economy.harbor.smokeUntil;
   const ready=until!==null&&until<=clock||n.kind==='cargo'&&p.economy.harbor.boats.some(b=>b.job!==null&&b.until<=clock);
   ctx.fillStyle=chosen?'#fce5a2':ready?'#40996e':cooling||until!==null?'#72969a':'#164b50e8';ctx.beginPath();ctx.arc(v.x,v.y,18,0,Math.PI*2);ctx.fill();ctx.strokeStyle=chosen?'#fff9d8':'#c3eee0';ctx.lineWidth=2;ctx.stroke();
   ctx.font='20px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ICON[n.kind==='harvest'?n.item:n.kind]||'•',v.x,v.y+1);
   if(chosen){ctx.font='700 18px system-ui';const w=ctx.measureText(n.label).width+18;ctx.fillStyle='#153f43ef';ctx.beginPath();ctx.roundRect(Math.max(4,Math.min(W-w-4,v.x-w/2)),v.y+22,w,25,7);ctx.fill();ctx.fillStyle='#fff3c9';ctx.fillText(n.label,Math.max(w/2+4,Math.min(W-w/2-4,v.x)),v.y+35);}
  }
  // Request bubbles for real queued guests; no fabricated orders.
  for(const a of actors.filter(a=>a.order)){
   const v=projectPoint(a,1.35,view);if(v.x<15||v.x>W-15||v.y<15||v.y>H-15)continue;
   ctx.fillStyle='#fff5d8';ctx.beginPath();ctx.roundRect(v.x-14,v.y-14,28,26,8);ctx.fill();ctx.font='17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(({juice:'🍹',coconut:'🥥',lime:'🍋',salad:'🥗',smoothie:'🥤'})[a.order]||'✓',v.x,v.y-1);
  }
  if(event){const v=projectPoint(position,1.45,view);ctx.fillStyle='#f8e6a3';ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillText('✓',v.x,v.y-8-event.t*14);}
 }
 function draw(p,position,target,active,now,fraction,area,lastAction){
  if(disposed)return false;
  const rect=overlay.getBoundingClientRect();if(rect.width<1||rect.height<1)return false;
  const dpr=Math.min(globalThis.devicePixelRatio||1,1.5),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
  if(w!==lastWidth||h!==lastHeight){renderer.setPixelRatio(1);renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;}
  const sig=worldSignature(area,p);if(sig!==signature){rebuild(area,p);renderer.shadowMap.needsUpdate=true;signature=sig;}
  const phase=p.settings.reducedMotion?0:now/1000,clock=p.economy.resort.clock+(p.settings.reducedMotion?0:fraction);
  const dt=lastTime?Math.max(0,Math.min(.1,(now-lastTime)/1000)):0;lastTime=now;
  const dx=lastPosition&&lastArea===area?position.x-lastPosition.x:0,dz=lastPosition&&lastArea===area?position.y-lastPosition.y:0,walking=Math.hypot(dx,dz)>.01;
  if(walking)heading=Math.atan2(dx,dz);
  const event=walking?null:actionAnimation(lastAction,area,now,p.settings.reducedMotion);
  if(event&&active)heading=Math.atan2(active.x-position.x,active.y-position.y);
  const actors=actorsForArea(p,area,fraction);
  characterPool.update([{id:'player',role:'player',...position,heading,mode:walking?'walk':'idle',action:event},...actors],phase,p.settings.reducedMotion,dt);
  lastPosition={...position};lastArea=area;boats.forEach(b=>b.visible=false);
  if(area==='harbor')p.economy.harbor.boats.forEach((b,i)=>{const g=boats[i];g.visible=true;const sailing=b.job!==null&&b.until>clock;const t=sailing?Math.max(0,Math.min(1,(b.until-clock)/32)):0;g.position.set(sailing?9.25+Math.sin(t*Math.PI)*3.1:9.25,-.11+(p.settings.reducedMotion?0:Math.sin(phase*1.5+i)*.04),1.25+i*1.35);g.rotation.y=sailing?Math.sin(t*Math.PI*2)*.24:0;});
  view=cameraView(position,p.settings.camera==='close');camera.position.set(view.x,30*Math.sin(ELEVATION),view.z+30*Math.cos(ELEVATION));camera.lookAt(view.x,0,view.z);camera.zoom=view.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  birds.forEach(({g,l,r},i)=>{const a=phase*.33+i*2.15;g.position.set(Math.cos(a)*7,2.4+i*.14,Math.sin(a)*4.4);g.rotation.y=-a;l.rotation.z=Math.sin(phase*7+i)*.45;r.rotation.z=-l.rotation.z;});
  smoke.forEach((m,i)=>{m.visible=area==='harbor'&&p.economy.harbor.smokeUntil!==null&&p.economy.harbor.smokeUntil>p.economy.resort.clock;const t=(phase*.52+i*.25)%1;m.position.set(-.88+t*.32,2.15+t*.9,-3.15);m.scale.setScalar(.14+t*.22);});
  waves.forEach((m,i)=>{m.position.x=-11+((i*3.23+(p.settings.reducedMotion?0:now/6000))%22);});
  renderer.render(scene,camera);labels(p,position,target,active,now,area,actors,event);drawn=true;return true;
 }
 renderer.domElement.className='adventure-webgl';renderer.domElement.setAttribute('aria-hidden','true');
 const lost=e=>{e.preventDefault();onLost();};renderer.domElement.addEventListener('webglcontextlost',lost,{once:true});
 host.prepend(renderer.domElement);
 return {draw,point(event,area){const p=pointerMap(event,overlay.getBoundingClientRect());return pickMap(p,nodesFor(area),view);},dispose(){if(disposed)return;disposed=true;characterPool.dispose();clearStatic();Object.values(geometry).forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.domElement.removeEventListener('webglcontextlost',lost);sun.shadow.map?.dispose();renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();},get drawn(){return drawn;}};
 }catch(error){renderer?.dispose();renderer?.domElement?.remove();throw error;}
}
