import {nodesFor} from '../core/economy.js?v=0.0.14.0';
import {worldPoint} from './projection.js?v=0.0.14.0';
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
 const stone=(x,z,s)=>{m('rock','#a09e83',x,s*.25,z,s,.68*s,s*.85,0,x*.7,0);};
 function shadow(x,z,w,d){disc('#628e5b',x,.039,z,w,.012,d);}
 function palm(x,z,s=1){
  shadow(x+.18,z+.14,.7*s,.43*s);
  const height=1.8*s;
  for(let i=0;i<8;i++){const t=i/8;m('trunk',i%2?'#a48151':'#b6935c',x+.23*t*t*s,.12*s+height*t,z,(.23-.05*t)*s,.26*s,(.23-.05*t)*s,0,0,-.10*t);if(i%2===0)m('trunk','#8d6a43',x+.23*t*t*s,.23*s+height*t,z,.21*s,.022*s,.21*s,0,0,-.10*t);}
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a);
   m('frond',j%3===0?'#8fbd50':j%2?'#367a43':'#55964a',x+.23*s+dx*.52*s,height+.1*s,z+dz*.52*s,1.45*s,.68*s,.72*s,0,-a,0);
   if(j%2===0)m('frond','#70a84a',x+.23*s+dx*.31*s,height+.24*s,z+dz*.31*s,.92*s,.62*s,.52*s,0,-a+.25,.25);
  }
  for(let j=0;j<3;j++)oval('#9b6b37',x+.19*s+Math.cos(j*2.1)*.14*s,height-.12*s,z+Math.sin(j*2.1)*.14*s,.18*s,.23*s,.18*s);
 }
 function tree(x,z,fruit){
  shadow(x,z,.65,.5);m('trunk','#98734d',x,.65,z,.24,1.3,.24);
  for(let i=0;i<9;i++){const a=i*2.4;const size=.57+(i%3)*.13;m('rock',i%3===0?'#78ad4b':i%2?'#387d41':'#559849',x+Math.cos(a)*.33,1.23+(i%4)*.20,z+Math.sin(a)*.36,size,size*.94,size,0,a,.13);}
  for(let i=0;i<6;i++)oval(fruit,x+Math.cos(i)*.53,1.18+(i%2)*.35,z+Math.sin(i)*.46,.16,.23,.16);
 }
 function roof(x,z,w,d,color,height=.9){
  m('roof',color,x,height+.45,z,w+.28,.62,d+.28);
  box('#a76d44',x,height+.12,z+d*.52,w+.31,.09,.13);
  box('#a76d44',x,height+.12,z-d*.52,w+.31,.09,.13);
  // Raised ridge and subtle roofing bars along the slopes.
  box(color,x,height+.79,z,.085,.075,d+.33);
  for(let i=1;i<=3;i++)for(const a of [-1,1]){
   const f=i/4;box(color,x+a*(w+.28)*.5*f,height+.76-.62*f,z,.04,.055,d+.29);
  }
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
  for(let j=0;j<4;j++)box('#d5b17e',x-w*.44+j*w*.29,.14,z+d*.59,w*.25,.07,.29);
  for(const a of [-1,1]){
   box('#a7794b',x+a*w*.49,.34,z+d*.58,.07,.40,.07);
   box('#a7794b',x+a*w*.38,.48,z+d*.64,w*.23,.065,.055);
   // Shutters, sill, flower planter.
   box('#b68555',x+a*w*.31,.53,z+d*.52+.06,.39,.11,.13);
   for(let i=0;i<3;i++)oval('#69a45c',x+a*w*.31-.12+i*.12,.63,z+d*.52+.09,.15,.13,.14);
  }
  box('#d7ba87',x,.31,z-d*.505,w*.90,.07,.05);
  box('#d7ba87',x,.58,z-d*.505,w*.9,.05,.05);
  for(const a of [-1,1])box('#936f4d',x+a*w*.5,.70,z,.035,.68,.09);
 }
 function booth(x,z,color,kind='sell'){
  shadow(x,z,1.35,1.1);box('#bb9462',x,.15,z,1.35,.24,1.1);
  for(const a of [-1,1])for(const b of [-1,1])box('#a97b51',x+a*.54,.76,z+b*.42,.09,1.27,.09);
  box('#e6c48f',x,.5,z+.33,1.25,.58,.35);
  box('#95643f',x,.84,z+.34,1.37,.1,.43);
  for(let j=0;j<6;j++){const c=j%2?'#fff3d3':color;box(c,x-.64+j*.255,1.47,z,.26,.10,1.24);m('box',c,x-.64+j*.255,1.38,z+.64,.26,.19,.075,-.12,0,0);}
  for(const a of [-1,1])box('#775939',x+a*.65,.22,z,.07,.07,1.12);
  for(let j=0;j<5;j++)box('#b8915d',x-.5+j*.25,.41,z+.525,.025,.42,.025);
  box('#f4e3bf',x,1.28,z+.50,.68,.19,.08);
  box(color,x,1.28,z+.55,.60,.13,.025);
  for(let i=0;i<4;i++)box('#fff1cd',x-.21+i*.14,1.28,z+.568,.09,.024,.016);

  if(kind==='craft'||kind==='recipe'){
   for(let j=0;j<3;j++){const a=x-.37+j*.34;box('#6f8d86',a,.93,z+.35,.18,.10,.20);m('trunk',j===1?'#e4b85c':'#a0d4c7',a,1.08,z+.35,.14,.24,.14);box('#e9e3cb',a,1.22,z+.35,.16,.045,.16);}
   box('#a2b9ae',x-.25,1.0,z-.30,.25,.29,.26);box('#6d8d91',x-.25,1.18,z-.30,.29,.06,.29);
  }else if(kind==='cargo'||kind==='upgrade'||kind==='staff'){
   for(let j=0;j<2;j++){box('#a77b46',x-.34+j*.34,.98,z+.35,.28,.24,.26);box('#d7ba87',x-.34+j*.34,1.11,z+.35,.30,.05,.27);}
   m('trunk','#8ca5a6',x+.40,1.0,z+.31,.09,.30,.09,0,0,.4);
  }else for(let j=0;j<3;j++){box('#99714b',x-.35+j*.34,.97,z+.35,.25,.13,.23);for(let k=0;k<3;k++)oval(j%2?'#eabe52':'#91b44d',x-.43+j*.34+k*.08,1.075,z+.35,.095,.105,.10);}

  box('#d8b484',x,.63,z-.43,1.17,.08,.28);
  box('#b29165',x-.54,.55,z-.15,.08,.06,.65);
  box('#b29165',x+.54,.55,z-.15,.08,.06,.65);
  box(color,x,.6,z+.515,.62,.20,.035);
  for(let j=0;j<3;j++)box('#fff1cd',x-.15+j*.15,.6,z+.54,.095,.025,.02);
 }
 function path(a,b,w=.38){
  const A=worldPoint({x:a[0],y:a[1]}),B=worldPoint({x:b[0],y:b[1]});
  box(area==='grove'&&r['grove-path']===1?'#aa8051':p.path,(A.x+B.x)/2,.022,(A.z+B.z)/2,w,.035,Math.hypot(B.x-A.x,B.z-A.z),Math.atan2(B.x-A.x,B.z-A.z));
 }
 function dock(x,z,length=2.2,dark=false){
  for(let i=0;i<Math.round(length/.22);i++)box(dark?(i%2?'#8f603c':'#a97c4c'):(i%2?'#bd9361':'#cfa574'),x+i*.22,.08,z,.21,.15,.84);
  for(let i=0;i<Math.round(length/.55);i++)for(const d of [-.32,.32])box('#8a6443',x+i*.55,-.08,z+d,.13,.6,.13);
 }
 function umbrella(x,z,color){
  m('trunk','#b5946c',x,.73,z,.055,1.45,.055);m('roof',color,x,1.35,z,.88,.24,.88,0,Math.PI/2);
  m('roof',color,x,1.35,z,.88,.24,.88);disc('#b69567',x,.28,z,.49,.055,.49);
 }
 function lounger(x,z,color){
  for(const a of [-1,1])box('#ad8053',x+a*.17,.1,z,.055,.2,.72);
  box(color,x,.21,z,.38,.07,.65);m('box',color,x,.35,z-.26,.38,.075,.32,-.58,0,0);
 }
 function crate(x,z,s=.26){box('#b78348',x,s*.5,z,s,s,s);for(const a of [-1,1])box('#875e3b',x+a*s*.36,s*.5,z+s*.51,s*.10,s*.88,.028);}
 // Coastal mesh and ocean are emitted by the environment renderer.
 // Remote silhouettes provide horizon depth, outside the playable ellipse.
 for(const [x,z,w,d] of [[-18,-20,8,4.2],[15,-24,11,5.4],[24,4,7,3.8],[-22,16,9,5]]){
  disc('#b8c5a0',x,-.34,z,w,.16,d);disc('#81ac80',x,-.20,z,w*.85,.19,d*.75);
  oval('#7da888',x,.26,z,w*.73,1.35,d*.72);oval('#89b38b',x+w*.15,.38,z-.3,w*.43,1.75,d*.52);
 }

 for(let i=0;i<106;i++){
  const a=random()*Math.PI*2,d=Math.sqrt(random()),x=Math.cos(a)*7*d,z=Math.sin(a)*4.1*d-.32;
  // Do not block interaction sites; grass and flowers are ground-level decorations.
  if(nodesFor(area).some(n=>{const v=worldPoint(n);return Math.hypot(v.x-x,v.z-z)<.85;}))continue;
  const s=.07+random()*.12;if(i%4===0)stone(x,z,s*1.3);else if(i%3===0)oval('#6a9850',x,.06,z,s*2,.12,s*2);
  if(i%5===0)oval(i%2?'#f3a5a2':'#f9d977',x,.17,z,.18,.12,.17);
  if(i%2===0)for(let k=0;k<3;k++)m('leaf',k%2?'#498b48':'#82ae55',x+(k-1)*.07,.08,z,.26,.55,.09,0,k*2,.9+k*.25);
 }
 for(const [x,z,s] of [[-6.1,-.8,.85],[5.9,-1.7,.9],[-3.4,-3.9,.8],[2.7,-4,.72],[-5.7,2.1,.64],[5.35,2.9,.65]])palm(x,z,s);
 for(let j=0;j<15;j++){const a=j*Math.PI*2/15;stone(Math.cos(a)*7.5,Math.sin(a)*4.9,.16+random()*.2);}
 if(area==='bay'){
  path([390,370],[405,287]);path([405,287],[390,110]);path([405,287],[520,390]);path([215,365],[635,350]);
  const v=worldPoint({x:485,y:190});
  if(Object.hasOwn(r,'hut'))hut(v.x,v.z,1.9,1.4,r.hut?'#639aca':'#c99e52');
  else {shadow(v.x,v.z,2.1,1.65);box('#8e7556',v.x,.12,v.z,2.0,.22,1.55);
   box('#a49070',v.x,.55,v.z-.57,1.9,.85,.25);
   box('#ad9775',v.x-.83,.48,v.z,.23,.7,1.15);
   box('#857256',v.x+.82,.31,v.z,.22,.38,1.15);
   for(let j=0;j<5;j++)m('box',j%2?'#8f7354':'#ac956e',v.x-.65+j*.30,.22,v.z+.23,.23,.14,.95,0,.2*j,.12*j);
   m('box','#92704d',v.x-.35,.77,v.z-.24,1.55,.16,.72,0,0,-.35);
   for(const a of [-1,1])box('#735d44',v.x+a*.75,.65,v.z-.5,.10,1.05,.10);
  }
  if(Object.hasOwn(r,'dock')){dock(6.6,1.15,2.6,r.dock===1);for(let i=0;i<5;i++)for(const dz of [-.38,.38]){box('#967249',6.6+i*.55,.35,1.15+dz,.09,.62,.09);if(i<4)box('#e4c28a',6.875+i*.55,.49,1.15+dz,.56,.07,.07);}}
  else {dock(6.6,1.15,.88,true);for(let i=0;i<3;i++)m('box','#917358',7.6+i*.37,-.11,1.15+Math.sin(i)*.14,.20,.12,.76,.28,i*.42,.23);}

  if(!Object.hasOwn(r,'beach')){for(let i=0;i<5;i++){m('trunk','#927046',-4.9+i*.65,.1,3.8+Math.sin(i)*.24,.16,.65,.16,Math.PI/2,0,i*.7);m('box',i%2?'#777f76':'#b8a483',-4.9+i*.61,.065,3.4+Math.sin(i)*.2,.23,.09,.19,0,i*.98);}}
  else {for(let i=0;i<5;i++)oval('#fff0c8',-4.8+i*.55,.065,3.82+Math.sin(i)*.2,.13,.06,.11);}

  if(Object.hasOwn(r,'cafe')){umbrella(2.0,3.8,'#e6a650');lounger(2.65,3.62,'#f3db9c');}
  if(Object.hasOwn(r,'garden'))for(let i=0;i<9;i++){const x=-2.5+i*.53,z=-1.52+Math.sin(i)*.4;oval('#548b46',x,.18,z,.38,.35,.36);oval(r.garden?'#b98bd8':'#eb778d',x,.37,z,.3,.22,.3);}
 }else if(area==='grove'){
  if(Object.hasOwn(r,'grove-path')){path([390,370],[450,280],.56);path([450,280],[410,105],.48);}else{for(let i=0;i<7;i++)stone(-.2+Math.sin(i)*.3,2.6-i*.65,.24);}path([200,185],[260,315]);path([260,315],[570,355]);
  disc('#67cbd0',3,-.001,-3.75,2.2,.09,1.15);
  for(let j=0;j<5;j++)m('rock',j%2?'#7d8c74':'#9b9d82',2.45+j*.36,.33+(j%3)*.20,-4.45, .8,.82+(j%3)*.25,.72,0,j*.63,0);
  m('box','#bcebe0',3.2,.52,-4.16,.33,1.02,.08,0,0,.04);
  for(let i=0;i<5;i++)oval('#e2f5dd',2.9+i*.12,.07,-3.93,.17,.035,.18);

  if(Object.hasOwn(r,'grove-lodge'))hut(-1.7,-2.4,1.65,1.2,r['grove-lodge']?'#ece2c6':'#bb9652');
 }else if(area==='lagoon'){
  path([230,340],[405,220]);path([405,220],[570,340]);path([405,220],[390,370]);
  disc('#58b5bd',0,.026,3,3.8,.06,1.3);disc('#8ee4da',0,.06,3,3.4,.02,1.03);
  umbrella(-2.2,3.2,'#eeaa73');umbrella(2.1,3.15,'#76b5c5');lounger(-1.6,3.1,'#eee1b9');lounger(1.55,3.2,'#eee1b9');
  e.hotel.rooms.forEach((room,i)=>hut(-3.1+i*2.05,-3.15,1.6,1.25,room.state==='dirty'?'#d89b6d':room.state==='occupied'?'#9b93bf':room.state==='cleaning'?'#80b7cc':'#6eb6a5','#f8e6c9'));
 }else{
  path([170,265],[350,150]);path([350,150],[555,265]);path([555,265],[410,385]);
  dock(-9.15,0,3.1);dock(4.0,0,4.7);
  for(let i=0;i<6;i++)crate(3.9+i*.30,.47,.27);
  for(let i=0;i<3;i++)crate(4.5+i*.32,1.1,.29);
 }
 for(const n of nodesFor(area)){
  const {x,z}=worldPoint(n);
  if(n.kind==='harvest'){
   if(n.item==='coconut')palm(x,z,1.03);
   else if(n.item==='wood'){for(let i=0;i<4;i++)m('trunk',i%2?'#927046':'#b48b52',x-.25+i*.16,.16+(i===3?.24:0),z+(i%2)*.24,.27,.87,.27,Math.PI/2,.27*i,0);}
   else tree(x,z,n.item==='mango'?'#f5b84f':'#c9e964');
  }else if(n.kind==='farm'){
   box('#a4734c',x,.1,z,1.55,.16,1.04);
   const until=e.resort.plots[n.id],stage=until===undefined?'empty':until<=e.resort.clock?'ripe':'growing';
   for(let j=0;j<3;j++){
    box('#73543b',x-.49+j*.48,.19,z,.15,.09,.95);
    if(stage!=='empty')for(let k=0;k<2;k++){const a=x-.49+j*.48,b=z-.22+k*.45,s=stage==='ripe'?.30:.14;oval('#70ae54',a,.20+s*.4,b,s,s,s);if(stage==='ripe')oval(n.id.includes('lime')?'#c5e360':n.id.includes('mango')?'#f3b84f':'#a47b46',a+.06,.34,b+.03,.12,.13,.13);}
   }
  }else if(n.kind==='fish'){
   dock(x-.7,z,1.6);box('#986a43',x-.38,.46,z,.07,.8,.08);m('trunk','#c99b65',x-.04,.8,z,.055,.85,.055,0,0,-1.1);
  }else if(n.kind==='smoke'){
   hut(x,z,1.35,1.05,'#b16e48');box('#80766c',x+.37,1.75,z-.26,.22,.82,.22);
  }else if(n.kind==='reception'||n.kind==='housekeeping'||n.kind==='hotel-upgrade'||n.kind==='harbor-upgrade'){
   hut(x,z,1.5,1.16,n.kind==='reception'?'#62b6b3':p.roof);
  }else{
   const colors={craft:'#42a9a0',sell:Object.hasOwn(r,'cafe')?(r.cafe?'#e9ad53':'#45bfaf'):'#e28b54',recipe:r['grove-kitchen']?'#5eadd1':'#e4a451',staff:'#ab8fb6',cargo:'#698f9e',upgrade:'#83a3ae'};
   booth(x,z,colors[n.kind]||p.roof,n.kind);
  }
 }
}
export function worldSignature(area,p){
 const e=p.economy;const plots=nodesFor(area).filter(n=>n.kind==='farm').map(n=>{const t=e.resort.plots[n.id];return t===undefined?0:t<=e.resort.clock?2:1;});
 return JSON.stringify([area,p.renovations,area==='lagoon'?e.hotel.rooms.map(r=>r.state):null,plots]);
}
