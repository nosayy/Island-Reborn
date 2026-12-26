import {RESOURCES} from '../core/economy.js?v=0.0.12.0';
export const ITEM_ART={
 coconut:{shape:'sphere',color:'#b17c42'},lime:{shape:'sphere',color:'#9bce3d'},wood:{shape:'trunk',color:'#a57543'},
 juice:{shape:'trunk',color:'#f9a94c'},mango:{shape:'sphere',color:'#f0bd4b'},salad:{shape:'sphere',color:'#65ab5a'},
 smoothie:{shape:'trunk',color:'#ee9878'},fish:{shape:'sphere',color:'#91bdcb'},smokedFish:{shape:'sphere',color:'#cb9160'}
};
// Pure derivation from authoritative inventory. Cosmetic slots never add or remove resources.
export function inventoryGain(before,after){
 return Object.keys(RESOURCES).filter(k=>(after[k]||0)>(before[k]||0)).map(k=>({item:k,count:after[k]-(before[k]||0)}));
}
export function cargoSlots(inv,limit=4){
 const active=Object.keys(ITEM_ART).filter(k=>inv[k]>0),out=[];
 for(let layer=0;out.length<limit&&layer<limit;layer++)for(const k of active){
  if(inv[k]>layer&&out.length<limit)out.push(k);
 }
 return out;
}
export function pickupPosition(from,to,t){
 t=Math.max(0,Math.min(1,t));const ease=t*t*(3-2*t);
 return {x:from.x+(to.x-from.x)*ease,z:from.z+(to.z-from.z)*ease,y:.42+(to.y-.42)*ease+Math.sin(Math.PI*t)*.95};
}
