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
designs.push(
 [7,5,28,{0:14,2:14}], [7,5,30,{1:16,3:16}], [8,5,32,{2:18,4:18}],
 [8,6,35,{0:18,5:18}], [8,6,37,{1:20,3:20}], [8,6,40,{2:22,4:22}]
);
const reefLayouts=[
 {sand:[17,18,24,25],waves:[23]},
 {sand:[9,10,16,17,23,24],waves:[16,31]},
 {sand:[18,19,26,27,34,35],waves:[27,43]},
 {sand:[18,21,26,29,34,37,42,45],waves:[27,36],double:true},
 {sand:[9,14,18,21,26,29,34,37],waves:[18,45],double:true},
 {sand:[18,19,20,26,27,28,34,35,36,44],waves:[19,35,52],double:true}
];
export const LEVELS = designs.map(([size,types,moves,goals],i)=>({id:i+1,size,types,moves,goals,seed:98123+i*703,...(i>=12?{reef:reefLayouts[i-12]}:{})}));
export const PROJECTS = [
 {id:'beach',name:'Vyčistiť pláž',description:'Odstráň naplavené drevo a odpad.',cost:1,choices:['Zlatý piesok','Korálová zátoka']},
 {id:'hut',name:'Obnoviť chatku',description:'Prvé bezpečné miesto na ostrove.',cost:2,choices:['Palmová strecha','Modrá strecha']},
 {id:'dock',name:'Opraviť mólo',description:'Priprav bezpečný prístup od mora.',cost:2,choices:['Svetlé drevo','Tmavé drevo']},
 {id:'garden',name:'Vysadiť tropickú záhradu',description:'Vráť farby a vôňu ostrovu.',cost:3,choices:['Ibišteky','Orchidey']},
 {id:'cafe',name:'Otvoriť plážový bar',description:'Prvé miesto pre budúcich hostí.',cost:4,choices:['Lagúna','Mango']},
 {id:'grove-path',name:'Obnoviť chodník v sade',description:'Sprístupni ovocný sad.',cost:2,area:'grove',choices:['Kamenný chodník','Drevený chodník']},
 {id:'grove-kitchen',name:'Obnoviť kuchyňu v sade',description:'Vytvor tropickú kuchyňu.',cost:2,area:'grove',choices:['Papája','Morská modrá']},
 {id:'grove-lodge',name:'Postaviť oddychový altánok',description:'Miesto na oddych pri vodopáde.',cost:2,area:'grove',choices:['Bambus','Biely altánok']}
];
