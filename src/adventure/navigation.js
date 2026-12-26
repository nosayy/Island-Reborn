import {nodesFor,isLand,REACH} from '../core/economy.js?v=0.0.14.0';
const RADIUS=5,GRID=18;
export function obstacles(area,progress){
 const list=nodesFor(area).map(n=>({x:n.x,y:n.y,rx:n.kind==='harvest'?n.item==='wood'?17:12:n.kind==='farm'?29:n.kind==='fish'?18:28,ry:n.kind==='farm'?22:n.kind==='harvest'?13:23}));
 if(area==='bay')list.push({x:485,y:190,rx:38,ry:27});
 if(area==='grove'&&Object.hasOwn(progress.renovations,'grove-lodge'))list.push({x:332,y:170,rx:32,ry:25});
 if(area==='lagoon')progress.economy.hotel.rooms.forEach((_,i)=>list.push({x:276+i*82,y:140,rx:31,ry:23}));
 return list;
}
export function walkable(p,blocks){
 return isLand(p.x,p.y)&&!blocks.some(b=>Math.abs(p.x-b.x)<b.rx+RADIUS&&Math.abs(p.y-b.y)<b.ry+RADIUS);
}
function segmentClear(a,b,blocks){
 const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/5));
 for(let i=1;i<=steps;i++){const t=i/steps;if(!walkable({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},blocks))return false;}return true;
}
export function walkStep(p,dest,distance,blocks){
 const dx=dest.x-p.x,dy=dest.y-p.y,len=Math.hypot(dx,dy);if(!len||!Number.isFinite(len)||!Number.isFinite(distance)||distance<=0)return p;
 const t=Math.min(1,distance/len),v={x:p.x+dx*t,y:p.y+dy*t};
 if(segmentClear(p,v,blocks))return v;
 const options=[{x:v.x,y:p.y},{x:p.x,y:v.y}].filter(a=>segmentClear(p,a,blocks));
 if(!options.length)return p;const next=options.sort((a,b)=>Math.hypot(dest.x-a.x,dest.y-a.y)-Math.hypot(dest.x-b.x,dest.y-b.y))[0];return next.x===p.x&&next.y===p.y?p:next;
}
// Tap destinations may be occupied by a station. Stop at an accessible point within its action radius.
export function approachPoint(start,target,blocks,station=false){
 if(walkable(target,blocks))return target;
 if(!station)return null;
 const candidates=[];
 for(const dist of [38,47,56])for(let i=0;i<16;i++){const a=i*Math.PI/8,p={x:target.x+Math.cos(a)*dist,y:target.y+Math.sin(a)*dist};if(dist<REACH&&walkable(p,blocks)&&!blocks.some(b=>!(b.x===target.x&&b.y===target.y)&&Math.hypot(p.x-b.x,p.y-b.y)<dist+6))candidates.push(p);}
 return candidates.sort((a,b)=>Math.hypot(start.x-a.x,start.y-a.y)-Math.hypot(start.x-b.x,start.y-b.y))[0]||null;
}
export function planPath(start,target,blocks,station=false){
 const end=approachPoint(start,target,blocks,station);if(!end)return [];if(segmentClear(start,end,blocks))return [end];
 // Grid A*: bounded to the island, then simplify the route with collision-checked line segments.
 const key=(x,y)=>x+','+y,point=(x,y)=>({x:x*GRID,y:y*GRID});
 const sx=Math.round(start.x/GRID),sy=Math.round(start.y/GRID),open=[],best=new Map(),parents=new Map();
 const estimate=p=>Math.hypot(p.x-end.x,p.y-end.y);
 for(let y=sy-2;y<=sy+2;y++)for(let x=sx-2;x<=sx+2;x++){const p=point(x,y);if(!walkable(p,blocks)||!segmentClear(start,p,blocks))continue;const g=Math.hypot(p.x-start.x,p.y-start.y),k=key(x,y);open.push({x,y,g,f:g+estimate(p),k});best.set(k,g);parents.set(k,null);}
 let found=null;
 for(let iterations=0;open.length&&iterations<2000;iterations++){
  open.sort((a,b)=>b.f-a.f);const cur=open.pop();if(cur.g!==best.get(cur.k))continue;const p=point(cur.x,cur.y);
  if(estimate(p)<GRID*2.6&&segmentClear(p,end,blocks)){found=cur.k;break;}
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=cur.x+dx,y=cur.y+dy,q=point(x,y),k=key(x,y),g=cur.g+Math.hypot(dx,dy)*GRID;if(g>=(best.get(k)??Infinity)||!walkable(q,blocks)||!segmentClear(p,q,blocks))continue;best.set(k,g);parents.set(k,cur.k);open.push({x,y,g,k,f:g+estimate(q)});}
 }
 if(!found)return [];
 const path=[end];for(let k=found;k;k=parents.get(k)){const [x,y]=k.split(',').map(Number);path.unshift(point(x,y));}
 const simplified=[];let from=start;
 for(let i=0;i<path.length;){let j=path.length-1;while(j>i&&!segmentClear(from,path[j],blocks))j--;simplified.push(path[j]);from=path[j];i=j+1;}
 return simplified;
}
export function safeSpawn(start,blocks){
 if(walkable(start,blocks))return {...start};
 for(let dist=10;dist<=100;dist+=10)for(let i=0;i<16;i++){const a=i*Math.PI/8,p={x:start.x+Math.cos(a)*dist,y:start.y+Math.sin(a)*dist};if(walkable(p,blocks))return p;}
 return {...start};
}
