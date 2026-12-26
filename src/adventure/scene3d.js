import {createEnvironment,qualityProfile,renderSize} from './environment.js?v=0.0.14.0';
import {nextSite} from '../core/renovation-sites.js?v=0.0.14.0';
import {ITEM_ART,pickupPosition} from './work-effects.js?v=0.0.14.0';
import {orbitBy,relativeDirection,cameraPose,INITIAL_YAW,INITIAL_PITCH} from './third-person.js?v=0.0.14.0';
import {obstacles} from './navigation.js?v=0.0.14.0';
import {createSurfaces,surfaceFor} from './surfaces.js?v=0.0.14.0';
import {actorsForArea,actionAnimation} from './actors.js?v=0.0.14.0';
import {createCharacterPool} from './character-rig.js?v=0.0.14.0';
import {nodesFor,COOLDOWN} from '../core/economy.js?v=0.0.14.0';
import {buildWorld,worldSignature} from './world-art.js?v=0.0.14.0';
import {worldPoint,projectPoint,stationMarker,mapFrame,mapToScreen,screenToMap,pickMap,VIEW_WIDTH,VIEW_HEIGHT,ELEVATION,cameraView,WIDE_VIEW} from './projection.js?v=0.0.14.0';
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
 const frond=new T.BufferGeometry(),fv=[];
 const curve=t=>Math.sin(t*Math.PI)*.34-.18*t;
 for(let i=0;i<12;i++){const t=(i+.65)/13,x=t-.5,y=curve(t),w=Math.sin(t*Math.PI)*.48;
  for(const side of [-1,1]){const tip=x+.12,ztip=w*side;
   fv.push(x-.060,y,0, x+.046,y+.018,side*.018,tip,y-.10,ztip, x+.046,y+.018,side*.018,tip+.045,y-.07,ztip*.48,tip,y-.10,ztip);}
 }
 for(let i=0;i<12;i++){const a=i/12,b=(i+1)/12;fv.push(a-.5,curve(a),-.014,b-.5,curve(b),-.009,b-.5,curve(b),.009,a-.5,curve(a),-.014,b-.5,curve(b),.009,a-.5,curve(a),.014);}
 frond.setAttribute('position',new T.Float32BufferAttribute(fv,3));frond.computeVertexNormals();
 const rock=new T.IcosahedronGeometry(.5,1),rp=rock.attributes.position;
 for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),scale=1+.13*Math.sin(x*13+y*7-z*11);rp.setXYZ(i,x*scale,y*scale,z*scale);}rock.computeVertexNormals();
 return {box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(.5,12,8),disc:new T.CylinderGeometry(.5,.5,1,40),trunk:new T.CylinderGeometry(.42,.5,1,10),roof,leaf,frond,rock};
}
const ICON={coconut:'🥥',lime:'🍋',mango:'🥭',wood:'🪵',craft:'🍹',sell:'🛍',upgrade:'🔧',farm:'🌱',staff:'👥',recipe:'🥤',reception:'🛎',housekeeping:'🧹','hotel-upgrade':'🏠',fish:'🐟',smoke:'♨',cargo:'📦','harbor-upgrade':'⚓'};
export function createScene3D(T,overlay,host,onLost){
 let renderer;
 try{
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene();scene.background=new T.Color('#9cdae9');const fog=new T.Fog('#b2dfe5',13,42);
 const height=VIEW_WIDTH*H/W,ortho=new T.OrthographicCamera(-VIEW_WIDTH/2,VIEW_WIDTH/2,height/2,-height/2,.1,100);
 ortho.position.set(0,30*Math.sin(ELEVATION),30*Math.cos(ELEVATION));ortho.lookAt(0,0,0);ortho.updateMatrixWorld();const perspective=new T.PerspectiveCamera(54, W/H,.08,85),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),intersection=new T.Vector3();let screenW=W,screenH=H,fit=mapFrame(W,H),camera=ortho,orbit={yaw:INITIAL_YAW,pitch:INITIAL_PITCH},perspectiveMode=false,markers=[];
 scene.add(new T.HemisphereLight('#fff4d8','#537d83',1.65));
 const sun=new T.DirectionalLight('#fff1d2',2.8);sun.position.set(-7,12,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:36});sun.shadow.normalBias=.035;scene.add(sun);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const surfaces=createSurfaces(T),geometry=makeGeometry(T),materials=new Map(),staticRoot=new T.Group(),moving=new T.Group();scene.add(staticRoot,moving);const environment=createEnvironment(T,scene,surfaces);
 const material=(color,shape='',surface=null)=>{const key=color+':'+shape+':'+surface;if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,map:surfaces.get(surface),roughness:surface==='water'?.38:.88,side:shape==='leaf'||shape==='frond'||shape==='roof'?T.DoubleSide:T.FrontSide}));return materials.get(key);};
 const dummy=new T.Object3D();
 function clearStatic(){for(const mesh of [...staticRoot.children]){staticRoot.remove(mesh);mesh.dispose();}}
 let signature='',lastQuality='',lastWidth=0,lastHeight=0,disposed=false,drawn=false,lastPosition=null,lastArea='',lastTime=0,heading=Math.PI,view=WIDE_VIEW;
 function rebuild(area,p){
  clearStatic();const batches=new Map();
  buildWorld(area,p,s=>{const key=s.shape+':'+surfaceFor(s);if(!batches.has(key))batches.set(key,[]);batches.get(key).push(s);});
  for(const list of batches.values()){
   const first=list[0],mesh=new T.InstancedMesh(geometry[first.shape],material('#ffffff',first.shape,surfaceFor(first)),list.length);
   for(let i=0;i<list.length;i++){const s=list[i];dummy.position.set(s.x,s.y,s.z);dummy.rotation.set(s.rx,s.ry,s.rz);dummy.scale.set(s.sx,s.sy,s.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(s.color));}
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=!['leaf','frond'].includes(first.shape);mesh.castShadow=first.shape!=='disc';staticRoot.add(mesh);
  }
 }
 function part(parent,shape,color,x,y,z,sx,sy,sz){const m=new T.Mesh(geometry[shape],material(color,shape));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 const characterPool=createCharacterPool(T,moving,geometry);
 const pickups=Array.from({length:4},()=>part(moving,'sphere','#ffffff',0,0,0,.2,.2,.2));
 const sparks=Array.from({length:8},()=>part(moving,'box','#ffe2a1',0,0,0,.06,.06,.06));
 function workEffects(event,position,area,now,reduced){
  const t=event?.area===area?(now-event.at)/1000:Infinity,items=event?.gain?.flatMap(g=>Array(Math.min(g.count,4)).fill(g.item)).slice(0,4)||[];
  pickups.forEach((m,i)=>{const a=ITEM_ART[items[i]],f=(t-i*.075)/.72;m.visible=!reduced&&!!a&&!!event?.node&&f>=0&&f<1;if(!m.visible)return;const from=worldPoint(event.node),to={...worldPoint(position),y:.82},v=pickupPosition(from,to,f);m.position.set(v.x,v.y,v.z);m.geometry=geometry[a.shape];m.material=material(a.color,a.shape);m.rotation.set(0,t*3,t*2);m.scale.set(.24,items[i]==='wood'?.38:.24,.24);});
  sparks.forEach((m,i)=>{m.visible=!reduced&&event?.kind==='build'&&t>=0&&t<1.1;if(!m.visible)return;const v=worldPoint(event.node),a=i*Math.PI/4,f=t/1.1;m.position.set(v.x+Math.cos(a)*f*.95,.28+Math.sin(f*Math.PI)*(.6+i%3*.16),v.z+Math.sin(a)*f*.95);m.rotation.set(f*4,i,f*3);m.scale.setScalar(.075*(1-f));});
 }

 const boats=Array.from({length:2},()=>{const g=new T.Group();moving.add(g);part(g,'sphere','#803f32',0,-.06,0,1.8,.42,.7);part(g,'box','#c88a50',0,.12,0,1.45,.12,.58);part(g,'box','#f5e1bb',-.27,.34,0,.55,.42,.48);part(g,'box','#448eac',-.27,.38,.25,.35,.2,.04);for(let i=0;i<3;i++)part(g,'box','#a86e40',.16+i*.18,.28,0,.17,.22,.32);return g;});
 const birds=Array.from({length:3},()=>{const g=new T.Group();moving.add(g);part(g,'sphere','#fff1d2',0,0,0,.19,.12,.26);const l=new T.Group(),r=new T.Group();g.add(l,r);part(l,'leaf','#fff6df',-.15,0,0,.35,.12,.23);part(r,'leaf','#fff6df',.15,0,0,.35,.12,.23);return {g,l,r};});
 const smoke=Array.from({length:4},()=>part(moving,'sphere','#e3ded2',0,0,0,.2,.2,.2));
 const ctx=overlay.getContext('2d'),projectVector=new T.Vector3(),eyeVector=new T.Vector3(),lookVector=new T.Vector3();
 function screenPoint(p,h=0){
  if(!perspectiveMode)return mapToScreen(projectPoint(p,h,view),fit);
  const a=worldPoint(p);projectVector.set(a.x,h,a.z);eyeVector.copy(projectVector).sub(camera.position);camera.getWorldDirection(lookVector);if(eyeVector.dot(lookVector)<=0)return {x:Infinity,y:Infinity};
  projectVector.project(camera);if(projectVector.z>1||projectVector.z< -1)return {x:Infinity,y:Infinity};return {x:(projectVector.x+1)*screenW/2,y:(1-projectVector.y)*screenH/2};
 }
 function screenMarker(n){if(!perspectiveMode)return mapToScreen(stationMarker(n,view),fit);return screenPoint(n,n.kind==='harvest'?1.55:1.75);}

 function labels(p,position,target,active,now,area,actors,event){
  const dpr=Math.min(globalThis.devicePixelRatio||1,2),rect=overlay.getBoundingClientRect(),width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
  if(width!==overlay.width||height!==overlay.height){overlay.width=width;overlay.height=height;}
  ctx.setTransform(width/screenW,0,0,height/screenH,0,0);ctx.clearRect(0,0,screenW,screenH);markers=[];
  if(target){const v=screenPoint(target,.025);if(Number.isFinite(v.x)&&Number.isFinite(v.y)){ctx.strokeStyle='#fff5be';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(v.x,v.y,12,8,0,0,Math.PI*2);ctx.stroke();}}
  for(const n of nodesFor(area)){
   const v=screenMarker(n),chosen=active?.id===n.id,cooling=n.kind==='harvest'&&now-(p.economy.harvested[n.id]??-COOLDOWN)<COOLDOWN;
   if(v.x<-24||v.x>screenW+24||v.y<-24||v.y>screenH+24||perspectiveMode&&Math.hypot(n.x-position.x,n.y-position.y)>250)continue;markers.push({n,x:v.x,y:v.y});
   const clock=p.economy.resort.clock;let until=null;
   if(n.kind==='farm')until=p.economy.resort.plots[n.id]??null;
   else if(n.kind==='fish')until=p.economy.harbor.fishUntil;
   else if(n.kind==='smoke')until=p.economy.harbor.smokeUntil;
   const ready=until!==null&&until<=clock||n.kind==='cargo'&&p.economy.harbor.boats.some(b=>b.job!==null&&b.until<=clock);
   ctx.fillStyle=chosen?'#fce5a2':ready?'#40996e':cooling||until!==null?'#72969a':'#164b50e8';ctx.beginPath();ctx.arc(v.x,v.y,perspectiveMode?15:11,0,Math.PI*2);ctx.fill();ctx.strokeStyle=chosen?'#fff9d8':'#c3eee0';ctx.lineWidth=2;ctx.stroke();
   ctx.font=perspectiveMode?'17px system-ui':'13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ICON[n.kind==='harvest'?n.item:n.kind]||'•',v.x,v.y+1);
   if(chosen){ctx.font='700 12px system-ui';const w=ctx.measureText(n.label).width+18;ctx.fillStyle='#153f43ef';ctx.beginPath();ctx.roundRect(Math.max(4,Math.min(screenW-w-4,v.x-w/2)),v.y+17,w,20,6);ctx.fill();ctx.fillStyle='#fff3c9';ctx.fillText(n.label,Math.max(w/2+4,Math.min(screenW-w/2-4,v.x)),v.y+27);}
  }
  const site=nextSite(p,area);
  if(site){const v=screenPoint(site,.16);if(v.x>=15&&v.x<=screenW-15&&v.y>=15&&v.y<=screenH-15){ctx.strokeStyle='#ffdf83';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(v.x,v.y,15,9,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#775828';ctx.beginPath();ctx.arc(v.x,v.y-22,15,0,Math.PI*2);ctx.fill();ctx.font='19px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('🔨',v.x,v.y-22);}}
  // Request bubbles for real queued guests; no fabricated orders.
  for(const a of actors.filter(a=>a.order)){
   const v=screenPoint(a,1.35);if(v.x<15||v.x>screenW-15||v.y<15||v.y>screenH-15)continue;
   ctx.fillStyle='#fff5d8';ctx.beginPath();ctx.roundRect(v.x-14,v.y-14,28,26,8);ctx.fill();ctx.font='17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(({juice:'🍹',coconut:'🥥',lime:'🍋',salad:'🥗',smoothie:'🥤'})[a.order]||'✓',v.x,v.y-1);
  }
  if(event){const v=screenPoint(position,1.45);ctx.fillStyle='#f8e6a3';ctx.font='bold 22px system-ui';ctx.textAlign='center';if(Number.isFinite(v.x)&&Number.isFinite(v.y))ctx.fillText(event.kind==='build'?'✦':'✓',v.x,v.y-8-event.t*14);}
 }
 function draw(p,position,target,active,now,fraction,area,lastAction){
  if(disposed)return false;
  const rect=overlay.getBoundingClientRect();if(rect.width<1||rect.height<1)return false;
  screenW=rect.width;screenH=rect.height;fit=mapFrame(screenW,screenH);
  const quality=p.settings.quality||'balanced',profile=qualityProfile(quality),size=renderSize(rect.width,rect.height,globalThis.devicePixelRatio||1,quality),w=size.width,h=size.height;
  if(quality!==lastQuality){renderer.shadowMap.enabled=profile.shadow>0;sun.castShadow=profile.shadow>0;if(profile.shadow){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(profile.shadow,profile.shadow);renderer.shadowMap.needsUpdate=true;}lastQuality=quality;}
  if(w!==lastWidth||h!==lastHeight){renderer.setPixelRatio(1);renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;perspective.aspect=w/h;perspective.fov=Math.max(54,Math.min(86,2*Math.atan(Math.tan(Math.PI/7.8)/perspective.aspect)*180/Math.PI));perspective.updateProjectionMatrix();ortho.left=-VIEW_WIDTH/2*screenW/fit.width;ortho.right=-ortho.left;ortho.top=VIEW_HEIGHT/2*screenH/fit.height;ortho.bottom=-ortho.top;}
  const sig=worldSignature(area,p);if(sig!==signature){rebuild(area,p);renderer.shadowMap.needsUpdate=true;signature=sig;}
  const phase=p.settings.reducedMotion?0:now/1000,clock=p.economy.resort.clock+(p.settings.reducedMotion?0:fraction);
  const dt=lastTime?Math.max(0,Math.min(.1,(now-lastTime)/1000)):0;lastTime=now;
  const dx=lastPosition&&lastArea===area?position.x-lastPosition.x:0,dz=lastPosition&&lastArea===area?position.y-lastPosition.y:0,walking=Math.hypot(dx,dz)>.01;
  if(walking)heading=Math.atan2(dx,dz);
  const event=walking?null:actionAnimation(lastAction,area,now,p.settings.reducedMotion);
  if(event&&(lastAction?.node||active)){const n=lastAction?.node||active;heading=Math.atan2(n.x-position.x,n.y-position.y);}
  const actors=actorsForArea(p,area,fraction);
  characterPool.update([{id:'player',role:'player',...position,heading,mode:walking?'walk':'idle',action:event,inventory:p.economy.inventory},...actors],phase,p.settings.reducedMotion,dt);
  lastPosition={...position};lastArea=area;boats.forEach(b=>b.visible=false);
  if(area==='harbor')p.economy.harbor.boats.forEach((b,i)=>{const g=boats[i];g.visible=true;const sailing=b.job!==null&&b.until>clock;const t=sailing?Math.max(0,Math.min(1,(b.until-clock)/32)):0;g.position.set(sailing?9.25+Math.sin(t*Math.PI)*3.1:9.25,-.11+(p.settings.reducedMotion?0:Math.sin(phase*1.5+i)*.04),1.25+i*1.35);g.rotation.y=sailing?Math.sin(t*Math.PI*2)*.24:0;});
  perspectiveMode=p.settings.camera==='third';camera=perspectiveMode?perspective:ortho;host.classList.toggle('perspective',perspectiveMode);scene.fog=perspectiveMode?fog:null;scene.background.set(perspectiveMode?'#9cdae9':'#198dad');
  if(perspectiveMode){const pose=cameraPose(position,orbit,perspective.aspect<.75?3.7:4.5);const v=worldPoint(position);let lift=0;
   for(const b of obstacles(area,p)){const a=worldPoint(b);for(let t=.25;t<=1;t+=.25){const x=v.x+(pose.eye.x-v.x)*t,z=v.z+(pose.eye.z-v.z)*t;if(Math.abs(x-a.x)<b.rx/40+.12&&Math.abs(z-a.z)<b.ry/40+.12)lift=Math.max(lift,.85);}}
   camera.position.set(pose.eye.x,pose.eye.y+lift,pose.eye.z);camera.lookAt(pose.look.x,pose.look.y,pose.look.z);}
  else {view=cameraView(position,p.settings.camera==='close');camera.position.set(view.x,30*Math.sin(ELEVATION),view.z+30*Math.cos(ELEVATION));camera.lookAt(view.x,0,view.z);camera.zoom=view.zoom;}
  camera.updateProjectionMatrix();camera.updateMatrixWorld();environment.update(area,p,phase,perspectiveMode,quality,camera);surfaces.animate(phase);
  birds.forEach(({g,l,r},i)=>{const a=phase*.33+i*2.15;g.position.set(Math.cos(a)*9.4,4.2+i*.35,Math.sin(a)*6.8);g.rotation.y=-a;l.rotation.z=Math.sin(phase*7+i)*.45;r.rotation.z=-l.rotation.z;});
  smoke.forEach((m,i)=>{m.visible=area==='harbor'&&p.economy.harbor.smokeUntil!==null&&p.economy.harbor.smokeUntil>p.economy.resort.clock;const t=(phase*.52+i*.25)%1;m.position.set(-.88+t*.32,2.15+t*.9,-3.15);m.scale.setScalar(.14+t*.22);});
  workEffects(lastAction,position,area,now,p.settings.reducedMotion);renderer.render(scene,camera);labels(p,position,target,active,now,area,actors,event);drawn=true;return true;
 }
 renderer.domElement.className='adventure-webgl';renderer.domElement.setAttribute('aria-hidden','true');
 const lost=e=>{e.preventDefault();onLost();};renderer.domElement.addEventListener('webglcontextlost',lost,{once:true});
 host.prepend(renderer.domElement);
 return {draw,isPerspective(){return perspectiveMode;},orbit(dx,dy){orbit=orbitBy(orbit,dx,dy);},direction(x,y){return perspectiveMode?relativeDirection(x,y,orbit.yaw):{x,y};},
 point(event,area){const rect=overlay.getBoundingClientRect(),p={x:event.clientX-rect.left,y:event.clientY-rect.top};if(!perspectiveMode)return pickMap(screenToMap(p,fit),nodesFor(area),view);
  const marker=markers.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<20).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(marker)return{x:marker.n.x,y:marker.n.y};
  ray.setFromCamera(new T.Vector2(p.x/screenW*2-1,1-p.y/screenH*2),camera);const hit=ray.ray.intersectPlane(ground,intersection);return hit?{x:400+hit.x*40,y:266+hit.z*40}:{x:NaN,y:NaN};
 },dispose(){if(disposed)return;disposed=true;host.classList.remove('perspective');environment.dispose();surfaces.dispose();characterPool.dispose();clearStatic();Object.values(geometry).forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.domElement.removeEventListener('webglcontextlost',lost);sun.shadow.map?.dispose();renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();},get drawn(){return drawn;}};
 }catch(error){renderer?.dispose();renderer?.domElement?.remove();throw error;}
}
