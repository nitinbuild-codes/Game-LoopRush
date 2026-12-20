import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,stepMatch} from '../src/sim.js';
import {chooseBotCommand} from '../src/bots.js';
import {setCell} from '../src/grid.js';
test('bots build meaningful territory during a full match',()=>{
 let seed=42;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const s=createMatch({difficulty:'medium',durationSeconds:120},rng);
 for(let i=0;i<1200;i++){stepMatch(s,.1,{});s.events.length=0;}
 assert.ok(s.results.filter(r=>r.id!==0).some(r=>r.percent>10),'at least one rival should build a substantial territory');
});
test('hard bot keeps pursuing a nearby trail after leaving its land',()=>{
 const s=createMatch({difficulty:'hard'},()=>.5),p=s.players[1],victim=s.players[0];
 p.x=70;p.y=40;p.trail=[{x:69,y:40},{x:70,y:40}];p.route=[];
 setCell(s.grid,69,40,{owner:-1,trail:p.id});setCell(s.grid,70,40,{owner:-1,trail:p.id});
 victim.trail=[{x:70,y:38}];setCell(s.grid,70,38,{owner:-1,trail:victim.id});
 assert.deepEqual(chooseBotCommand(s,p.id,()=>.5),{x:0,y:-1});
});



test('hard bot follows a trail at the edge of its search range',()=>{
 const s=createMatch({difficulty:'hard'},()=>.5),p=s.players[1],victim=s.players[0];
 p.x=73;p.y=40;p.route=[];p.trail=[];
 for(const [x,y] of [[69,40],[70,40],[71,40],[72,40],[73,40]]){p.trail.push({x,y});setCell(s.grid,x,y,{owner:-1,trail:p.id});}
 victim.trail=[{x:73,y:34}];setCell(s.grid,73,34,{owner:-1,trail:victim.id});
 assert.deepEqual(chooseBotCommand(s,p.id,()=>.5),{x:0,y:-1});
});

