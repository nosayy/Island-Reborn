import {LEVELS,TILES,PROJECTS} from './core/levels.js';
import {MatchGame,adjacent} from './core/match3.js';
import {LocalRepository,ProgressService,balance} from './core/progress.js';
import {createAdventure} from './adventure/controller.js';
import {createIsland} from './world/island.js';
const $=id=>document.getElementById(id);
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const progress=new ProgressService(new LocalRepository(storage));
let world,adventure,game,selected=null,busy=false,attempt=0,epoch=0,gesture=null,hints=[];
const modal=$('modal'),modalBody=$('modal-body');
function button(label,fn,style='secondary'){const b=document.createElement('button');b.textContent=label;b.className=style;b.onclick=fn;return b;}
function openModal(title,description,buttons=[]){modalBody.replaceChildren();const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=description;modalBody.append(h,p,...buttons);if(!modal.open)modal.showModal();}
function closeModal(){if(modal.open)modal.close()}
$('modal-close').onclick=closeModal;
function updateHome(){
 const p=progress.state,done=Object.keys(p.renovations).length;
 $('stars').textContent=balance(p);$('project-count').textContent=done+'/'+PROJECTS.length;$('project-progress').style.width=(done/PROJECTS.length*100)+'%';
 $('save-status').textContent=progress.saved?'Progres uložený v zariadení':'Uloženie nedostupné';
 document.body.classList.toggle('reduced',p.settings.reducedMotion);
 $('continue-btn').textContent=p.completed.length===0?'Hrať Match-3':p.completed.length===LEVELS.length?'Všetky úrovne splnené':'Hrať úroveň '+(p.completed.length+1);
 $('continue-btn').disabled=p.completed.length===LEVELS.length;
 const list=$('project-list');list.replaceChildren();
 PROJECTS.forEach((project,i)=>{
  const row=document.createElement('div');row.className='project';
  const icon=document.createElement('span');icon.className='project-icon';icon.textContent=['🏖️','🏠','⚓','🌺','🍹','🪨','🥭','⛱️'][i];
  const info=document.createElement('div');info.className='project-info';const title=document.createElement('h3');title.textContent=project.name;const desc=document.createElement('p');desc.textContent=project.description;info.append(title,desc);
  const btn=button(i<done?'Hotovo':i>done?'Zamknuté':'✦ '+project.cost,()=>renovate(project),i===done?'primary':'secondary');btn.disabled=i!==done||balance(p)<project.cost||(project.area==='grove'&&!p.economy.grove);
  row.append(icon,info,btn);list.append(row);
 });
 if(!$('home').hidden)world?.update(p);
}
function renovate(project){
 openModal(project.name,'Vyber si vzhľad. Renovovanie stojí '+project.cost+' ✦.',project.choices.map((choice,i)=>button(choice,()=>{if(progress.dispatch({type:'renovate',id:project.id,choice:i})){closeModal();updateHome();}},'primary')));
}
function home(){adventure?.close();$('adventure').hidden=true;epoch++;busy=false;selected=null;gesture=null;closeModal();$('puzzle').hidden=true;$('home').hidden=false;updateHome();}
function leave(){if(busy)return;if(game?.status==='playing'){openModal('Opustiť úroveň?','Rozhraná úroveň sa neuloží. Dokončený progres zostáva.',[button('Vrátiť sa na ostrov',home,'primary')]);}else home();}
$('home-link').onclick=e=>{e.preventDefault();if(!$('puzzle').hidden)leave();else if(!$('adventure').hidden)home();};
$('leave-btn').onclick=leave;
$('adventure-btn').onclick=()=>{$('home').hidden=true;$('puzzle').hidden=true;$('adventure').hidden=false;adventure.open();};
$('adventure-back').onclick=home;
$('continue-btn').onclick=()=>start(progress.state.completed.length+1);
$('levels-btn').onclick=()=>{
 const grid=document.createElement('div');grid.className='level-grid';
 LEVELS.forEach(l=>{const b=button(String(l.id)+(progress.state.completed.includes(l.id)?' ✓':''),()=>start(l.id));b.disabled=l.id>progress.state.completed.length+1;grid.append(b)});
 openModal('Úrovne','Dokončuj úrovne a získavaj hviezdy na obnovu.',[grid]);
};
$('settings-btn').onclick=()=>{
 if(busy)return;
 openModal('Nastavenia','Progres sa ukladá lokálne. Zvuk a online režim pribudnú neskôr.',[button(progress.state.settings.reducedMotion?'Zapnúť animácie':'Obmedziť animácie',()=>{progress.dispatch({type:'settings',reducedMotion:!progress.state.settings.reducedMotion});closeModal();updateHome();})]);
};
function start(id){
 const level=LEVELS.find(x=>x.id===id);if(!level||id>progress.state.completed.length+1)return;
 adventure?.close();$('adventure').hidden=true;closeModal();epoch++;busy=false;selected=null;hints=[];gesture=null;game=new MatchGame(level,attempt++);
 $('home').hidden=true;$('puzzle').hidden=false;$('level-title').textContent='Úroveň '+id;$('feedback').textContent=level.reef?'Odstráň piesok kombináciami a aktivuj vlny.':'Spoj aspoň tri rovnaké predmety.';
 $('board').style.setProperty('--size',level.size);
 $('board').replaceChildren(...game.board.map((_,i)=>{const b=button('',()=>select(i),'tile');b.dataset.index=i;return b;}));updateStats();paint(game.board);
}
function updateStats(){
 $('moves').textContent=game.moves;$('score').textContent=game.score;
 $('goals').replaceChildren(...Object.entries(game.remaining).map(([id,count])=>{const el=document.createElement('div');el.className='goal';const goal=id==='sand'?{name:'Pieskové vrstvy',icon:'🏖️'}:TILES[id];el.setAttribute('aria-label',goal.name+': '+count);el.append(goal.icon);const b=document.createElement('b');b.textContent=count||'✓';el.append(b);return el;}));
}
function paint(board,cleared=[],sand=game.sand,waves=game.waves){
 [...$('board').children].forEach((el,i)=>{const t=TILES[board[i]];el.textContent=t.icon;el.dataset.color=t.color;el.dataset.sand=sand[i]||0;el.dataset.wave=waves[i]?'1':'0';el.setAttribute('aria-label',t.name+', pole '+(i+1)+(sand[i]?', piesok '+sand[i]:'')+(waves[i]?', vlna':''));el.classList.toggle('selected',selected===i);el.classList.toggle('hint',hints.includes(i));el.classList.toggle('cleared',cleared.includes(i));el.setAttribute('aria-pressed',String(selected===i));});
}
async function move(a,b){
 if(busy||game.status!=='playing')return;selected=null;hints=[];const id=epoch,result=game.swap(a,b);
 if(!result.accepted){$('feedback').textContent='Tento ťah nevytvoril trojicu.';paint(game.board);return;}
 busy=true;updateStats();
 for(const frame of result.frames){if(id!==epoch)return;paint(frame.board,frame.cleared,frame.sand,frame.waves);if(!progress.state.settings.reducedMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(r=>setTimeout(r,frame.cleared.length?130:85));}
 if(id!==epoch)return;busy=false;
 $('feedback').textContent=result.shuffled?'Polia premiešané – pokračuj!':result.bursts?'Tropická vlna ×'+result.bursts+'!':result.chain>1?'Kombinácia ×'+result.chain+'!':'Výborne!';
 if(game.status==='won'){
  const gained=progress.dispatch({type:'complete-level',id:game.level.id});updateHome();
  openModal('Úroveň splnená!',gained?'Získavaš jednu hviezdu na obnovu ostrova.':'Túto úroveň si už odmenou dokončil.',[button('Na ostrov',home,'primary'),...(game.level.id<LEVELS.length?[button('Ďalšia úroveň',()=>start(game.level.id+1))]:[])]);
 }else if(game.status==='lost')openModal('Došli ťahy','Skús inú stratégiu. Opakovanie je bezplatné.',[button('Skúsiť znova',()=>start(game.level.id),'primary'),button('Na ostrov',home)]);
}
function select(i){if(busy||game.status!=='playing')return;hints=[];if(selected===i){selected=null;paint(game.board);return;}if(selected!==null&&adjacent(selected,i,game.level.size)){void move(selected,i);return;}selected=i;paint(game.board);}
$('hint-btn').onclick=()=>{if(busy||game.status!=='playing')return;hints=game.hint()||[];selected=null;paint(game.board);$('feedback').textContent='Skús vymeniť zvýraznené predmety.';};
$('retry-btn').onclick=()=>{if(!busy)openModal('Začať odznova?','Aktuálna úroveň sa reštartuje.',[button('Reštartovať',()=>start(game.level.id),'primary')]);};
const board=$('board');
let suppressClick=false;
board.addEventListener('pointerdown',e=>{const tile=e.target.closest('.tile');if(!tile||busy||!e.isPrimary)return;gesture={index:Number(tile.dataset.index),x:e.clientX,y:e.clientY,id:e.pointerId};tile.setPointerCapture(e.pointerId);});
board.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;
 suppressClick=true;setTimeout(()=>suppressClick=false,250);const w=game.level.size,b=g.index+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*w);if(adjacent(g.index,b,w))void move(g.index,b);
});
board.addEventListener('pointercancel',()=>gesture=null);
board.addEventListener('click',e=>{if(suppressClick){e.stopImmediatePropagation();e.preventDefault();suppressClick=false;}},true);
adventure=createAdventure({progress,onChange:updateHome});updateHome();createIsland($('world'),$('render-status')).then(w=>{world=w;world.update(progress.state);});
