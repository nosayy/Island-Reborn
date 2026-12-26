// Fixed gameplay map coordinates; the view may orbit freely without altering saved positions.
export const INITIAL_YAW=0,INITIAL_PITCH=.28;
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function orbitBy(view,dx,dy){return {yaw:Math.atan2(Math.sin(view.yaw-dx*.009),Math.cos(view.yaw-dx*.009)),pitch:clamp(view.pitch+dy*.006,.12,.87)};}
export function relativeDirection(x,y,yaw){
 // Screen-up moves toward the camera's look direction; down is toward the camera.
 const s=Math.sin(yaw),c=Math.cos(yaw);
 return {x:x*c+y*s,y:-x*s+y*c};
}
export function cameraPose(position,orbit,distance=4.5){
 const x=(position.x-400)/40,z=(position.y-266)/40,s=Math.sin(orbit.yaw),c=Math.cos(orbit.yaw);
 const h=Math.cos(orbit.pitch)*distance;
 return {eye:{x:x+s*h,y:1.04+Math.sin(orbit.pitch)*distance,z:z+c*h},look:{x:x-s*.9,y:.82,z:z-c*.9}};
}
export function joystickVector(event,rect){
 if(rect.width<=0||rect.height<=0)return {x:0,y:0};
 let x=(event.clientX-(rect.left+rect.width/2))/(rect.width*.36),y=(event.clientY-(rect.top+rect.height/2))/(rect.height*.36);
 const length=Math.hypot(x,y);if(length<.12)return {x:0,y:0};if(length>1){x/=length;y/=length;}return {x,y};
}
