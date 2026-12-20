import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch} from '../src/sim.js';
import {getCell,territoryPercent,setCell} from '../src/grid.js';
import {finishMatch,loadProgress,saveProgress} from '../src/progress.js';

test('Boom starts on neutral land away from starting bot areas',()=>{
 const s=createMatch({difficulty:'hard'},()=>0.5);
 assert.equal(getCell(s.grid,s.boom.x,s.boom.y).owner,-1);
 assert.equal(s.players.some(p=>p.x===s.boom.x&&p.y===s.boom.y),false);
});
test('capturing Boom emits its burst event in the loop closing step',()=>{
 const s=createMatch({difficulty:'easy'},()=>0.25),p=s.players[0],x0=38,x1=42,y0=28,y1=32;
 const loop=[];
 for(let x=x0;x<=x1;x++){loop.push({x,y:y0},{x,y:y1});}
 for(let y=y0+1;y<y1;y++){loop.push({x:x0,y},{x:x1,y});}
 for(const cell of loop)setCell(s.grid,cell.x,cell.y,{owner:-1,trail:p.id});
 p.x=x1;p.y=30;p.prevX=x1;p.prevY=30;p.trail=loop;p.credit=1;
 s.boom={x:40,y:30};setCell(s.grid,x1+1,30,{owner:p.id,trail:-1});
 stepMatch(s,1/12,{0:{x:1,y:0}});
 assert.ok(s.events.some(event=>event.type==='boom'&&event.id===p.id));
 assert.notDeepEqual(s.boom,{x:40,y:30});
});
test('touching Boom blasts immediately during movement',()=>{
 const s=createMatch({difficulty:'easy'},()=>0.25),p=s.players[0];
 s.boom={x:30,y:30};p.x=29;p.y=30;p.credit=0;
 stepMatch(s,1/12,{0:{x:1,y:0}});
 assert.ok(s.events.some(event=>event.type==='boom'&&event.id===p.id&&event.x===30&&event.y===30));
 assert.notDeepEqual(s.boom,{x:30,y:30});
});
test('crossing an exposed rival trail immediately knocks them out and continues the attacker',()=>{
 const s=createMatch({difficulty:'easy'},()=>0.5),victim=s.players[1],attacker=s.players[0];
 victim.x=30;victim.y=30;victim.trail=[{x:31,y:30}];
 setCell(s.grid,31,30,{owner:-1,trail:victim.id});
 attacker.x=31;attacker.y=29;attacker.dir={x:0,y:1};attacker.credit=0;
 stepMatch(s,1/12,{0:{x:0,y:1}});
 assert.equal(attacker.y,30);
 assert.equal(s.events.some(event=>event.type==='elimination'&&event.id===victim.id&&event.killerId===attacker.id),true);
 assert.equal(getCell(s.grid,31,30).trail,attacker.id);
});
test('shield blocks an attack while preserving the rival trail and territory',()=>{
 const s=createMatch({difficulty:'easy'},()=>0.5),victim=s.players[1],attacker=s.players[0];
 victim.x=30;victim.y=30;victim.trail=[{x:31,y:30}];
 setCell(s.grid,31,30,{owner:-1,trail:victim.id});
 const landBefore=territoryPercent(s.grid,victim.id);
 victim.effects.shield=true;attacker.x=31;attacker.y=29;attacker.dir={x:0,y:1};attacker.credit=1;
 stepMatch(s,1/12,{0:{x:0,y:1}});
 assert.equal(victim.effects.shield,undefined);
 assert.equal(victim.effects.grace>0,true);
 assert.equal(attacker.y,29);
 assert.deepEqual(victim.trail,[{x:31,y:30}]);
 assert.equal(getCell(s.grid,31,30).trail,victim.id);
 assert.equal(territoryPercent(s.grid,victim.id),landBefore);
});
test('progress can be saved and loaded with an in-memory storage adapter',()=>{
 let raw=null;const store={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
 const p=loadProgress(store);
 finishMatch(p,{id:'same',rank:1,percent:35,difficulty:'medium',durationSeconds:120});
 saveProgress(p,store);
 const q=loadProgress(store);
 assert.equal(q.coins,p.coins);
 assert.equal(q.best['medium:120'],35);
});


