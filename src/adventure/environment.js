// Original coastal mesh and low-cost procedural atmosphere. Navigation stays on a flat y=0 plane.
export const QUALITY=Object.freeze({
 eco:Object.freeze({dpr:1,pixels:450000,shadow:0,ambientMotion:false}),
 balanced:Object.freeze({dpr:1.35,pixels:850000,shadow:1024,ambientMotion:true}),
 high:Object.freeze({dpr:1.65,pixels:1350000,shadow:1536,ambientMotion:true})
});
export function qualityProfile(key){return QUALITY[key]||QUALITY.balanced;}
export function renderSize(width,height,dpr,quality){
 const q=qualityProfile(quality),scale=Math.min(Math.max(1,dpr||1),q.dpr,Math.sqrt(q.pixels/(Math.max(1,width*height))));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}
export const AREA_STYLE={
 bay:{sand:'#eacb8b',grass:'#6ca65b',deep:'#087d9c',shallow:'#46ccb9',seed:.6},
 grove:{sand:'#c6b786',grass:'#42864c',deep:'#127a91',shallow:'#61b9ae',seed:2.1},
 lagoon:{sand:'#f4d8a4',grass:'#87b86d',deep:'#0a83a8',shallow:'#65d9c8',seed:3.4},
 harbor:{sand:'#d6b38b',grass:'#83a16a',deep:'#286e89',shallow:'#62b6ae',seed:4.7}
};
export function shoreFactor(angle,seed){return 1+.028*Math.sin(angle*5+seed)+.018*Math.cos(angle*9-seed*2);}
export function terrainData(area,beachChoice=0,segments=96){
 const style=AREA_STYLE[area]||AREA_STYLE.bay,positions=[],colors=[],uvs=[],indices=[],rings=[0,.24,.50,.70,.79,.87,.96,1.016,1.065,1.13];
 const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const rgb=hex=>[1,3,5].map(i=>{const x=parseInt(hex.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
 const grass=rgb(style.grass),sand=rgb(area==='bay'&&beachChoice===1?'#e6b59b':style.sand),wet=rgb('#b29a70');
 for(let j=0;j<rings.length;j++)for(let i=0;i<segments;i++){
  const a=i/segments*Math.PI*2,r=rings[j],irregular=r<.96?1:1+(shoreFactor(a,style.seed)-1)*(r-.96)/.17;
  // All navigable points lie on the flat inner beach, even at the ellipse boundary.
  const x=Math.cos(a)*8.625*r*irregular,z=Math.sin(a)*5.625*r*irregular,y=r<=1.016?0:r===1.065?-.14:-.48;
  const edge=.78+.035*Math.sin(a*7+style.seed),t=Math.max(0,Math.min(1,(r-edge)/.12));
  const color=mix(mix(grass,sand,t),wet,r>1.016?(r-1.016)/.114:0);
  const shade=.91+.09*Math.sin(x*2.7+z*1.3)*Math.cos(z*2.9-x*.5)+.07*Math.sin(a*13+j*3);
  positions.push(x,y,z);uvs.push(x/2,z/2);colors.push(...color.map(v=>Math.max(0,Math.min(1,v*shade))));
  if(j<rings.length-1){const next=(i+1)%segments,a0=j*segments+i,b=j*segments+next,c=(j+1)*segments+i,d=(j+1)*segments+next;indices.push(a0,b,c,b,d,c);}
 }
 return {positions,colors,uvs,indices};
}
function coastalGeometry(T,area,beach){
 const d=terrainData(area,beach),g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(d.positions,3));g.setAttribute('color',new T.Float32BufferAttribute(d.colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(d.uvs,2));g.setIndex(d.indices);g.computeVertexNormals();return g;
}
export function createEnvironment(T,scene,surfaces){
 const terrainMat=new T.MeshStandardMaterial({vertexColors:true,map:surfaces.get('ground'),roughness:.96});
 const terrain=new T.Mesh(coastalGeometry(T,'bay',0),terrainMat);terrain.receiveShadow=true;scene.add(terrain);
 const waterMat=new T.ShaderMaterial({uniforms:{time:{value:0},seed:{value:.6},deep:{value:new T.Color('#087d9c')},shallow:{value:new T.Color('#46ccb9')},mist:{value:new T.Color('#b2dfe5')},perspective:{value:1}},
 vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}`,
 fragmentShader:`varying vec3 p;uniform float time,seed,perspective;uniform vec3 deep,shallow,mist;
 void main(){
 vec2 uv=vec2(p.x/8.625,p.z/5.625);float a=atan(uv.y,uv.x);
 float edge=length(uv)-(1.0+.028*sin(a*5.0+seed)+.018*cos(a*9.0-seed*2.0));
 float wave=sin(p.x*3.1+p.z*1.9+time*1.25)*.5+sin(p.z*4.3-p.x*2.1-time*.9)*.3+sin(p.x*7.7+p.z*5.3+time)*.2;
 float swell=sin(p.x*.9+p.z*1.4-time*.7);
 vec3 col=mix(shallow,deep,smoothstep(.04,.48,edge));
 float foam=(1.0-smoothstep(.008,.028,abs(edge-.085-sin(a*11.0+time*.6)*.008)))*.76;
 float ripple=smoothstep(.69,.94,wave)*(.055+.04*max(0.,swell));
 col=mix(col,vec3(.82,.97,.94),clamp(foam+ripple,0.,.9));
 col+=wave*.022;
 float dist=length(cameraPosition-p);col=mix(col,mist,smoothstep(13.,42.,dist)*perspective);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const water=new T.Mesh(new T.PlaneGeometry(100,100),waterMat);water.rotation.x=-Math.PI/2;water.position.y=-.19;scene.add(water);
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0}},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`varying vec3 dir;uniform float time;
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y);vec3 c=mix(vec3(.33,.66,.82),vec3(.045,.25,.58),pow(h,.48));
 float sun=max(0.,dot(d,normalize(vec3(-.5,.65,.36))));c+=vec3(.3,.23,.09)*pow(sun,18.);c=mix(c,vec3(1.,.96,.79),smoothstep(.998,.9996,sun));
 float cloud=sin(d.x*14.+d.z*5.+time*.015)+sin(d.z*18.-d.x*7.)*.6+sin(d.x*32.+d.z*27.)*.22;
 float opacity=smoothstep(.72,1.18,cloud)*smoothstep(.08,.27,h)*(1.-smoothstep(.55,.88,h))*.62;
 c=mix(c,vec3(.91,.97,.96),opacity);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(66,24,12),skyMat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 let signature='';
 return {update(area,p,phase,perspective,quality,camera){
  const beach=p.renovations.beach||0,key=area+':'+beach,style=AREA_STYLE[area]||AREA_STYLE.bay;
  if(key!==signature){terrain.geometry.dispose();terrain.geometry=coastalGeometry(T,area,beach);waterMat.uniforms.seed.value=style.seed;waterMat.uniforms.deep.value.set(style.deep);waterMat.uniforms.shallow.value.set(style.shallow);signature=key;}
  const t=qualityProfile(quality).ambientMotion?phase:0;waterMat.uniforms.time.value=t;waterMat.uniforms.perspective.value=perspective?1:0;skyMat.uniforms.time.value=t;sky.visible=perspective;sky.position.copy(camera.position);
 },dispose(){for(const m of [terrain,water,sky]){scene.remove(m);m.geometry.dispose();m.material.dispose();}}};
}
