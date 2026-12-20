import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch} from '../src/sim.js';
import {setCell} from '../src/grid.js';
test('safe return near an enemy emits one close escape event',()=>{
 const s=createMatch({difficulty:'easy'},()=>.5),p=s.players[0];
 const path=[{x:17,y:14},{x:18,y:14},{x:18,y:15},{x:17,y:15}];
 p.x=17;p.y=15;p.trail=path;p.credit=1;
 for(const c of path)setCell(s.grid,c.x,c.y,{owner:-1,trail:0});
 s.players[1].x=19;s.players[1].y=15;
 stepMatch(s,1/12,{0:{x:-1,y:0}});
 assert.equal(s.events.filter(e=>e.id===0&&e.type==='escape').length,1);
 assert.equal(s.events.filter(e=>e.id===0&&e.type==='capture').length,1);
});
