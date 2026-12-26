// Original, lightweight procedural texture atlas; no paid or external art assets.
export function surfaceFor(s){
 if(s.shape==='box'&&s.sx>60)return 'water';
 if(s.shape==='disc'&&s.sx>14){if(s.y<-.25)return s.y<-.4?'shallow':'foam';return s.y<-.05?'sand':'grass';}
 if(s.shape==='roof')return 'roof';
 if(s.shape==='rock')return 'stone';
 if(s.shape==='box'&&['#f3d9a8','#f8e6c9','#e6c48f','#f4e3bf','#d3c09d'].includes(s.color))return 'plaster';
 if(s.shape==='trunk')return 'wood';
 if(s.shape==='box'&&['#a7794b','#bd9361','#cfa574','#a97b51','#bb9462','#a76d44','#b78348','#d5b17e','#8f603c','#a97c4c'].includes(s.color))return 'wood';
 return null;
}
export function createSurfaces(T){
 const textures=new Map();
 function make(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');let seed=7654;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  c.fillStyle=kind==='ground'?'#f0f0f0':'#dedede';c.fillRect(0,0,128,128);
  if(['grass','sand','ground'].includes(kind)){
   for(let i=0;i<6500;i++){const a=random(),x=random()*128,y=random()*128,g=Math.round(182+random()*73);c.fillStyle='rgba('+g+','+g+','+g+','+(kind==='grass'?.55:.35)+')';c.fillRect(x,y,a*2+.7,a*3+.6);}
   if(kind==='grass')for(let i=0;i<100;i++){const x=random()*128,y=random()*128;c.strokeStyle='#c2c2c288';c.beginPath();c.moveTo(x,y);c.lineTo(x+2,y-5);c.stroke();}
  }else if(kind==='stone'||kind==='plaster'){for(let i=0;i<2600;i++){const x=random()*128,y=random()*128,g=Math.round(191+random()*64);c.fillStyle='rgba('+g+','+g+','+g+',.28)';c.fillRect(x,y,1+random()*3,1+random()*2);}}else if(kind==='wood'||kind==='roof'){
   for(let i=0;i<8;i++){const x=i*16,g=202+Math.floor(random()*43);c.fillStyle='rgb('+g+','+g+','+g+')';c.fillRect(x,0,16,128);c.fillStyle='#9f9f9f';c.fillRect(x,0,1.1,128);for(let j=0;j<12;j++){c.strokeStyle='#ababab55';c.beginPath();c.moveTo(x+random()*16,0);c.bezierCurveTo(x+random()*16,45,x+random()*16,80,x+random()*16,128);c.stroke();}}
  }else{
   c.fillStyle=kind==='foam'?'#f2f2f2':'#dfdfdf';c.fillRect(0,0,128,128);
   for(let i=0;i<40;i++){const x=random()*128,y=random()*128;c.strokeStyle=kind==='foam'?'#ffffff99':'#ffffff65';c.lineWidth=.6+random()*1.5;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+8,y-3,x+14,y+3,x+25,y);c.stroke();}
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='water'?32:kind==='grass'?9:kind==='sand'?7:kind==='shallow'||kind==='foam'?6:1,kind==='water'?32:kind==='grass'?9:kind==='sand'?7:kind==='shallow'||kind==='foam'?6:1);t.anisotropy=4;return t;
 }
 return {get(kind){if(!kind)return null;if(!textures.has(kind))textures.set(kind,make(kind));return textures.get(kind);},animate(time){const t=textures.get('water');if(t)t.offset.set((time*.007)%1,(time*.004)%1);},dispose(){for(const t of textures.values())t.dispose();}};
}
