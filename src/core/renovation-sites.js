import {PROJECTS} from './projects.js?v=0.0.13.1';
import {isLand} from './economy.js?v=0.0.13.1';
// Work locations are on the navigable side of each project, not inside the model.
export const RENOVATION_SITES=Object.freeze({
 beach:{x:235,y:403},hut:{x:485,y:231},dock:{x:650,y:315},garden:{x:370,y:235},cafe:{x:568,y:415},
 'grove-path':{x:390,y:330},'grove-kitchen':{x:450,y:323},'grove-lodge':{x:332,y:211}
});
export const SITE_REACH=28;
export function nextSite(p,area){
 const project=PROJECTS[Object.keys(p.renovations).length];
 if(!project||(project.area||'bay')!==area||(area==='grove'&&!p.economy.grove))return null;
 return {...project,...RENOVATION_SITES[project.id],area};
}
export function atSite(site,position){
 return !!site&&!!position&&isLand(position.x,position.y)&&Math.hypot(position.x-site.x,position.y-site.y)<=SITE_REACH;
}
