import {nodesFor} from '../core/economy.js';
import {worldPoint} from './projection.js';
// Original procedural models. Static scenery is batched by shape/material by the renderer.
export const PALETTES={
 bay:{sand:'#f7dca3',grass:'#78b76a',roof:'#de8252',path:'#d5b77f'},
 grove:{sand:'#e0d39d',grass:'#4d995d',roof:'#d39455',path:'#c6aa76'},
 lagoon:{sand:'#f4d8ac',grass:'#8abb74',roof:'#65aead',path:'#e5c597'},
 harbor:{sand:'#dbbc8f',grass:'#92b078',roof:'#557d9b',path:'#bca481'}
};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
export function buildWorld(area,progress,add){
 const p=PALETTES[area],r=progress.renovations,random=rng(29+area.length),e=progress.economy;
 const m=(shape,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>add({shape,color,x,y,z,sx,sy,sz,rx,ry,rz});
 const box=(color,x,y,z,w,h,d,ry=0)=>m('box',color,x,y,z,w,h,d,0,ry);
 const oval=(color,x,y,z,w,h,d)=>m('sphere',color,x,y,z,w,h,d);
 const disc=(color,x,y,z,w,h,d)=>m('disc',color,x,y,z,w,h,d);
 const stone=(x,z,s)=>{oval('#9a997e',x,s*.3,z,s,.55*s,s*.75);oval('#b5ad90',x-.09,s*.43,z+.04,s*.65,s*.29,s*.6);};
 function shadow(x,z,w,d){disc('#628e5b',x,.039,z,w,.012,d);}
 function palm(x,z,s=1){
  shadow(x+.18,z+.14,.7*s,.43*s);
  const height=1.8*s;
  for(let i=0;i<5;i++){const t=i/5;m('trunk',i%2?'#95693e':'#b1814c',x+.19*t*t*s,.18*s+height*t,z,.18*s,.42*s,.18*s,0,0,-.08*t);}
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a);
   m('leaf',j%3===0?'#84c35e':j%2?'#297e50':'#45a45f',x+.19*s+dx*.47*s,height+.1*s,z+dz*.47*s,1.04*s,.35*s,.43*s,0,-a,0);
  }
  for(let j=0;j<3;j++)oval('#9b6b37',x+.19*s+Math.cos(j*2.1)*.14*s,height-.12*s,z+Math.sin(j*2.1)*.14*s,.18*s,.23*s,.18*s);
 }
 function tree(x,z,fruit){
  shadow(x,z,.65,.5);m('trunk','#98734d',x,.65,z,.24,1.3,.24);
  for(let i=0;i<5;i++){const a=i*2.4;oval(i%2?'#4a9654':'#63af59',x+Math.cos(a)*.32,1.3+(i%3)*.17,z+Math.sin(a)*.34,.9,.95,.9);}
  for(let i=0;i<6;i++)oval(fruit,x+Math.cos(i)*.53,1.18+(i%2)*.35,z+Math.sin(i)*.46,.16,.23,.16);
 }
 function roof(x,z,w,d,color,height=.9){
  m('roof',color,x,height+.45,z,w+.28,.62,d+.28);
  box('#a76d44',x,height+.12,z+d*.52,w+.31,.09,.13);
 }
 function hut(x,z,w,d,color,wall='#f3d9a8'){
  shadow(x,z,w+.15,d+.2);
  box('#a7794b',x,.13,z,w+.2,.21,d+.2);
  box(wall,x,.64,z,w,.95,d);
  roof(x,z,w,d,color,1.08);
  box('#74533d',x,.48,z+d/2+.011,.28,.67,.035);
  for(const a of [-1,1]){box('#fff1cd',x+a*w*.31,.75,z+d/2+.016,.32,.33,.045);box('#477f89',x+a*w*.31,.75,z+d/2+.045,.24,.25,.04);box('#f2e7c6',x+a*w*.31,.75,z+d/2+.07,.04,.26,.04);}
  for(const a of [-1,1])box('#916a47',x+a*w*.47,.65,z+d/2+.035,.08,1.02,.08);
  box('#b18254',x,.08,z+d/2+.17,.52,.13,.26);
 }
 function booth(x,z,color){
  shadow(x,z,1.35,1.1);box('#bb9462',x,.15,z,1.35,.24,1.1);
  for(const a of [-1,1])for(const b of [-1,1])box('#a97b51',x+a*.54,.76,z+b*.42,.09,1.27,.09);
  box('#e6c48f',x,.5,z+.33,1.25,.58,.35);
  box('#95643f',x,.84,z+.34,1.37,.1,.43);
  for(let j=0;j<6;j++)box(j%2?'#fff3d3':color,x-.64+j*.255,1.47,z,.26,.15,1.24);
  for(let j=0;j<3;j++)box('#99714b',x-.35+j*.34,.97,z+.35,.2,.17,.19);
 }
 function path(a,b,w=.38){
  const A=worldPoint({x:a[0],y:a[1]}),B=worldPoint({x:b[0],y:b[1]});
  box(area==='grove'&&r['grove-path']===1?'#aa8051':p.path,(A.x+B.x)/2,.022,(A.z+B.z)/2,w,.035,Math.hypot(B.x-A.x,B.z-A.z),Math.atan2(B.x-A.x,B.z-A.z));
 }
 function dock(x,z,length=2.2,dark=false){
  for(let i=0;i<Math.round(length/.22);i++)box(dark?(i%2?'#8f603c':'#a97c4c'):(i%2?'#bd9361':'#cfa574'),x+i*.22,.08,z,.21,.15,.84);
  for(let i=0;i<Math.round(length/.55);i++)for(const d of [-.32,.32])box('#8a6443',x+i*.55,-.08,z+d,.13,.6,.13);
 }
 // Sea floor, shallow reef, sandy raised island and inset grass surface.
 box('#198dad',0,-.72,0,80,.2,80);
 disc('#26b9be',0,-.46,0,18.55,.18,12.65);
 disc('#7ce2d2',0,-.34,0,17.9,.12,11.9);
 disc(area==='bay'&&r.beach===1?'#efbda1':p.sand,0,-.19,0,17.25,.38,11.25);
 disc(p.grass,0,.001,-.32,14.4,.035,8.75);
 for(let i=0;i<64;i++){
  const a=random()*Math.PI*2,d=Math.sqrt(random()),x=Math.cos(a)*7*d,z=Math.sin(a)*4.1*d-.32;
  // Do not block interaction sites; grass and flowers are ground-level decorations.
  if(nodesFor(area).some(n=>{const v=worldPoint(n);return Math.hypot(v.x-x,v.z-z)<.85;}))continue;
  const s=.07+random()*.12;oval(i%4===0?'#e7d28d':'#58964f',x,.07,z,s*2,.15,s*2);
  if(i%5===0)oval(i%2?'#f3a5a2':'#f9d977',x,.17,z,.18,.12,.17);
 }
 for(const [x,z,s] of [[-6.1,-.8,.85],[5.9,-1.7,.9],[-3.4,-3.9,.8],[2.7,-4,.72],[-5.7,2.1,.64],[5.35,2.9,.65]])palm(x,z,s);
 for(let j=0;j<15;j++){const a=j*Math.PI*2/15;stone(Math.cos(a)*7.5,Math.sin(a)*4.9,.16+random()*.2);}
 if(area==='bay'){
  path([390,370],[405,287]);path([405,287],[390,110]);path([405,287],[520,390]);path([215,365],[635,350]);
  const v=worldPoint({x:485,y:190});hut(v.x,v.z,1.9,1.4,Object.hasOwn(r,'hut')?(r.hut?'#639aca':'#c99e52'):'#957754');
  if(Object.hasOwn(r,'dock'))dock(6.6,1.15,2.6,r.dock===1);else dock(6.6,1.15,.88,true);
  if(!Object.hasOwn(r,'beach'))for(let i=0;i<5;i++)m('trunk','#927046',-4.9+i*.65,.1,3.8+Math.sin(i)*.24,.16,.65,.16,Math.PI/2,0,i*.7);
  if(Object.hasOwn(r,'garden'))for(let i=0;i<9;i++){const x=-2.5+i*.53,z=-1.52+Math.sin(i)*.4;oval('#548b46',x,.18,z,.38,.35,.36);oval(r.garden?'#b98bd8':'#eb778d',x,.37,z,.3,.22,.3);}
 }else if(area==='grove'){
  path([390,370],[450,280],.56);path([450,280],[410,105],.48);path([200,185],[260,315]);path([260,315],[570,355]);
  disc('#67cbd0',3,-.001,-3.75,2.2,.09,1.15);
  for(let j=0;j<4;j++)stone(3.4+j*.27,-4.2,.45+j*.06);
  if(Object.hasOwn(r,'grove-lodge'))hut(-1.7,-2.4,1.65,1.2,r['grove-lodge']?'#ece2c6':'#bb9652');
 }else if(area==='lagoon'){
  path([230,340],[405,220]);path([405,220],[570,340]);path([405,220],[390,370]);
  disc('#58b5bd',0,.026,3,3.8,.06,1.3);disc('#8ee4da',0,.06,3,3.4,.02,1.03);
  e.hotel.rooms.forEach((room,i)=>hut(-3.1+i*2.05,-3.15,1.6,1.25,room.state==='dirty'?'#d89b6d':room.state==='occupied'?'#9b93bf':room.state==='cleaning'?'#80b7cc':'#6eb6a5','#f8e6c9'));
 }else{
  path([170,265],[350,150]);path([350,150],[555,265]);path([555,265],[410,385]);
  dock(-9.15,0,3.1);dock(4.0,0,4.7);
  for(let i=0;i<6;i++)box('#b78348',3.9+i*.22,.24,.47,.21,.32,.23);
 }
 for(const n of nodesFor(area)){
  const {x,z}=worldPoint(n);
  if(n.kind==='harvest'){
   if(n.item==='coconut')palm(x,z,1.03);
   else if(n.item==='wood'){for(let i=0;i<4;i++)m('trunk',i%2?'#927046':'#b48b52',x-.25+i*.16,.16+(i===3?.24:0),z+(i%2)*.24,.27,.87,.27,Math.PI/2,.27*i,0);}
   else tree(x,z,n.item==='mango'?'#f5b84f':'#c9e964');
  }else if(n.kind==='farm'){
   box('#a4734c',x,.1,z,1.55,.16,1.04);
   for(let j=0;j<3;j++){box('#73543b',x-.49+j*.48,.19,z,.15,.09,.95);for(let k=0;k<2;k++)oval('#70ae54',x-.49+j*.48,.25,z-.22+k*.45,.28,.25,.3);}
  }else if(n.kind==='fish'){
   dock(x-.7,z,1.6);box('#986a43',x-.38,.46,z,.07,.8,.08);m('trunk','#c99b65',x-.04,.8,z,.055,.85,.055,0,0,-1.1);
  }else if(n.kind==='smoke'){
   hut(x,z,1.35,1.05,'#b16e48');box('#80766c',x+.37,1.75,z-.26,.22,.82,.22);
  }else if(n.kind==='reception'||n.kind==='housekeeping'||n.kind==='hotel-upgrade'||n.kind==='harbor-upgrade'){
   hut(x,z,1.5,1.16,n.kind==='reception'?'#62b6b3':p.roof);
  }else{
   const colors={craft:'#42a9a0',sell:Object.hasOwn(r,'cafe')?(r.cafe?'#e9ad53':'#45bfaf'):'#e28b54',recipe:r['grove-kitchen']?'#5eadd1':'#e4a451',staff:'#ab8fb6',cargo:'#698f9e',upgrade:'#83a3ae'};
   booth(x,z,colors[n.kind]||p.roof);
  }
 }
}
export function worldSignature(area,p){
 return JSON.stringify([area,p.renovations,area==='lagoon'?p.economy.hotel.rooms.map(r=>r.state):null]);
}
