import {PROJECTS} from './core/projects.js?v=0.0.14.0';
import {LocalRepository,ProgressService,balance} from './core/progress.js?v=0.0.14.0';
import {CHARACTERS,QUESTS,DELIVERIES,currentQuest,questInfo,deliveryInfo} from './core/story.js?v=0.0.14.0';
import {RESOURCES} from './core/economy.js?v=0.0.14.0';
import {createAdventure} from './adventure/controller.js?v=0.0.14.0';
import {registerOffline} from './core/offline.js?v=0.0.14.0';
import {createIsland} from './world/island.js?v=0.0.14.0';
const $=id=>document.getElementById(id);
let storage;try{storage=localStorage}catch{storage={getItem(){throw Error()},setItem(){throw Error()}}}
const progress=new ProgressService(new LocalRepository(storage));
let world,adventure;
const modal=$('modal'),modalBody=$('modal-body'),panel=$('game-panel'),projectsPanel=$('projects-panel');
function closePanel(){if(panel.open)panel.close();}
function openPanel(name,title){closeModal();for(const section of panel.querySelectorAll('[data-game-panel]'))section.hidden=section.dataset.gamePanel!==name;$('game-panel-title').textContent=title;if(!panel.open)panel.showModal();}
$('panel-close').onclick=closePanel;$('resume-btn').onclick=closePanel;
$('inventory-open').onclick=()=>openPanel('inventory','Batoh');$('travel-open').onclick=()=>openPanel('travel','Cestovanie');$('resort-open').onclick=()=>openPanel('resort','Rezort');$('pause-open').onclick=()=>openPanel('pause','Pauza');
$('projects-btn').onclick=()=>projectsPanel.showModal();$('projects-close').onclick=()=>projectsPanel.close();
function button(label,fn,style='secondary'){const b=document.createElement('button');b.textContent=label;b.className=style;b.onclick=fn;return b;}
function openModal(title,description,buttons=[]){modalBody.replaceChildren();const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=description;modalBody.append(h,p,...buttons);if(!modal.open)modal.showModal();}
function journal(){
 closePanel();if(projectsPanel.open)projectsPanel.close();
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
 $('stars').textContent=balance(p);$('hud-stars').textContent=balance(p);$('project-count').textContent=done+'/'+PROJECTS.length;$('project-progress').style.width=(done/PROJECTS.length*100)+'%';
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
 if(projectsPanel.open)projectsPanel.close();
 openModal(project.name,'Vyber si vzhľad. Renovovanie stojí '+project.cost+' ✦.',project.choices.map((choice,i)=>button(choice,()=>{if(progress.dispatch({type:location?'renovate-site':'renovate',id:project.id,choice:i,...location})){closeModal();updateHome();completed();}},'primary')));
}
function home(){adventure?.close();closePanel();$('adventure').hidden=true;closeModal();$('home').hidden=false;document.body.classList.remove('playing');updateHome();void mountMenuWorld();}
$('home-link').onclick=e=>{e.preventDefault();if(!$('adventure').hidden)home();};
$('adventure-btn').onclick=()=>{$('home').hidden=true;$('adventure').hidden=false;document.body.classList.add('playing');world?.dispose();world=null;menuGeneration++;adventure.open();};
$('adventure-back').onclick=home;
function settings(){
 closePanel();
 const q=progress.state.settings.quality,opts=[['eco','Úsporná · bez tieňov'],['balanced','Vyvážená · odporúčaná'],['high','Vysoká · ostrejšie tiene']];
 const controls=opts.map(([key,label])=>{const b=button((q===key?'✓ ':'')+label,()=>{progress.dispatch({type:'settings',quality:key});updateHome();settings();},q===key?'primary':'secondary');b.setAttribute('aria-pressed',String(q===key));return b;});
 controls.push(button(progress.state.settings.reducedMotion?'Zapnúť animácie':'Obmedziť animácie',()=>{progress.dispatch({type:'settings',reducedMotion:!progress.state.settings.reducedMotion});updateHome();settings();}));
 openModal('Nastavenia','Kvalita 3D grafiky · zmena sa uplatní okamžite.',controls);
}
$('settings-btn').onclick=settings;$('game-settings').onclick=settings;
const full=$('fullscreen-toggle');full.hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen;
function syncFullscreen(){full.textContent=document.fullscreenElement?'Ukončiť celú obrazovku':'Celá obrazovka';}
document.addEventListener('fullscreenchange',syncFullscreen);
full.onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();globalThis.screen?.orientation?.unlock?.();}else{await document.documentElement.requestFullscreen();try{await globalThis.screen?.orientation?.lock?.('portrait');}catch{}}syncFullscreen();closePanel();}catch{full.textContent='Celá obrazovka nie je dostupná';}};

const orientation=globalThis.matchMedia?.('(orientation: landscape)');orientation?.addEventListener?.('change',()=>{if(orientation.matches){closePanel();closeModal();if(projectsPanel.open)projectsPanel.close();}});
let menuGeneration=0;async function mountMenuWorld(){const generation=++menuGeneration;const w=await createIsland($('world'),$('render-status'));if(generation!==menuGeneration||$('home').hidden){w.dispose();return;}world=w;world.update(progress.state);}
adventure=createAdventure({progress,onChange:updateHome,onRenovate:renovate,onTravel:closePanel});updateHome();void mountMenuWorld();

void registerOffline($('offline-status'),$('update-game'));
