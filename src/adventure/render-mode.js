import {createScene} from './scene.js?v=0.0.12.0';
import {createScene3D} from './scene3d.js?v=0.0.12.0';
const THREE_URL=new URL('../../vendor/three-r180/three.module.js',import.meta.url).href;
// No second animation loop: only the existing exploration controller drives either renderer.
export function createRenderMode(canvas,status,{loadThree=()=>import(THREE_URL),create3D=createScene3D}={}){
 const flat=createScene(canvas);let spatial=null,requested='3d',generation=0,loading=false,failed=false,visible=false,ready3d=false;
 const host=canvas.parentElement;
 function show(text){if(status)status.textContent=text;}
 function reset(){generation++;loading=false;ready3d=false;spatial?.dispose();spatial=null;host?.classList?.remove('spatial');}
 function fail(){reset();failed=true;show('2D · 3D nedostupné');}
 async function start(){
  if(!host?.classList||!visible||requested!=='3d'||loading||spatial||failed)return;
  loading=true;const token=++generation;show('Načítavam 3D…');
  try{const T=await loadThree();if(token!==generation||!visible||requested!=='3d')return;
   spatial=create3D(T,canvas,host,fail);loading=false;
  }catch{if(token===generation)fail();}
 }
 return {
  open(mode){visible=true;this.setMode(mode);},
  close(){visible=false;reset();},
  setMode(mode){const next=mode==='2d'?'2d':'3d';if(next!==requested){reset();failed=false;requested=next;}if(requested==='2d'){show('2D režim');return;}if(!failed)void start();},
  draw(...args){
   if(spatial){try{if(spatial.draw(...args)){if(!ready3d){ready3d=true;host.classList.add('spatial');show('3D režim');}return;}}catch{fail();}}
   flat.draw(...args);
  },
  is3D(){return ready3d;},
  isPerspective(){return !!(ready3d&&spatial?.isPerspective?.());},
  orbit(dx,dy){if(ready3d)spatial?.orbit?.(dx,dy);},
  direction(x,y){return ready3d&&spatial?.direction?spatial.direction(x,y):{x,y};},
  point(event,area){return spatial&&ready3d?spatial.point(event,area):flat.point(event);}
 };
}
