// Story narrative and one-time quest/delivery rewards. Conditions are evaluated from the actual saved world.
export const CHARACTERS={
 mara:{name:'Mara',role:'Správkyňa ostrova',avatar:'M',color:'#e4a66f'},
 teo:{name:'Teo',role:'Lodník a remeselník',avatar:'T',color:'#67b7b9'},
 lina:{name:'Lina',role:'Pestovateľka',avatar:'L',color:'#8fbf72'},
 nika:{name:'Nika',role:'Šéfkuchárka',avatar:'N',color:'#d991a8'},
 ari:{name:'Ari',role:'Recepčný',avatar:'A',color:'#92a8d7'}
};
export const QUESTS=[
 {id:'arrival',who:'mara',title:'Návrat do zátoky',line:'Búrka rozbila ostrov, ale nie jeho ducha. Začnime plážou.',goal:'Obnov pláž.',reward:8,check:p=>Object.hasOwn(p.renovations,'beach')},
 {id:'first-customer',who:'nika',title:'Prvý nápoj',line:'Keď sa turista usmeje, ostrov znovu ožíva. Priprav niečo osviežujúce.',goal:'Obslúž prvého turistu.',reward:10,check:p=>p.economy.served>=1},
 {id:'pier',who:'teo',title:'Cesta cez more',line:'Staré mólo bolo kedysi bránou do sveta. Obnovíme ho.',goal:'Oprav mólo.',reward:18,check:p=>Object.hasOwn(p.renovations,'dock')},
 {id:'grove',who:'lina',title:'Zabudnutý sad',line:'Za kopcom ešte rastú mangovníky. Nájdime bezpečnú cestu.',goal:'Odomkni mangový sad.',reward:20,check:p=>p.economy.grove},
 {id:'team',who:'nika',title:'Pomocné ruky',line:'Samotný človek nezvládne všetko. Daj prácu miestnym.',goal:'Zamestnaj kuchára a predavača.',reward:24,check:p=>p.economy.resort.staff.length===2},
 {id:'lodge',who:'mara',title:'Miesto na oddych',line:'Zátoka už nie je opustená. Dokončime aj pokojný kút sadu.',goal:'Dokonči altánok v sade.',reward:30,check:p=>Object.hasOwn(p.renovations,'grove-lodge')},
 {id:'hotel',who:'ari',title:'Prvá noc v lagúne',line:'Máme pripravené dve izby. Teraz potrebujeme prvých hostí.',goal:'Otvor hotel v lagúne.',reward:35,check:p=>p.economy.hotel.open},
 {id:'stays',who:'ari',title:'Hostia sa vracajú',line:'Dobrý pobyt znamená čistú izbu a pozornú obsluhu.',goal:'Dokonči 3 hotelové pobyty.',reward:48,check:p=>p.economy.hotel.stays>=3},
 {id:'full-hotel',who:'mara',title:'Ostrov nových začiatkov',line:'To, čo bolo kedysi zničené, sa stáva domovom pre ďalších ľudí.',goal:'Rozšír hotel na 4 izby.',reward:72,check:p=>p.economy.hotel.rooms.length===4}
];
export const DELIVERIES=[
 {id:'pier-picnic',who:'teo',title:'Piknik pri móle',needs:{coconut:3,juice:2},reward:24,check:p=>Object.hasOwn(p.renovations,'dock')},
 {id:'garden-crate',who:'lina',title:'Košík pre záhradníkov',needs:{mango:4,lime:3},reward:34,check:p=>p.economy.grove},
 {id:'taste-flight',who:'nika',title:'Ochutnávka tropického menu',needs:{salad:3,smoothie:2,juice:2},reward:65,check:p=>p.economy.grove},
 {id:'welcome-baskets',who:'ari',title:'Uvítacie koše do izieb',needs:{salad:2,smoothie:2,coconut:3},reward:56,check:p=>p.economy.hotel.open},
 {id:'lagoon-festival',who:'mara',title:'Slávnosť pri lagúne',needs:{juice:4,salad:4,smoothie:4,mango:4},reward:120,check:p=>p.economy.hotel.stays>=8}
];
const MAX=100000000;
export function freshStory(){return {quests:[],deliveries:[]};}
export function normalizeStory(raw){
 const s=freshStory(),quests=new Set(Array.isArray(raw?.quests)?raw.quests:[]),deliveries=new Set(Array.isArray(raw?.deliveries)?raw.deliveries:[]);
 for(const q of QUESTS){if(!quests.has(q.id))break;s.quests.push(q.id);}
 s.deliveries=DELIVERIES.filter(d=>deliveries.has(d.id)).map(d=>d.id);return s;
}
export function currentQuest(p){return QUESTS.find(q=>!p.story.quests.includes(q.id))??null;}
export function questInfo(p,q){return !!q&&currentQuest(p)?.id===q.id&&q.check(p)&&p.economy.coins<=MAX-q.reward;}
export function deliveryInfo(p,d){return !!d&&!p.story.deliveries.includes(d.id)&&d.check(p)&&p.economy.coins<=MAX-d.reward&&Object.entries(d.needs).every(([k,n])=>p.economy.inventory[k]>=n);}
export function claimQuest(p,id){const q=QUESTS.find(q=>q.id===id);if(!questInfo(p,q))return false;p.story.quests.push(id);p.economy.coins+=q.reward;return true;}
export function claimDelivery(p,id){const d=DELIVERIES.find(d=>d.id===id);if(!deliveryInfo(p,d))return false;for(const [k,n] of Object.entries(d.needs))p.economy.inventory[k]-=n;p.economy.coins+=d.reward;p.story.deliveries.push(id);return true;}

// Unlocked renovation points are derived from unique claimed tasks, never paid twice.
export function storyPoints(story){const s=normalizeStory(story);return s.quests.length+2*s.deliveries.length;}
