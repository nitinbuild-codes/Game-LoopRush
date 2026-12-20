import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch} from '../src/sim.js';
import {getCell} from '../src/grid.js';
test('player leaves owned land and draws an exposed trail',()=>{
 const s=createMatch({difficulty:'easy'},()=>.5);
 for(let i=0;i<5;i++)stepMatch(s,1,{0:{x:1,y:0}});
 assert.ok(s.players[0].trail.length>0);
 assert.notEqual(getCell(s.grid,s.players[0].x,s.players[0].y).owner,0);
});
test('player stops at the map edge instead of leaving the grid',()=>{
 const s=createMatch({difficulty:'easy'},()=>.5),p=s.players[0];
 p.x=s.grid.width-1;p.y=30;p.credit=1;p.trail=[];
 stepMatch(s,1/12,{0:{x:1,y:0}});
 assert.equal(p.x,s.grid.width-1);
 assert.equal(p.y,30);
});
