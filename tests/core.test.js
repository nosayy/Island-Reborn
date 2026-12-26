import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MatchGame,createBoard,randomGenerator,matches,legalMove,adjacent} from '../src/core/match3.js';
import {LEVELS,PROJECTS} from '../src/core/levels.js';
import {freshProgress,balance,applyCommand,normalize,LocalRepository,ProgressService} from '../src/core/progress.js';
test('all levels have valid goals and playable initial boards across seeds',()=>{
 for(const level of LEVELS)for(let attempt=0;attempt<50;attempt++){
  assert.ok(Object.keys(level.goals).every(k=>Number(k)<level.types));const g=new MatchGame(level,attempt);
  assert.equal(g.board.length,level.size**2);assert.equal(matches(g.board,level.size).length,0);assert.ok(g.hint());
 }
});
test('no wraparound or out-of-range swaps',()=>{assert.equal(adjacent(5,6,6),false);assert.equal(adjacent(-1,0,6),false);assert.equal(adjacent(35,36,6),false);assert.equal(adjacent(0,6,6),true)});
test('cross match is deduplicated',()=>{const b=[0,1,0,1,1,1,0,1,0];assert.deepEqual(matches(b,3).sort((a,b)=>a-b),[1,3,4,5,7])});
test('invalid move preserves board and remaining moves',()=>{const g=new MatchGame(LEVELS[0]);const b=g.board.slice();assert.equal(g.swap(0,35).accepted,false);assert.deepEqual(g.board,b);assert.equal(g.moves,20)});
test('legal moves resolve cascades, consume one move, and preserve playable settled boards',()=>{
 for(const l of LEVELS)for(let a=0;a<15;a++){const g=new MatchGame(l,a);while(g.status==='playing'){const m=g.hint();assert.ok(m);const before=g.moves;const result=g.swap(...m);assert.ok(result.accepted);assert.equal(g.moves,before-1);assert.equal(matches(g.board,l.size).length,0);assert.ok(g.board.every(v=>Number.isInteger(v)&&v>=0&&v<l.types));assert.ok(g.score>0);}assert.ok(['won','lost'].includes(g.status));}
});
test('winning takes priority on final move and blocks further moves',()=>{const g=new MatchGame(LEVELS[0]);g.remaining={0:0};g.moves=1;assert.equal(g.swap(...g.hint()).status,'won');assert.equal(g.swap(0,1).accepted,false)});
test('level reward is sequential, unique and renovation debit is derived',()=>{let p=freshProgress();assert.equal(applyCommand(p,{type:'complete-level',id:2}),p);p=applyCommand(p,{type:'complete-level',id:1});assert.equal(balance(p),1);assert.equal(applyCommand(p,{type:'complete-level',id:1}),p);p=applyCommand(p,{type:'renovate',id:'beach',choice:1});assert.equal(balance(p),0);assert.equal(applyCommand(p,{type:'renovate',id:'hut',choice:0}),p);assert.equal(applyCommand(p,{type:'renovate',id:'beach',choice:0}),p)});
test('full campaign funds all projects',()=>{let p=freshProgress();for(const l of LEVELS)p=applyCommand(p,{type:'complete-level',id:l.id});for(const project of PROJECTS){if(project.area==='grove'&&!p.economy.grove)p=applyCommand(p,{type:'unlock-grove'});p=applyCommand(p,{type:'renovate',id:project.id,choice:0});}assert.equal(Object.keys(p.renovations).length,8);assert.equal(balance(p),0)});
test('invalid saves are sanitized and storage failures reported',()=>{assert.deepEqual(normalize({schema:9}),freshProgress());assert.deepEqual(normalize({schema:1,completed:[1,3,1],renovations:{beach:1,hut:0}}).completed,[1]);assert.equal(normalize({schema:1,completed:[],renovations:{beach:0}}).renovations.beach,undefined);const service=new ProgressService(new LocalRepository({getItem(){return 'broken'},setItem(){throw Error()}}));assert.equal(service.saved,false);assert.ok(service.dispatch({type:'complete-level',id:1}));assert.equal(service.saved,false)});
test('progress round trips with revision and choice',()=>{const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};const s=new ProgressService(new LocalRepository(storage));s.dispatch({type:'complete-level',id:1});s.dispatch({type:'renovate',id:'beach',choice:1});const loaded=new ProgressService(new LocalRepository(storage));assert.deepEqual(loaded.state,s.state);assert.equal(loaded.saved,true)});
