import {PROJECTS} from './core/projects.js?v=0.0.11.0';
import {LocalRepository,ProgressService,balance} from './core/progress.js?v=0.0.11.0';
import {CHARACTERS,QUESTS,DELIVERIES,currentQuest,questInfo,deliveryInfo} from './core/story.js?v=0.0.11.0';
import {RESOURCES} from './core/economy.js?v=0.0.11.0';
import {createAdventure} from './adventure/controller.js?v=0.0.11.0';
import {registerOffline} from './core/offline.js?v=0.0.11.0';
import {createIsland} from './world/island.js?v=0.0.11.0';
const $=id=>document.getElementById(id);
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const progress=new ProgressService(new LocalRepository(storage));
let world,adventure;
const modal=$('modal'),modalBody=$('modal-body');
function button(label,fn,style='secondary'){const b=document.createElement('button');b.textContent=label;b.className=style;b.onclick=fn;return b;}
function openModal(title,description,buttons=[]){modalBody.replaceChildren();const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=description;modalBody.append(h,p,...buttons);if(!modal.open)modal.showModal();}
function journal(){
 const p=progress.state,q=currentQuest(p),wrap=document.createElement('div');wrap.className='journal';
 function entry(who,title,description,goal,reward,enabled,action,done=false,points=1){
  const c=CHARACTERS[who],card=document.createElement('article');card.className='journal-entry';
  const header=document.createElement('div');header.className='journal-identity';const avatar=document.createElement('span');avatar.className='journal-avatar';avatar.textContent=c.avatar;avatar.style.background=c.color;
  const labels=document.createElement('div');const name=document.createElement('strong');name.textContent=c.name;const role=document.createElement('small');role.textContent=c.role;labels.append(name,role);header.append(avatar,labels);
  const h=document.createElement('h3');h.textContent=title;const desc=document.createElement('p');desc.textContent=description;const objective=document.createElement('p');objective.className='journal-objective';objective.textContent=goal;
  const claim=button(done?'Splnené':'Prevziať '+reward+' mincí + '+points+' ✦',action,'primary');claim.disabled=done||!enabled;
  card.append(header,h,desc,objective,claim);return card;
 }
 const status=document.createElement('p');status.textContent='Príbeh: '+p.story.quests.length+'/'+QUESTS.length+' · dodávky: '+p.story.deliveries.length+'/'+DELIVERIES.length;wrap.append(status);
 if(q)wrap.append(entry(q.who,q.title,q.line,q.goal,q.reward,questInfo(p,q),()=>{if(progress.dispatch({type:'claim-quest',id:q.id})){updateHome();adventure?.refresh();journal();}}));
 else {const h=document.createElement('h3');h.textContent='Príbeh zátoky dokončený';wrap.append(h);}
 const heading=document.createElement('h3');heading.textContent='Dodávky';wrap.append(heading);
 for(const d of DELIVERIES){const done=p.story.deliveries.includes(d.id);const available=d.check(p);const requirements=Object.entries(d.needs).map(([k,n])=>RESOURCES[k]+': '+p.economy.inventory[k]+'/'+n).join(' · ');
  wrap.append(entry(d.who,d.title,available?'Priprav všetky položky z vlastných zásob.':'Najprv odomkni ďalší postup ostrova.',requirements,d.reward,deliveryInfo(p,d),()=>{if(progress.dispatch({type:'claim-delivery',id:d.id})){updateHome();adventure?.refresh();journal();}},done,2));
 }
 openModal('Denník ostrova','Príbeh, úlohy a špeciálne dodávky.',[wrap]);
}
function closeModal(){if(modal.open)modal.close()}
$('modal-close').onclick=closeModal;
$('journal-btn').onclick=journal;$('story-open').onclick=journal;$('journal-adventure').onclick=journal;
function updateHome(){
 const p=progress.state,done=Object.keys(p.renovations).length;const q=currentQuest(p);$('story-title').textContent=q?q.title:'Príbeh dokončený';$('story-goal').textContent=q?(questInfo(p,q)?'Odmena pripravená · '+q.reward+' mincí + 1 ✦':q.goal):'Pokračuj v dodávkach a rozvoji ostrova.';
 $('stars').textContent=balance(p);$('project-count').textContent=done+'/'+PROJECTS.length;$('project-progress').style.width=(done/PROJECTS.length*100)+'%';
 $('save-status').textContent=progress.saved?'Progres uložený v zariadení':'Uloženie nedostupné';
 document.body.classList.toggle('reduced',p.settings.reducedMotion);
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
function renovate(project,location=null,completed=()=>{}){
 openModal(project.name,'Vyber si vzhľad. Renovovanie stojí '+project.cost+' ✦.',project.choices.map((choice,i)=>button(choice,()=>{if(progress.dispatch({type:location?'renovate-site':'renovate',id:project.id,choice:i,...location})){closeModal();updateHome();completed();}},'primary')));
}
function home(){adventure?.close();$('adventure').hidden=true;closeModal();$('home').hidden=false;updateHome();}
$('home-link').onclick=e=>{e.preventDefault();if(!$('adventure').hidden)home();};
$('adventure-btn').onclick=()=>{$('home').hidden=true;$('adventure').hidden=false;adventure.open();};
$('adventure-back').onclick=home;
$('settings-btn').onclick=()=>{
 openModal('Nastavenia','Progres sa ukladá lokálne. Zvuk a online režim pribudnú neskôr.',[button(progress.state.settings.reducedMotion?'Zapnúť animácie':'Obmedziť animácie',()=>{progress.dispatch({type:'settings',reducedMotion:!progress.state.settings.reducedMotion});closeModal();updateHome();})]);
};
adventure=createAdventure({progress,onChange:updateHome,onRenovate:renovate});updateHome();createIsland($('world'),$('render-status')).then(w=>{world=w;world.update(progress.state);});

void registerOffline($('offline-status'),$('update-game'));
