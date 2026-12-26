import {STAY_TIME,CLEAN_TIME} from '../core/hotel.js?v=0.0.13.0';
export const ACTOR_LIMIT=16;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const ACTION_DURATION=1.1;
export const ACTIONS={renovation:'build',harvest:'reach',farm:'dig',craft:'mix',recipe:'mix',sell:'serve',staff:'wave',upgrade:'carry',reception:'wave',housekeeping:'sweep','hotel-upgrade':'carry',fish:'cast',smoke:'mix',cargo:'carry','harbor-upgrade':'carry'};
export function actionFor(kind,area,now){return {kind:ACTIONS[kind]||'wave',area,at:now};}
export function actionAnimation(event,area,now,reduced=false){
 if(!event||event.area!==area||reduced)return null;
 const t=(now-event.at)/1000;if(t<0||t>=ACTION_DURATION)return null;
 return {kind:event.kind,t:t/ACTION_DURATION};
}
// Length-weighted path interpolation. Visual routes never change validated player/economy data.
export function route(points,t){
 t=clamp(t);const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0);let left=t*total;
 for(let i=0;i<lengths.length;i++){const len=lengths[i];if(left<=len||i===lengths.length-1){const a=points[i],b=points[i+1],f=len?clamp(left/len):0;return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,heading:Math.atan2(b[0]-a[0],b[1]-a[1])};}left-=len;}
 return {x:points[0][0],y:points[0][1],heading:0};
}
const pier=[690,310],market=[565,415];
export function actorsForArea(progress,area,fraction=0){
 const e=progress.economy,r=e.resort,clock=r.clock+(progress.settings.reducedMotion?0:clamp(fraction)),actors=[];
 const put=(id,role,p,mode='idle',extra={})=>actors.push({id,role,...p,mode,...extra});
 if(area==='bay'){
  r.queue.forEach((g,i)=>{const end=[market[0]+i*25,market[1]-i*5],t=g.ready===g.arrived?1:clamp((clock-g.arrived)/(g.ready-g.arrived));const p=route([pier,[650,350],end],t);put('guest-'+g.id,'tourist',p,t<1?'walk':'idle',{order:t===1?g.item:null,variant:g.id,heading:t===1?-2.5:p.heading});});
  r.departures.forEach(g=>{const t=clamp((clock-g.at)/6);put('guest-'+g.id,'tourist',route([market,[635,360],pier],t),'walk',{variant:g.id});});
  if(r.staff.includes('cook'))put('cook','cook',{x:430,y:267,heading:0},'mix');
  if(r.staff.includes('vendor'))put('vendor','vendor',{x:500,y:370,heading:.5},'serve');
 }else if(area==='grove'){
  put('lina','gardener',{x:275,y:295,heading:1.6},'dig');put('nika','cook',{x:473,y:270,heading:0},'mix');
 }else if(area==='lagoon'){
  e.hotel.queue.forEach((g,i)=>{const t=clamp((clock-g.arrived)/5);const p=route([[650,320],[555,280],[465+i*26,250+i*5]],t);put('booking-'+g.id,'tourist',p,t<1?'walk':'idle',{variant:g.id,order:t===1?g.item:null});});
  put('ari','reception',{x:377,y:232,heading:0},'wave');
  e.hotel.rooms.forEach((room,i)=>{
   const x=276+i*82,y=163;
   if(room.state==='occupied'){
    const elapsed=clamp(clock-(room.until-STAY_TIME),0,STAY_TIME);
    const t=elapsed<8?elapsed/8:elapsed>STAY_TIME-8?clamp((STAY_TIME-elapsed)/8):1;
    const p=route([[410,245],[x,215],[x,y]],t);put('room-'+room.id,'tourist',p,t<1?'walk':'idle',{variant:room.id+10,heading:elapsed>STAY_TIME-8?p.heading+Math.PI:p.heading});
   }else if(room.state==='cleaning'){const t=clamp((clock-(room.until-CLEAN_TIME))/CLEAN_TIME);put('clean-'+room.id,'cleaner',{x:x+Math.sin(t*Math.PI*2)*8,y:y+8,heading:0},'sweep');}
  });
 }else if(area==='harbor'){
  put('teo','sailor',{x:532,y:281,heading:0},'carry');put('fisher','sailor',{x:194,y:254,heading:-1.6},e.harbor.fishUntil===null||e.harbor.fishUntil<=clock?'idle':'cast');
 }
 return actors.slice(0,ACTOR_LIMIT-1);
}
export function actorPalette(role,variant=0){
 const skins=['#e9b38b','#bd805e','#8d583f','#f3c7a2'],shirts=['#e89b75','#61a8c0','#8fc780','#e8c66d','#ad91cb'];
 const skin=skins[Math.abs(variant)%skins.length],hair=['#543a2d','#3b3029','#92633e','#352d31'][Math.abs(variant)%4];
 const uniform={player:'#ffc55b',cook:'#f3f0d7',vendor:'#53b5a3',gardener:'#7cb766',reception:'#6c94b8',cleaner:'#9aa9db',sailor:'#527fa7'};
 return {skin:role==='player'?'#dca47b':skin,hair,shirt:uniform[role]||shirts[Math.abs(variant)%shirts.length],pants:role==='tourist'?'#d1ae80':'#395875',shoe:'#574a43',white:'#fff2d6',eye:'#302f35',hat:role==='cook'?'#fff5dc':role==='player'?'#c29860':role==='sailor'?'#e7e6c6':null,bag:'#92734b'};
}
export function samplePose(mode,phase,reduced=false,action=null){
 const result={bob:0,lean:0,leftArm:0,rightArm:0,leftLeg:0,rightLeg:0,leftElbow:0,rightElbow:0,leftKnee:0,rightKnee:0,tool:false,toolKind:null};
 if(reduced)return result;
 if(mode==='walk'){const a=Math.sin(phase*8);result.leftLeg=a*.5;result.rightLeg=-a*.5;result.leftArm=-a*.38;result.rightArm=a*.38;result.bob=Math.abs(a)*.045;result.leftKnee=Math.max(0,-a)*.68;result.rightKnee=Math.max(0,a)*.68;result.leftElbow=-.18-Math.max(0,a)*.3;result.rightElbow=-.18-Math.max(0,-a)*.3;return result;}
 const k=action?.kind||mode,s=action?Math.sin(action.t*Math.PI):.55+.45*Math.sin(phase*4);
 if(k==='idle'){result.bob=Math.sin(phase*2)*.012;return result;}
 if(k==='reach'){result.rightArm=-1.85*s;result.leftArm=-.5*s;result.lean=.12*s;}
 else if(k==='dig'||k==='sweep'){result.rightArm=-.8*s-.18;result.leftArm=-.5*s;result.lean=.22*s;result.tool=true;result.toolKind='sweep';}
 else if(k==='mix'){result.rightArm=-.65-.45*s;result.leftArm=-.5-.3*s;result.tool=true;result.toolKind='bowl';}
 else if(k==='carry'||k==='serve'){result.rightArm=-.95*s-.2;result.leftArm=-.95*s-.2;result.tool=true;result.toolKind='crate';}
 else if(k==='build'){result.rightArm=-.5-1.6*s;result.rightElbow=-.35;result.leftArm=-.7;result.lean=.14*s;result.tool=true;result.toolKind='hammer';}
 else if(k==='cast'){result.rightArm=-1.8*s;result.lean=.1*s;result.tool=true;result.toolKind='rod';}
 else if(k==='wave'){result.rightArm=-1.5*s;result.bob=.02*s;}
 if(result.toolKind==='crate'){result.leftElbow=-.45;result.rightElbow=-.45;}
 return result;
}
