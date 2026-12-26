export const TILES = [
  {name:'Mušľa',icon:'🐚',color:'coral'},
  {name:'Kokos',icon:'🥥',color:'amber'},
  {name:'Ibištek',icon:'🌺',color:'pink'},
  {name:'Limeta',icon:'🍋',color:'lime'},
  {name:'Morský kameň',icon:'💎',color:'blue'},
  {name:'List',icon:'🌿',color:'green'}
];
const designs = [
 [6,4,20,{0:12,1:12}], [7,4,21,{2:15,3:15}], [7,5,24,{0:18,4:15}],
 [7,5,24,{1:18,3:18}], [7,5,25,{2:20,4:18}], [8,5,25,{0:22,1:20}],
 [8,6,28,{3:20,5:18}], [8,6,28,{2:22,4:20}], [8,6,29,{0:24,5:20}],
 [8,6,30,{1:24,3:24}], [8,6,30,{2:24,4:24,5:12}], [8,6,32,{0:25,1:25,3:20}]
];
export const LEVELS = designs.map(([size,types,moves,goals],i)=>({id:i+1,size,types,moves,goals,seed:98123+i*703}));
export const PROJECTS = [
 {id:'beach',name:'Vyčistiť pláž',description:'Odstráň naplavené drevo a odpad.',cost:1,choices:['Zlatý piesok','Korálová zátoka']},
 {id:'hut',name:'Obnoviť chatku',description:'Prvé bezpečné miesto na ostrove.',cost:2,choices:['Palmová strecha','Modrá strecha']},
 {id:'dock',name:'Opraviť mólo',description:'Priprav bezpečný prístup od mora.',cost:2,choices:['Svetlé drevo','Tmavé drevo']},
 {id:'garden',name:'Vysadiť tropickú záhradu',description:'Vráť farby a vôňu ostrovu.',cost:3,choices:['Ibišteky','Orchidey']},
 {id:'cafe',name:'Otvoriť plážový bar',description:'Prvé miesto pre budúcich hostí.',cost:4,choices:['Lagúna','Mango']}
];
