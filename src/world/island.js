const THREE_URL=new URL('../../vendor/three-r180/three.module.js',import.meta.url).href;
export async function createIsland(container,status){
 let state={},draw=()=>{},dispose=()=>{};
 function fallback(){
  const canvas=document.createElement('canvas');canvas.width=800;canvas.height=540;container.replaceChildren(canvas);
  const c=canvas.getContext('2d');status.textContent='2D režim';
  draw=()=>{
   const r=state;const sea=c.createLinearGradient(0,0,800,540);sea.addColorStop(0,'#1eaeb4');sea.addColorStop(1,'#0e647e');c.fillStyle=sea;c.fillRect(0,0,800,540);
   function ellipse(x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
   ellipse(400,220,325,145,'#6dddd2');ellipse(400,218,292,130,r.beach===1?'#f1bb9c':'#ecce8b');ellipse(390,190,224,91,'#58a96b');
   const emoji=(s,x,y,size)=>{c.font=size+'px system-ui';c.fillText(s,x,y)};
   for(const [x,y] of [[155,170],[235,125],[460,110],[590,170],[300,250]])emoji('🌴',x,y,65);
   emoji(Object.hasOwn(r,'hut')?'🏠':'🛖',330,198,85);
   c.fillStyle=Object.hasOwn(r,'dock')?'#b98b52':'#735c43';c.fillRect(560,245,135,22);
   if(!Object.hasOwn(r,'beach'))for(let i=0;i<6;i++)emoji('🪵',180+i*45,290,24);
   if(Object.hasOwn(r,'garden'))for(let i=0;i<7;i++)emoji(r.garden?'🌸':'🌺',250+i*45,143,25);
   if(Object.hasOwn(r,'cafe'))emoji('🍹',450,240,54);
  };draw();dispose=()=>canvas.remove();
 }
 fallback();
 let disposed=false;
 const ready=(async()=>{
  let renderer;
  try{
   const T=await import(THREE_URL);if(disposed)return false;
   renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
   const scene=new T.Scene();scene.background=new T.Color('#58c7d1');const camera=new T.PerspectiveCamera(42,1,.1,100);camera.position.set(13,16,19);camera.lookAt(0,0,0);
   scene.add(new T.HemisphereLight(0xfff8dc,0x347a85,2.4));const sun=new T.DirectionalLight(0xffe6ad,2.4);sun.position.set(-5,12,8);scene.add(sun);
   const material=color=>new T.MeshStandardMaterial({color,roughness:.85});
   const mesh=(geo,color,x,y,z,parent=scene)=>{const m=new T.Mesh(geo,material(color));m.position.set(x,y,z);parent.add(m);return m;};
   const box=(x,y,z,w,h,d,color,p)=>mesh(new T.BoxGeometry(w,h,d),color,x,y,z,p);
   const disc=(x,y,z,rx,rz,h,color)=>{const m=mesh(new T.CylinderGeometry(1,1,h,64),color,x,y,z);m.scale.set(rx,1,rz);return m};
   box(0,-.8,0,100,.7,100,'#168aa6');disc(0,-.32,0,8.5,6.6,.18,'#49cbbb');const sand=disc(0,-.03,0,7.3,5.3,.55,'#eed18b');disc(-.4,.28,-.5,5.8,3.8,.18,'#66a85a');
   const palm=(x,z,s)=>{const trunk=mesh(new T.CylinderGeometry(.13*s,.22*s,2.7*s,8),'#a7804d',x,1.4*s+.3,z);trunk.rotation.z=.12;for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=mesh(new T.SphereGeometry(1,8,5),'#26794e',x+Math.cos(a)*.75*s,2.8*s+.3,z+Math.sin(a)*.75*s);leaf.scale.set(1.05*s,.13*s,.37*s);leaf.rotation.y=-a;leaf.rotation.z=-.15;}};
   [[-4,-2,1.2],[-2,-3,1],[2,-3,1.1],[4,-1,1.15],[-5,1,.9],[3,2,.8]].forEach(v=>palm(...v));
   const dynamic=new T.Group();scene.add(dynamic);
   function clear(){while(dynamic.children.length){const node=dynamic.children[0];dynamic.remove(node);node.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}
   function render(){if(!container.clientWidth||!container.clientHeight)return;renderer.setSize(container.clientWidth,container.clientHeight,false);camera.aspect=container.clientWidth/container.clientHeight;camera.fov=camera.aspect<.75?66:42;camera.lookAt(0,-1.7,0);camera.updateProjectionMatrix();renderer.render(scene,camera)}
   const resize=new ResizeObserver(render);resize.observe(container);
   const oldDispose=dispose;oldDispose();container.replaceChildren(renderer.domElement);
   draw=()=>{
    clear();const r=state,p=dynamic,has=k=>Object.hasOwn(r,k);sand.material.color.set(r.beach===1?'#efbd9a':'#eed18b');
    if(!has('beach'))for(let i=0;i<7;i++){const log=box(-3+i*.95,.4,3.5+Math.sin(i)*.35,.8,.21,.23,'#806347',p);log.rotation.y=i*.9;}
    box(-1,.85,0,2.7,1.2,2,'#b98558',p);
    const roof=mesh(new T.ConeGeometry(1.9,1.15,4),has('hut')?(r.hut?'#347d9d':'#bb8d44'):'#77583e',-1,2.1,0,p);roof.rotation.y=Math.PI/4;roof.scale.z=.85;
    box(-1,.75,1.02,.52,.9,.07,'#533e31',p);box(-.15,1.1,1.02,.45,.4,.06,'#abd9d1',p);
    for(let i=0;i<(has('dock')?9:4);i++)box(3+i*.45,.16,2.6,.42,.18,1.3,has('dock')?(r.dock?'#8f623b':'#c6a066'):'#685747',p);
    if(has('garden'))for(let i=0;i<12;i++){const a=i*2.4;const x=1.5+Math.cos(a)*1.5,z=-1.3+Math.sin(a)*.9;mesh(new T.SphereGeometry(.24,8,6),r.garden?'#bb89d1':'#ed6578',x,.55,z,p);}
    if(has('cafe')){box(3,.8,.2,1.6,1,1.5,'#f3d9aa',p);box(3,1.5,.2,2,.22,1.8,r.cafe?'#e6a644':'#38afad',p);}
    render();
   };
   const onLost=e=>{e.preventDefault();resize.disconnect();renderer.dispose();fallback();};
   renderer.domElement.addEventListener('webglcontextlost',onLost,{once:true});
   dispose=()=>{resize.disconnect();clear();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.domElement.remove()};
   status.textContent='3D ostrov';draw();return true;
  }catch{renderer?.dispose();return false;}
 })();
 return {update(progress){state=progress.renovations;draw()},ready,dispose(){disposed=true;dispose()}};
}
