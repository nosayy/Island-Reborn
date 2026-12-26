import {freshHarbor,normalizeHarbor,harborInfo,harborAction} from './harbor.js?v=0.0.12.0';
import {freshHotel,normalizeHotel,hotelInfo,hotelAction,stepHotel} from './hotel.js?v=0.0.12.0';
import {freshResort,normalizeResort,saleInfo,serveGuest,farmInfo,farmAction,staffInfo,hireStaff,stepResort} from './resort.js?v=0.0.12.0';
export const RESOURCES={coconut:'Kokos',lime:'Limeta',wood:'Drevo',juice:'Tropický nápoj',mango:'Mango',salad:'Ovocný šalát',smoothie:'Mangové smoothie',fish:'Ryba',smokedFish:'Údená ryba'};
export const NODES=[
 {id:'palm-west',kind:'harvest',item:'coconut',x:200,y:185,label:'Kokosová palma'},
 {id:'palm-east',kind:'harvest',item:'coconut',x:600,y:125,label:'Kokosová palma'},
 {id:'lime-north',kind:'harvest',item:'lime',x:390,y:110,label:'Limety'},
 {id:'lime-south',kind:'harvest',item:'lime',x:215,y:365,label:'Limety'},
 {id:'wood-east',kind:'harvest',item:'wood',x:635,y:350,label:'Naplavené drevo'},
 {id:'workshop',kind:'craft',x:405,y:287,label:'Výroba nápojov'},
 {id:'market',kind:'sell',x:520,y:390,label:'Stánok pri pláži'},
 {id:'upgrade',kind:'upgrade',x:335,y:410,label:'Vylepšenia'},
 {id:'farm-coconut',kind:'farm',x:275,y:245,label:'Kokosový záhon'},
 {id:'farm-lime',kind:'farm',x:540,y:255,label:'Limetový záhon'},
 {id:'staff',kind:'staff',x:660,y:235,label:'Zamestnanci'}
];
export const GROVE_NODES=[
 {id:'grove-mango',kind:'harvest',item:'mango',x:200,y:185,label:'Mangovník'},
 {id:'grove-lime',kind:'harvest',item:'lime',x:410,y:105,label:'Limetovník'},
 {id:'grove-coconut',kind:'harvest',item:'coconut',x:600,y:160,label:'Kokosová palma'},
 {id:'farm-mango',kind:'farm',x:260,y:315,label:'Mangový záhon'},
 {id:'salad-kitchen',kind:'recipe',item:'salad',x:450,y:280,label:'Ovocná kuchyňa'},
 {id:'smoothie-kitchen',kind:'recipe',item:'smoothie',x:570,y:355,label:'Smoothie bar'},
 {id:'grove-wood',kind:'harvest',item:'wood',x:180,y:365,label:'Drevo'}
];
export const LAGOON_NODES=[
 {id:'lagoon-reception',kind:'reception',x:405,y:220,label:'Recepcia · Ari'},
 {id:'lagoon-housekeeping',kind:'housekeeping',x:230,y:340,label:'Upratovanie'},
 {id:'lagoon-upgrade',kind:'hotel-upgrade',x:570,y:340,label:'Rozšírenie hotela'},
 {id:'lagoon-wood',kind:'harvest',item:'wood',x:180,y:170,label:'Drevo'}
];
export const HARBOR_NODES=[
 {id:'harbor-fish',kind:'fish',x:170,y:265,label:'Rybárske mólo'},
 {id:'harbor-smoke',kind:'smoke',x:350,y:150,label:'Udiareň'},
 {id:'harbor-cargo',kind:'cargo',x:555,y:265,label:'Náklad · Teo'},
 {id:'harbor-upgrade',kind:'harbor-upgrade',x:410,y:385,label:'Lodenica'},
 {id:'harbor-wood',kind:'harvest',item:'wood',x:620,y:365,label:'Drevo'}
];
export const nodesFor=area=>area==='harbor'?HARBOR_NODES:area==='lagoon'?LAGOON_NODES:area==='grove'?GROVE_NODES:NODES;
export const RECIPES={salad:{mango:1,coconut:1},smoothie:{mango:1,lime:1}};
export const CONTRACT_GOALS=[1,3,6,10,15,21,28,36,45,55,66,78,84,91,99,108,118,129];
export const COOLDOWN=3500;
export const START={x:390,y:370};
export const REACH=63;
export function isLand(x,y){return Number.isFinite(x)&&Number.isFinite(y)&&((x-400)/345)**2+((y-266)/225)**2<=1;}
export function stepPosition(p,target,distance){
 if(!isLand(p.x,p.y)||!Number.isFinite(target.x)||!Number.isFinite(target.y)||!Number.isFinite(distance)||distance<0)return p;
 const dx=target.x-p.x,dy=target.y-p.y,len=Math.hypot(dx,dy);if(!len)return p;
 const t=Math.min(1,distance/len),next={x:p.x+dx*t,y:p.y+dy*t};
 return isLand(next.x,next.y)?next:p;
}
export function nearby(position,area='bay'){return nodesFor(area).filter(n=>Math.hypot(n.x-position.x,n.y-position.y)<=REACH).sort((a,b)=>Math.hypot(a.x-position.x,a.y-position.y)-Math.hypot(b.x-position.x,b.y-position.y))[0]||null;}
const uint=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
export function freshEconomy(){return {inventory:{coconut:0,lime:0,wood:0,juice:0,mango:0,salad:0,smoothie:0,fish:0,smokedFish:0},grove:false,coins:0,served:0,upgrade:0,harvested:{},resort:freshResort(),hotel:freshHotel(),harbor:freshHarbor()}}
export function normalizeEconomy(raw){
 const e=freshEconomy();e.grove=raw?.grove===true;e.upgrade=uint(raw?.upgrade,2);e.coins=uint(raw?.coins,100000000);e.served=uint(raw?.served,100000000);
 for(const item of Object.keys(e.inventory))e.inventory[item]=uint(raw?.inventory?.[item],capacity(e));
 for(const n of [...NODES,...GROVE_NODES,...LAGOON_NODES,...HARBOR_NODES].filter(n=>n.kind==='harvest')){const t=raw?.harvested?.[n.id];if(Number.isSafeInteger(t)&&t>=0)e.harvested[n.id]=t;}
 e.resort=normalizeResort(raw?.resort);e.hotel=normalizeHotel(raw?.hotel,e.resort.clock);e.harbor=e.hotel.open?normalizeHarbor(raw?.harbor,e.resort.clock):freshHarbor();return e;
}
export function capacity(e){return 20+e.upgrade*10}
export function contractStars(e){return CONTRACT_GOALS.filter(goal=>e.served>=goal).length}
export function nextContract(e){return CONTRACT_GOALS.find(goal=>goal>e.served)??null}
export function upgradeCost(e){return e.upgrade===0?{coins:24,wood:4}:e.upgrade===1?{coins:60,wood:8}:null}
export function actionInfo(e,node,now){
 if(!node)return {ok:false,label:'Priblíž sa k stanovisku'};
 const inv=e.inventory;
 switch(node.kind){
  case 'harvest':{
   const ms=Math.max(0,COOLDOWN-(now-(e.harvested[node.id]??-COOLDOWN)));
   if(ms>0)return {ok:false,label:'Obnova '+Math.ceil(ms/1000)+' s'};
   if(inv[node.item]>=capacity(e))return {ok:false,label:'Inventár plný'};
   return {ok:true,label:'Zobrať '+RESOURCES[node.item].toLowerCase()};
  }
  case 'recipe':{const recipe=RECIPES[node.item];return {ok:e.grove&&!!recipe&&Object.entries(recipe).every(([k,v])=>inv[k]>=v)&&inv[node.item]<capacity(e),label:node.item==='salad'?'Šalát · mango + kokos':'Smoothie · mango + limeta'};}
  case 'craft':return {ok:inv.coconut>0&&inv.lime>0&&inv.juice<capacity(e),label:'Vyrobiť nápoj · 1 kokos + 1 limeta'};
  case 'sell':return saleInfo(e);
  case 'farm':return farmInfo(e,node.id,capacity(e));
  case 'staff':return staffInfo(e);
  case 'reception':case 'housekeeping':case 'hotel-upgrade':return hotelInfo(e,node.kind);
  case 'fish':case 'smoke':case 'cargo':case 'harbor-upgrade':return harborInfo(e,node.kind,capacity(e));
  case 'upgrade':{const c=upgradeCost(e);return c?{ok:e.coins>=c.coins&&inv.wood>=c.wood,label:'Vylepšiť · '+c.coins+' mincí + '+c.wood+' drevo'}:{ok:false,label:'Maximálne vylepšenie'};}
  default:return {ok:false,label:'Nedostupné'};
 }
}
// The command boundary checks proximity and resources. Online authority must supply verified position and clock.
export function economyAction(previous,command){
 const area=command.area??'bay';if(!['bay','grove','lagoon','harbor'].includes(area)||area==='grove'&&!previous.grove||area==='lagoon'&&!previous.hotel?.open||area==='harbor'&&!previous.harbor?.open)return null;
 const node=nodesFor(area).find(n=>n.id===command.nodeId),pos=command.position,now=command.now;
 if(!node||!pos||!isLand(pos.x,pos.y)||Math.hypot(pos.x-node.x,pos.y-node.y)>REACH||!Number.isSafeInteger(now)||now<0)return null;
 const e=normalizeEconomy(previous);
 if(!actionInfo(e,node,now).ok)return null;
 switch(node.kind){
  case 'harvest':e.inventory[node.item]=Math.min(capacity(e),e.inventory[node.item]+(e.upgrade===2?2:1));e.harvested[node.id]=now;break;
  case 'recipe':for(const [k,v] of Object.entries(RECIPES[node.item]))e.inventory[k]-=v;e.inventory[node.item]++;break;
  case 'craft':e.inventory.coconut--;e.inventory.lime--;e.inventory.juice++;break;
  case 'sell':if(!serveGuest(e))return null;break;
  case 'farm':if(!farmAction(e,node.id,capacity(e)))return null;break;
  case 'staff':if(!hireStaff(e))return null;break;
  case 'reception':case 'housekeeping':case 'hotel-upgrade':if(!hotelAction(e,node.kind))return null;break;
  case 'fish':case 'smoke':case 'cargo':case 'harbor-upgrade':if(!harborAction(e,node.kind,capacity(e)))return null;break;
  case 'upgrade':{const cost=upgradeCost(e);e.coins-=cost.coins;e.inventory.wood-=cost.wood;e.upgrade++;break;}
 }
 return e;
}

export function economyTick(previous){const e=normalizeEconomy(previous);if(!stepResort(e,capacity(e)))return null;stepHotel(e);return e;}
