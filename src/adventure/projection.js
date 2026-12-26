// Fixed orthographic camera. All gameplay positions remain in the original 800×530 map.
export const MAP_WIDTH=800,MAP_HEIGHT=530,UNIT=40,VIEW_WIDTH=21.4,ELEVATION=Math.PI/3;
export const VIEW_HEIGHT=VIEW_WIDTH*MAP_HEIGHT/MAP_WIDTH;
export const worldPoint=p=>({x:(p.x-400)/UNIT,z:(p.y-266)/UNIT});
export const WIDE_VIEW=Object.freeze({zoom:1,x:0,z:0});
export function cameraView(position,close=false){
 if(!close)return WIDE_VIEW;const {x,z}=worldPoint(position);return {zoom:1.75,x:Math.max(-5,Math.min(5,x)),z:Math.max(-3.3,Math.min(3.3,z))};
}
export function projectPoint(p,height=0,view=WIDE_VIEW){
 const {x,z}=worldPoint(p);
 return {x:400+(x-view.x)*view.zoom/VIEW_WIDTH*MAP_WIDTH,y:265+((z-view.z)*Math.sin(ELEVATION)-height*Math.cos(ELEVATION))*view.zoom/VIEW_HEIGHT*MAP_HEIGHT};
}
export function unprojectPoint(p,view=WIDE_VIEW){
 return {x:400+(view.x+(p.x-400)*VIEW_WIDTH/MAP_WIDTH/view.zoom)*UNIT,y:266+(view.z+(p.y-265)*VIEW_HEIGHT/MAP_HEIGHT/Math.sin(ELEVATION)/view.zoom)*UNIT};
}
export function pointerMap(event,rect){
 if(rect.width<=0||rect.height<=0)return {x:NaN,y:NaN};
 return {x:(event.clientX-rect.left)*MAP_WIDTH/rect.width,y:(event.clientY-rect.top)*MAP_HEIGHT/rect.height};
}
export function stationMarker(n,view=WIDE_VIEW){const p=projectPoint(n,0,view);return {x:p.x,y:p.y+12};}
export function pickMap(screen,nodes,view=WIDE_VIEW){
 let best=null,dist=Infinity;
 for(const n of nodes){const p=stationMarker(n,view),d=Math.hypot(p.x-screen.x,p.y-screen.y);if(d<25&&d<dist){best=n;dist=d;}}
 return best?{x:best.x,y:best.y}:unprojectPoint(screen,view);
}
// Orthographic overview fits inside the viewport, maintaining the map's aspect ratio.
export function mapFrame(width,height){
 const scale=Math.max(0,Math.min(width/MAP_WIDTH,height/MAP_HEIGHT));
 return {scale,x:(width-MAP_WIDTH*scale)/2,y:(height-MAP_HEIGHT*scale)/2,width:MAP_WIDTH*scale,height:MAP_HEIGHT*scale};
}
export function mapToScreen(point,frame){return {x:frame.x+point.x*frame.scale,y:frame.y+point.y*frame.scale};}
export function screenToMap(point,frame){return frame.scale?{x:(point.x-frame.x)/frame.scale,y:(point.y-frame.y)/frame.scale}:{x:NaN,y:NaN};}
