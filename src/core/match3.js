export function randomGenerator(seed) {
 let n=seed>>>0;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
export function adjacent(a,b,w){return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<w*w&&b<w*w&&Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))===1}
export function matches(board,w){
 const found=new Set();
 for(let r=0;r<w;r++)for(let c=0;c<w;c++){
  const i=r*w+c,v=board[i]; if(v==null)continue;
  if(c+2<w&&board[i+1]===v&&board[i+2]===v){let j=c;while(j<w&&board[r*w+j]===v)found.add(r*w+j++);}
  if(r+2<w&&board[i+w]===v&&board[i+2*w]===v){let j=r;while(j<w&&board[j*w+c]===v)found.add(j++*w+c);}
 }
 return [...found];
}
function exchange(board,a,b){[board[a],board[b]]=[board[b],board[a]]}
export function legalMove(board,w){
 for(let a=0;a<board.length;a++)for(const b of [a+1,a+w]){
  if(!adjacent(a,b,w)||board[a]===board[b])continue;
  const copy=board.slice();exchange(copy,a,b);
  if(matches(copy,w).length)return [a,b];
 }
 return null;
}
export function createBoard(w,types,rng){
 for(let tries=0;tries<200;tries++){
  const board=[];
  for(let i=0;i<w*w;i++){
   const choices=Array.from({length:types},(_,j)=>j).filter(v=>!(i%w>=2&&board[i-1]===v&&board[i-2]===v)&&!(i>=2*w&&board[i-w]===v&&board[i-2*w]===v));
   board.push(choices[Math.floor(rng()*choices.length)]);
  }
  if(legalMove(board,w))return board;
 }
 throw Error('Unable to generate playable board');
}
function collapse(board,w,types,rng){
 for(let c=0;c<w;c++){
  let dest=w-1;
  for(let r=w-1;r>=0;r--)if(board[r*w+c]!=null)board[dest--*w+c]=board[r*w+c];
  while(dest>=0)board[dest--*w+c]=Math.floor(rng()*types);
 }
}
export class MatchGame {
 constructor(level,attempt=0){
  this.level=level;this.rng=randomGenerator(level.seed+attempt*1543);this.board=createBoard(level.size,level.types,this.rng);
  this.sand=Array(level.size**2).fill(0);this.waves=Array(level.size**2).fill(false);
  for(const i of level.reef?.sand??[])this.sand[i]=level.reef.double?2:1;
  for(const i of level.reef?.waves??[])this.waves[i]=true;
  this.moves=level.moves;this.remaining={...level.goals};if(level.reef)this.remaining.sand=this.sand.reduce((a,b)=>a+b,0);this.score=0;this.status='playing';
 }
 hint(){return legalMove(this.board,this.level.size)}
 swap(a,b){
  if(this.status!=='playing'||!adjacent(a,b,this.level.size))return {accepted:false,frames:[]};
  const {size:w,types}=this.level,board=this.board.slice();exchange(board,a,b);
  let group=matches(board,w);
  if(!group.length)return {accepted:false,frames:[]};
  this.moves--;const snapshot=(cleared=[])=>({board:board.slice(),cleared,sand:this.sand.slice(),waves:this.waves.slice()});const frames=[snapshot()];let chain=0,bursts=0;
  while(group.length){
   chain++;
   const clearing=new Set(group);
   for(const i of clearing){if(!this.waves[i])continue;this.waves[i]=false;bursts++;const r=Math.floor(i/w),c=i%w;for(let y=Math.max(0,r-1);y<=Math.min(w-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(w-1,c+1);x++)clearing.add(y*w+x);}
   group=[...clearing];frames.push(snapshot(group.slice()));
   for(const i of group)if(this.sand[i]>0){this.sand[i]--;this.remaining.sand--;}
   for(const i of group){const tile=board[i];if(Object.hasOwn(this.remaining,tile))this.remaining[tile]=Math.max(0,this.remaining[tile]-1);board[i]=null;}
   this.score+=group.length*10*chain;
   collapse(board,w,types,this.rng);group=matches(board,w);
   if(chain>=100&&group.length){board.splice(0,board.length,...createBoard(w,types,this.rng));break;}
  }
  let shuffled=false;
  if(Object.values(this.remaining).every(v=>v===0))this.status='won';
  else if(this.moves===0)this.status='lost';
  else if(!legalMove(board,w)){board.splice(0,board.length,...createBoard(w,types,this.rng));shuffled=true;}
  this.board=board;frames.push(snapshot());
  return {accepted:true,frames,chain,bursts,shuffled,status:this.status};
 }
}
