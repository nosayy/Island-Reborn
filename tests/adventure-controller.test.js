import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAdventure} from '../src/adventure/controller.js';
import {ProgressService,LocalRepository} from '../src/core/progress.js';

test('adventure controller mounts, follows a map destination, harvests and stops simulation on close',()=>{
 const nodes=new Map(),events=new Map(),frames=new Map();let seq=0,refreshes=0;
 const ctx=new Proxy({measureText:s=>({width:s.length*8}),createLinearGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:()=>{}});
 const make=id=>({id,textContent:'',disabled:false,addEventListener:(name,fn)=>events.set(id+':'+name,fn),getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:800,height:530})});
 const original={document:globalThis.document,window:globalThis.window,devicePixelRatio:globalThis.devicePixelRatio,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 globalThis.document={hidden:false,getElementById(id){if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};
 globalThis.window={addEventListener(){}};globalThis.devicePixelRatio=1;
 globalThis.requestAnimationFrame=fn=>{frames.set(++seq,fn);return seq};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 try{
  const m=new Map(),service=new ProgressService(new LocalRepository({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}));
  const game=createAdventure({progress:service,onChange:()=>refreshes++});game.open();
  assert.equal(nodes.get('guest-queue').textContent,'1/4');
  events.get('adventure-map:pointerdown')({clientX:200,clientY:185,isPrimary:true});
  let t=performance.now();for(let i=0;i<50;i++){t+=50;const pending=[...frames];frames.clear();for(const [,fn] of pending)fn(t);}
  assert.equal(nodes.get('nearby-label').textContent,'Kokosová palma');
  assert.equal(nodes.get('adventure-action').disabled,false);
  nodes.get('adventure-action').onclick();assert.equal(service.state.economy.inventory.coconut,1);assert.equal(nodes.get('inv-coconut').textContent,1);assert.ok(refreshes>0);assert.ok(service.state.economy.resort.clock>=2);
  assert.equal(nodes.get('area-grove').disabled,true);
  service.state.economy.served=129;service.state.economy.coins=120;service.state.economy.inventory.wood=16;
  for(const id of ['beach','hut','dock'])service.dispatch({type:'renovate',id,choice:0});
  game.refresh();assert.equal(nodes.get('area-grove').disabled,false);nodes.get('area-grove').onclick();
  assert.equal(service.state.economy.grove,true);assert.equal(nodes.get('area-title').textContent,'Mangový sad');
  events.get('adventure-map:pointerdown')({clientX:200,clientY:185,isPrimary:true});
  for(let i=0;i<50;i++){t+=50;const pending=[...frames];frames.clear();for(const [,fn] of pending)fn(t);}
  assert.equal(nodes.get('nearby-label').textContent,'Mangovník');nodes.get('adventure-action').onclick();assert.equal(service.state.economy.inventory.mango,1);
  nodes.get('area-bay').onclick();assert.equal(nodes.get('area-title').textContent,'Zátoka');
  
  for(const id of ['garden','cafe','grove-path','grove-kitchen','grove-lodge'])service.dispatch({type:'renovate',id,choice:0});
  service.state.economy.inventory.juice=1;game.refresh();
  assert.equal(nodes.get('area-lagoon').disabled,false);nodes.get('area-lagoon').onclick();assert.equal(service.state.economy.hotel.open,true);assert.equal(nodes.get('area-title').textContent,'Lagúna');
  events.get('adventure-map:pointerdown')({clientX:405,clientY:220,isPrimary:true});
  for(let i=0;i<30;i++){t+=50;const pending=[...frames];frames.clear();for(const [,fn] of pending)fn(t);}
  assert.equal(nodes.get('nearby-label').textContent,'Recepcia · Ari');nodes.get('adventure-action').onclick();assert.equal(service.state.economy.hotel.rooms[0].state,'occupied');assert.equal(service.state.economy.inventory.juice,0);
  service.state.economy.hotel.stays=3;service.state.economy.coins=120;service.state.economy.inventory.wood=8;
  game.refresh();assert.equal(nodes.get('area-harbor').disabled,false);nodes.get('area-harbor').onclick();
  assert.equal(nodes.get('area-title').textContent,'Prístav');assert.equal(nodes.get('harbor-panel').hidden,false);assert.equal(nodes.get('guest-panel').hidden,true);
  events.get('adventure-map:pointerdown')({clientX:170,clientY:265,isPrimary:true});
  for(let i=0;i<50;i++){t+=50;const pending=[...frames];frames.clear();for(const [,fn] of pending)fn(t);}
  assert.equal(nodes.get('nearby-label').textContent,'Rybárske mólo');nodes.get('adventure-action').onclick();assert.ok(service.state.economy.harbor.fishUntil>service.state.economy.resort.clock);
  game.close();assert.equal(frames.size,0);
 }finally{for(const [k,v] of Object.entries(original)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
