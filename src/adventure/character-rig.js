import {ACTOR_LIMIT,actorPalette,samplePose} from './actors.js?v=0.0.12.0';
import {cargoSlots,ITEM_ART} from './work-effects.js?v=0.0.12.0';
import {worldPoint} from './projection.js?v=0.0.12.0';
// All character parts are pooled and batched by shape, including diverse per-instance colors.
// Rig nodes are lightweight Object3Ds; they never become separate mesh draw calls.
export function createCharacterPool(T,scene,geometry){
 const root=new T.Group();scene.add(root);const shapes=['box','sphere','disc','trunk'];
 const mat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.88}),batches=new Map(),rigs=[],color=new T.Color();
 function rig(){
  const g=new T.Group(),body=new T.Group();g.add(body);root.add(g);const parts=[];
  const piece=(parent,shape,key,x,y,z,sx,sy,sz)=>{const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);parts.push({o,shape,key});return o;};
  const joint=(x,y,z)=>{const j=new T.Group();j.position.set(x,y,z);body.add(j);return j;};
  // Separate torso, collar, head, facial detail, hair, hat, belt, backpack and hinged limbs.
  piece(g,'disc','shadow',0,.046,0,.62,.012,.44);
  piece(body,'sphere','shirt',0,.56,0,.39,.43,.28);piece(body,'trunk','skin',0,.78,0,.13,.14,.13);
  piece(body,'sphere','skin',0,.94,0,.39,.42,.36);
  piece(body,'sphere','hair',0,1.05,-.055,.4,.24,.34);
  piece(body,'sphere','skin',-.195,.92,0,.09,.13,.10);piece(body,'sphere','skin',.195,.92,0,.09,.13,.10);
  piece(body,'sphere','eye',-.07,.97,.16,.038,.045,.02);piece(body,'sphere','eye',.07,.97,.16,.038,.045,.02);
  piece(body,'sphere','skin',0,.92,.19,.075,.075,.08);
  piece(body,'box','white',0,.86,.166,.075,.019,.02);
  piece(body,'box','white',0,.73,.11,.14,.065,.09);
  piece(body,'box','pants',0,.382,0,.29,.12,.23);
  piece(body,'box','bag',0,.42,.135,.25,.045,.035);
  const brim=piece(body,'disc','hat',0,1.10,0,.56,.035,.49),crown=piece(body,'sphere','hat',0,1.15,0,.35,.19,.33);
  const pack=piece(body,'box','bag',0,.57,-.19,.25,.31,.16);
  const leftArm=joint(-.23,.67,0),rightArm=joint(.23,.67,0),leftLeg=joint(-.09,.36,0),rightLeg=joint(.09,.36,0);
  const elbows=[],knees=[];
  for(const a of [leftArm,rightArm]){piece(a,'sphere','shirt',0,-.045,0,.16,.16,.17);piece(a,'trunk','skin',0,-.115,0,.105,.13,.11);const j=new T.Group();j.position.y=-.18;a.add(j);elbows.push(j);piece(j,'trunk','skin',0,-.061,0,.10,.135,.10);piece(j,'sphere','skin',0,-.13,0,.12,.12,.13);}
  for(const l of [leftLeg,rightLeg]){piece(l,'trunk','pants',0,-.082,0,.145,.17,.15);const j=new T.Group();j.position.y=-.16;l.add(j);knees.push(j);piece(j,'trunk','pants',0,-.067,0,.13,.14,.13);piece(j,'box','shoe',0,-.14,.04,.16,.11,.23);}
  const crate=piece(elbows[1],'box','bag',0,-.16,.12,.22,.21,.23);
  const bowl=piece(elbows[1],'sphere','white',0,-.14,.11,.25,.12,.25);
  const rod=piece(rightArm,'trunk','bag',0,-.51,.12,.045,.62,.045);
  const brush=piece(rightArm,'box','bag',0,-.80,.12,.24,.14,.12);
  const hammer=piece(elbows[1],'box','hammer',0,-.24,.11,.19,.09,.11);
  const handle=piece(elbows[1],'trunk','bag',0,-.17,.11,.045,.20,.045);
  const basket=piece(body,'box','basket',0,.60,-.275,.39,.27,.25);
  const rim=piece(body,'box','bag',0,.72,-.285,.43,.045,.29);
  const goods=Array.from({length:4},(_,i)=>Object.entries(ITEM_ART).map(([item,art])=>({item,o:piece(body,art.shape,item,(i%2-.5)*.16,.80+Math.floor(i/2)*.12,-.29, .15,item==='wood'?.26:.15,.15)})));
  return {g,body,parts,elbows,knees,basket,rim,goods,hammer,handle,leftArm,rightArm,leftLeg,rightLeg,brim,crown,pack,crate,bowl,rod,brush,id:null,x:0,y:0};
 }
 for(let i=0;i<ACTOR_LIMIT;i++)rigs.push(rig());
 for(const shape of shapes){const count=rigs.reduce((n,r)=>n+r.parts.filter(p=>p.shape===shape).length,0);const m=new T.InstancedMesh(geometry[shape],mat,count);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);batches.set(shape,m);scene.add(m);}
 function update(actors,phase,reduced,dt){
  const wanted=new Set(actors.map(a=>a.id));
  for(const r of rigs)if(!wanted.has(r.id))r.id=null;
  for(const a of actors){
   let r=rigs.find(r=>r.id===a.id);const fresh=!r;if(!r){r=rigs.find(r=>r.id===null);if(!r)continue;r.id=a.id;}
   // Smooth queue shifts rather than teleporting; the player stays exactly on the game position.
   const f=fresh||a.role==='player'||reduced?1:Math.min(1,dt*10);
   r.x=fresh?a.x:r.x+(a.x-r.x)*f;r.y=fresh?a.y:r.y+(a.y-r.y)*f;
   const v=worldPoint({x:r.x,y:r.y}),p=samplePose(a.mode,phase+(a.variant||0)*.24,reduced,a.action);
   r.g.position.set(v.x,0,v.z);r.g.rotation.y=a.heading||0;r.body.position.y=p.bob;r.body.rotation.x=p.lean;
   r.leftArm.rotation.x=p.leftArm;r.rightArm.rotation.x=p.rightArm;r.leftLeg.rotation.x=p.leftLeg;r.rightLeg.rotation.x=p.rightLeg;
   r.elbows[0].rotation.x=p.leftElbow;r.elbows[1].rotation.x=p.rightElbow;r.knees[0].rotation.x=p.leftKnee;r.knees[1].rotation.x=p.rightKnee;
   r.palette=actorPalette(a.role,a.variant||0);r.palette.shadow='#567c54';r.palette.basket='#c49a5e';r.palette.hammer='#82969b';for(const [k,v] of Object.entries(ITEM_ART))r.palette[k]=v.color;
   const slots=a.role==='player'?cargoSlots(a.inventory||{}):[];r.basket.visible=r.rim.visible=slots.length>0;r.goods.forEach((g,i)=>g.forEach(v=>v.o.visible=v.item===slots[i]));r.hammer.visible=r.handle.visible=p.toolKind==='hammer';
   r.brim.visible=r.crown.visible=!!r.palette.hat;r.pack.visible=(a.role==='player'&&!slots.length)||a.role==='tourist';r.crate.visible=p.toolKind==='crate';r.bowl.visible=p.toolKind==='bowl';r.rod.visible=p.toolKind==='rod'||p.toolKind==='sweep';r.brush.visible=p.toolKind==='sweep';
  }
  root.updateMatrixWorld(true);
  for(const [shape,batch] of batches){let i=0;
   for(const r of rigs){if(r.id===null)continue;for(const p of r.parts){if(p.shape!==shape||!p.o.visible)continue;batch.setMatrixAt(i,p.o.matrixWorld);color.set(r.palette[p.key]||'#fff');batch.setColorAt(i,color);i++;}}
   batch.count=i;batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
  }
 }
 return {update,dispose(){for(const b of batches.values()){scene.remove(b);b.dispose();}scene.remove(root);mat.dispose();}};
}
