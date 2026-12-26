import {mapFrame,screenToMap} from './projection.js?v=0.0.12.0';
import {nextSite} from '../core/renovation-sites.js?v=0.0.12.0';
// Original top-down canvas scene, independent of the Three.js overview.
import {FARM_ITEMS} from '../core/resort.js?v=0.0.12.0';
import {nodesFor,COOLDOWN} from '../core/economy.js?v=0.0.12.0';
export function createScene(canvas){
 const ctx=canvas.getContext('2d');const W=800,H=530;let frame={scale:1,x:0,y:0};
 function resize(){const dpr=Math.min(devicePixelRatio||1,2),rect=canvas.getBoundingClientRect();const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}frame=mapFrame(w,h);}
 function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
 function rect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
 function line(points,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
 function text(s,x,y,size,color='#fff9dc'){ctx.font='700 '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function palm(x,y){ellipse(x+7,y+11,31,10,'#25554a55');line([[x,y],[x-3,y-26],[x+5,y-48]],'#92633e',12);line([[x-2,y-8],[x-4,y-24],[x+3,y-43]],'#c28d50',4);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ctx.save();ctx.translate(x+5,y-48);ctx.rotate(a);ellipse(19,0,23,9,i%2?'#379b58':'#6cbf64');ctx.restore();}ellipse(x+6,y-45,6,6,'#a16a38');}
 function bush(x,y){ellipse(x,y+5,28,13,'#226e4655');for(let i=0;i<5;i++){const a=i*2.4;ellipse(x+Math.cos(a)*12,y+Math.sin(a)*8,15,12,i%2?'#408b4c':'#5eac53');ellipse(x+Math.cos(a)*15,y+Math.sin(a)*9,5,5,'#c9e74c');}}
 function booth(x,y,color,renovated){ellipse(x,y+9,50,12,'#275e5055');rect(x-43,y-35,86,45,8,renovated?'#dca968':'#978168');rect(x-51,y-47,102,24,7,color);for(let i=0;i<5;i++)rect(x-49+i*20,y-45,10,20,2,'#fff0c480');rect(x-31,y-13,62,11,3,'#65472f');}
 function label(n,active){const y=n.y+25;ctx.font='700 18px system-ui';const width=ctx.measureText(n.label).width+18;rect(n.x-width/2,y-17,width,24,8,active?'#0c4d48':'#10383bd9');text(n.label,n.x,y+1,18);}
 function person(x,y,color,phase=0){
  ellipse(x,y+7,11,5,'#164f4390');const stride=Math.sin(phase)*4;
  line([[x-4,y-4],[x-5+stride,y+5]],'#30465c',5);line([[x+4,y-4],[x+5-stride,y+5]],'#30465c',5);
  rect(x-9,y-22,18,19,6,color);ellipse(x,y-27,9,10,'#c98e6b');ellipse(x,y-32,10,5,'#674c39');
 }
 function draw(progress,position,target,active,now,fraction=0,area='bay'){
  resize();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#168da2';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.setTransform(frame.scale,0,0,frame.scale,frame.x,frame.y);
  const sea=ctx.createLinearGradient(0,0,W,H);sea.addColorStop(0,'#1dbfc3');sea.addColorStop(1,'#167f9d');ctx.fillStyle=sea;ctx.fillRect(0,0,W,H);
  for(let i=0;i<12;i++){const x=(i*83+(progress.settings.reducedMotion?0:now/150))%W,y=(i*79)%H;line([[x,y],[x+16,y-3],[x+31,y]],'#d4fff344',3);}
  ellipse(400,266,377,249,'#73dfd0');ellipse(400,266,345,225,progress.renovations.beach===1?'#efba9c':'#f0d39a');ellipse(400,239,286,179,'#78b96a');ellipse(395,250,258,150,'#8dc77b');
  if(area==='harbor'){
   ellipse(400,248,283,175,'#c5c58d');ellipse(400,254,248,145,'#e5cda0');
   line([[170,265],[350,150],[555,265],[410,385]],'#b69b75',20);
   for(const [x,y] of [[115,180],[700,250],[305,85],[510,85],[165,410],[660,150]])palm(x,y);
   for(const [x,y,w] of [[65,252,120],[550,252,210]]){
    rect(x,y,w,42,3,'#9b7955');for(let j=0;j<w/12;j++)line([[x+j*12,y],[x+j*12,y+42]],'#654a32',2);
   }
   const h=progress.economy.harbor,clock=progress.economy.resort.clock;
   for(const b of h.boats){
    const moving=b.job!==null&&b.until>clock;const f=moving?Math.max(0,Math.min(1,(b.until-clock)/32)):0;
    const x=moving?775-60*Math.sin(f*Math.PI):660,y=310+(b.id-1)*52+(moving?25*Math.sin(f*Math.PI):0);
    ellipse(x,y,45,19,'#2c6570');rect(x-34,y-12,68,24,10,'#b67748');rect(x-20,y-25,30,22,4,'#f9e3ac');rect(x-16,y-22,22,9,3,'#4289a3');for(let j=0;j<2;j++)rect(x+13+j*10,y-8,9,15,2,'#d7ad71');text(moving?'Na mori':b.job!==null?'Platba':'Loď '+b.id,x,y+30,14,'#153f3d');
   }
  }else if(area==='lagoon'){
   ellipse(400,248,283,175,'#a2c385');ellipse(400,252,239,142,'#e8d2a0');
   line([[390,370],[405,220],[570,340]],'#d7b87f',20);line([[230,340],[405,220]],'#d7b87f',18);
   for(const [x,y] of [[115,255],[700,250],[305,85],[510,85],[165,260],[660,200]])palm(x,y);
   ellipse(400,388,75,27,'#46b7c8');ellipse(400,386,64,20,'#76d7d4');
   const h=progress.economy.hotel,clock=progress.economy.resort.clock;
   h.rooms.forEach((room,i)=>{
    const x=275+i*88,y=143;const ready=room.state==='occupied'&&room.until<=clock;const color=room.state==='clean'?'#86c77b':room.state==='dirty'?'#e09565':room.state==='cleaning'?'#6da9d1':'#c6a1cb';
    booth(x,y,color,true);text('Izba '+room.id,x,y+25,15,'#17464b');text(ready?'Odchod':room.state==='clean'?'Voľná':room.state==='dirty'?'Upratať':room.state==='cleaning'?'Čistenie':Math.max(0,room.until-clock)+' s',x,y+43,13,'#17464b');
   });
   for(let i=0;i<h.queue.length;i++)person(465+i*26,250+i*5,['#f0a36f','#8ab7d4','#a8cc7b'][i]);
  }else if(area==='grove'){
   ellipse(400,240,290,178,'#3f8856');ellipse(400,255,255,150,'#6db165');const r=progress.renovations;
   line([[390,370],[450,280],[410,105]],r['grove-path']===1?'#bb8e56':'#d6c6a9',22);line([[200,185],[260,315],[450,280],[570,355]],'#d6c6a9',17);
   for(const [x,y] of [[115,255],[700,250],[305,85],[510,85],[165,260],[660,200]])palm(x,y);
   ellipse(520,115,55,26,'#64d6c3');line([[530,85],[525,100],[520,115]],'#dcfff8',13);
   if(Object.hasOwn(r,'grove-lodge'))booth(330,170,r['grove-lodge']?'#ece7d9':'#b99051',true);
  }else{
  line([[390,372],[405,287],[390,110]],'#e4cb92',21);line([[405,287],[520,390]],'#e4cb92',21);line([[215,365],[405,287],[635,350]],'#e4cb92',17);
  for(const [x,y] of [[115,255],[700,250],[305,85],[510,85],[165,260],[660,200]])palm(x,y);
  const r=progress.renovations;booth(485,190,Object.hasOwn(r,'hut')?(r.hut?'#5c9ddd':'#bda458'):'#9a826a',Object.hasOwn(r,'hut'));
  if(Object.hasOwn(r,'dock')){rect(691,289,90,35,3,r.dock?'#966b42':'#c3a16d');for(let i=0;i<8;i++)line([[695+i*11,289],[695+i*11,324]],'#624e38',2);}
  if(Object.hasOwn(r,'garden'))for(let i=0;i<9;i++)ellipse(295+i*23,205+Math.sin(i)*17,7,7,r.garden?'#b885d5':'#e86d89');
  }
  const r=progress.renovations;
  for(const n of nodesFor(area)){
   const selected=active?.id===n.id;if(selected){ellipse(n.x,n.y,39,22,'#fff4b797');ellipse(n.x,n.y,32,17,'#85c879');}
   if(n.item==='coconut')palm(n.x,n.y);
   else if(n.item==='mango'){line([[n.x,n.y],[n.x,n.y-34]],'#956a44',12);ellipse(n.x,n.y-36,36,26,'#469655');for(let j=0;j<5;j++)ellipse(n.x-22+j*11,n.y-30+Math.sin(j)*10,6,9,'#f3b34d');}
   else if(n.item==='lime')bush(n.x,n.y-7);
   else if(n.item==='wood'){for(let i=0;i<3;i++){rect(n.x-32+i*8,n.y-28+i*8,50,13,6,'#947048');ellipse(n.x+17+i*8,n.y-21+i*8,7,7,'#d7ad71');}}
   else if(n.kind==='recipe')booth(n.x,n.y,r['grove-kitchen']===1?'#4b9ccd':'#e19a50',true);
   else if(n.kind==='craft')booth(n.x,n.y,'#45aaa0',true);
   else if(n.kind==='sell'){booth(n.x,n.y,Object.hasOwn(r,'cafe')?(r.cafe?'#e4a449':'#38b8ac'):'#e78f56',true);}
   else if(n.kind==='farm'){
    rect(n.x-32,n.y-24,64,43,9,'#a16c43');for(let j=0;j<3;j++)line([[n.x-25,n.y-15+j*12],[n.x+25,n.y-15+j*12]],'#674936',3);
    const ready=progress.economy.resort.plots[n.id];if(ready!==undefined){const mature=ready<=progress.economy.resort.clock;for(let j=0;j<6;j++){const x=n.x-22+(j%3)*22,y=n.y-10+Math.floor(j/3)*17;ellipse(x,y,mature?9:5,mature?7:4,'#529e4e');if(mature)ellipse(x+3,y-3,4,4,FARM_ITEMS[n.id]==='lime'?'#d7e854':'#b77a48');}}
   }
   else if(n.kind==='fish'){ellipse(n.x,n.y-9,28,12,'#50a9b5');line([[n.x-25,n.y-2],[n.x+22,n.y-16]],'#845c3c',4);ellipse(n.x+21,n.y-18,5,5,'#ffb651');}
   else if(n.kind==='smoke'){booth(n.x,n.y,'#a76a48',true);rect(n.x+23,n.y-66,12,25,3,'#6e6760');if(progress.economy.harbor.smokeUntil!==null)for(let j=0;j<3;j++)ellipse(n.x+30+j*5,n.y-72-j*7,8,7,'#eee0ccaa');}
   else if(n.kind==='cargo'){booth(n.x,n.y,'#5aa3a3',true);person(n.x-32,n.y-2,'#70b5ad');for(let j=0;j<3;j++)rect(n.x+20+j*12,n.y-5,13,13,2,'#aa784b');}
   else if(n.kind==='harbor-upgrade'){booth(n.x,n.y,'#547d9e',true);}
   else if(n.kind==='reception'){booth(n.x,n.y,'#6fb9bc',true);person(n.x-32,n.y-2,'#92a8d7');}
   else if(n.kind==='housekeeping'){booth(n.x,n.y,'#a2bb91',true);}
   else if(n.kind==='hotel-upgrade'){booth(n.x,n.y,'#b7a08a',true);}
   else if(n.kind==='staff'){booth(n.x,n.y,'#9b789d',true);}
   else {booth(n.x,n.y,'#7197ae',true);}
   if(n.kind==='harvest'&&now-(progress.economy.harvested[n.id]??-COOLDOWN)<COOLDOWN)ellipse(n.x,n.y-55,7,7,'#ffd77c');
   label(n,selected);
  }
  if(area==='bay'){
  const resort=progress.economy.resort,clock=resort.clock+(progress.settings.reducedMotion?0:fraction);
  const pier={x:690,y:310},colors=['#f1ba6d','#f08c83','#85b9da','#a7d18a'];
  resort.queue.forEach((g,i)=>{
   const end={x:565+i*24,y:415-i*4},t=g.ready===g.arrived?1:Math.max(0,Math.min(1,(clock-g.arrived)/(g.ready-g.arrived)));
   const x=pier.x+(end.x-pier.x)*t,y=pier.y+(end.y-pier.y)*t;person(x,y,colors[g.id%colors.length],t<1?clock*8:0);
   if(t>=1){ellipse(x,y-48,11,10,'#fff6d8');text(({juice:'🍹',lime:'🍋',coconut:'🥥',salad:'🥗',smoothie:'🥤'}[g.item]||'?'),x,y-44,13,'#153f3d');}
  });
  for(const g of resort.departures){const t=Math.max(0,Math.min(1,(clock-g.at)/6));person(565+(pier.x-565)*t,415+(pier.y-415)*t,colors[g.id%colors.length],clock*8);}
  if(resort.staff.includes('cook'))person(430,265,'#fff2c4');
  if(resort.staff.includes('vendor'))person(500,370,'#54c5b0');
  }
  const site=nextSite(progress,area);if(site){ellipse(site.x,site.y,17,10,'#e9c76b');text('🔨',site.x,site.y-13,18,'#fff5ce');}
  if(target){ctx.strokeStyle='#fff9cf';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(target.x,target.y,12,6,0,0,Math.PI*2);ctx.stroke();}
  const {x,y}=position;ellipse(x,y+9,15,7,'#154b44aa');line([[x-6,y-5],[x-7,y+7]],'#28495c',7);line([[x+6,y-5],[x+7,y+7]],'#28495c',7);rect(x-12,y-28,24,25,8,'#ffb651');line([[x-11,y-22],[x-17,y-8]],'#d7a47b',5);line([[x+11,y-22],[x+17,y-8]],'#d7a47b',5);ellipse(x,y-35,12,12,'#d8a57e');ellipse(x,y-40,13,7,'#523d31');rect(x-14,y-45,28,5,2,'#f3d996');
 }
 return {draw,point(event){const r=canvas.getBoundingClientRect();return screenToMap({x:event.clientX-r.left,y:event.clientY-r.top},mapFrame(r.width,r.height));}};
}
