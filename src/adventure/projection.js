// Fixed orthographic camera. All gameplay positions remain in the original 800×530 map.
export const MAP_WIDTH=800,MAP_HEIGHT=530,UNIT=40,VIEW_WIDTH=21.4,ELEVATION=Math.PI/3;
const VIEW_HEIGHT=VIEW_WIDTH*MAP_HEIGHT/MAP_WIDTH;
export const worldPoint=p=>({x:(p.x-400)/UNIT,z:(p.y-266)/UNIT});
export function projectPoint(p,height=0){
 const {x,z}=worldPoint(p);
 return {x:400+x/VIEW_WIDTH*MAP_WIDTH,y:265+(z*Math.sin(ELEVATION)-height*Math.cos(ELEVATION))/VIEW_HEIGHT*MAP_HEIGHT};
}
export function unprojectPoint(p){
 return {x:400+(p.x-400)*VIEW_WIDTH/MAP_WIDTH*UNIT,y:266+(p.y-265)*VIEW_HEIGHT/MAP_HEIGHT/Math.sin(ELEVATION)*UNIT};
}
export function pointerMap(event,rect){
 if(rect.width<=0||rect.height<=0)return {x:NaN,y:NaN};
 return {x:(event.clientX-rect.left)*MAP_WIDTH/rect.width,y:(event.clientY-rect.top)*MAP_HEIGHT/rect.height};
}
export function stationMarker(n){const p=projectPoint(n);return {x:p.x,y:p.y+12};}
export function pickMap(screen,nodes){
 let best=null,dist=Infinity;
 for(const n of nodes){const p=stationMarker(n),d=Math.hypot(p.x-screen.x,p.y-screen.y);if(d<25&&d<dist){best=n;dist=d;}}
 return best?{x:best.x,y:best.y}:unprojectPoint(screen);
}
