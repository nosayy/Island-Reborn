import {ACTOR_LIMIT,actorPalette,samplePose} from './actors.js';
import {worldPoint} from './projection.js';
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
  for(const a of [leftArm,rightArm]){piece(a,'sphere','shirt',0,-.045,0,.16,.16,.17);piece(a,'trunk','skin',0,-.18,0,.105,.23,.11);piece(a,'sphere','skin',0,-.31,0,.12,.12,.13);}
  for(const l of [leftLeg,rightLeg]){piece(l,'trunk','pants',0,-.12,0,.145,.25,.15);piece(l,'box','shoe',0,-.3,.04,.16,.11,.23);}
  const crate=piece(rightArm,'box','bag',0,-.34,.12,.22,.21,.23);
  const bowl=piece(rightArm,'sphere','white',0,-.32,.11,.25,.12,.25);
  const rod=piece(rightArm,'trunk','bag',0,-.51,.12,.045,.62,.045);
  const brush=piece(rightArm,'box','bag',0,-.80,.12,.24,.14,.12);
  return {g,body,parts,leftArm,rightArm,leftLeg,rightLeg,brim,crown,pack,crate,bowl,rod,brush,id:null,x:0,y:0};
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
   r.palette=actorPalette(a.role,a.variant||0);r.palette.shadow='#567c54';
   r.brim.visible=r.crown.visible=!!r.palette.hat;r.pack.visible=a.role==='player'||a.role==='tourist';r.crate.visible=p.toolKind==='crate';r.bowl.visible=p.toolKind==='bowl';r.rod.visible=p.toolKind==='rod'||p.toolKind==='sweep';r.brush.visible=p.toolKind==='sweep';
  }
  root.updateMatrixWorld(true);
  for(const [shape,batch] of batches){let i=0;
   for(const r of rigs){if(r.id===null)continue;for(const p of r.parts){if(p.shape!==shape||!p.o.visible)continue;batch.setMatrixAt(i,p.o.matrixWorld);color.set(r.palette[p.key]||'#fff');batch.setColorAt(i,color);i++;}}
   batch.count=i;batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
  }
 }
 return {update,dispose(){for(const b of batches.values()){scene.remove(b);b.dispose();}scene.remove(root);mat.dispose();}};
}
