import {LEVELS,PROJECTS} from './levels.js';
import {freshEconomy,normalizeEconomy,contractStars,economyAction,economyTick} from './economy.js';
export const SAVE_KEY='island-reborn:progress:v1';
export function freshProgress(){return {schema:1,revision:0,completed:[],renovations:{},economy:freshEconomy(),settings:{reducedMotion:false}}}
export function balance(p){return p.completed.length+contractStars(p.economy??freshEconomy())-Object.keys(p.renovations).reduce((sum,id)=>sum+(PROJECTS.find(x=>x.id===id)?.cost||0),0)}
export function normalize(raw){
 if(!raw||raw.schema!==1)return freshProgress();
 const p=freshProgress();
 p.revision=Number.isSafeInteger(raw.revision)&&raw.revision>=0?raw.revision:0;
 p.economy=normalizeEconomy(raw.economy);
 const completed=new Set(Array.isArray(raw.completed)?raw.completed:[]);
 for(const level of LEVELS){if(!completed.has(level.id))break;p.completed.push(level.id);}
 for(const project of PROJECTS){
  const choice=raw.renovations?.[project.id];
  if(!Number.isInteger(choice)||choice<0||choice>=project.choices.length||balance(p)<project.cost)break;
  p.renovations[project.id]=choice;
 }
 p.settings.reducedMotion=raw.settings?.reducedMotion===true;return p;
}
// Pure commands form a future server-authoritative boundary. Client saves are not trusted multiplayer state.
export function applyCommand(p,command){
 const next=normalize(p);
 switch(command.type){
  case 'complete-level':{
   if(!LEVELS.some(l=>l.id===command.id)||command.id!==next.completed.length+1)return p;
   next.completed.push(command.id);break;
  }
  case 'renovate':{
   const project=PROJECTS[Object.keys(next.renovations).length];
   if(!project||project.id!==command.id||!Number.isInteger(command.choice)||!project.choices[command.choice]||balance(next)<project.cost)return p;
   next.renovations[project.id]=command.choice;break;
  }
  case 'resort-tick':{const updated=economyTick(next.economy);if(!updated)return p;next.economy=updated;break;}
  case 'economy-action':{const updated=economyAction(next.economy,command);if(!updated)return p;next.economy=updated;break;}
  case 'settings': next.settings.reducedMotion=command.reducedMotion===true;break;
  default:return p;
 }
 next.revision++;return next;
}
export class LocalRepository {
 constructor(storage){this.storage=storage}
 load(){try{return {progress:normalize(JSON.parse(this.storage.getItem(SAVE_KEY))),error:false}}catch{return {progress:freshProgress(),error:true}}}
 save(progress){try{this.storage.setItem(SAVE_KEY,JSON.stringify(progress));return true}catch{return false}}
}
export class ProgressService {
 constructor(repository){this.repository=repository;const loaded=repository.load();this.state=loaded.progress;this.saved=!loaded.error}
 dispatch(command){const next=applyCommand(this.state,command);if(next===this.state)return false;this.state=next;this.saved=this.repository.save(next);return true;}
}
