import test from 'node:test';
import assert from 'node:assert/strict';
import {collectPickup,claimBoom} from '../src/pickups.js';
import {createMatch} from '../src/sim.js';
import {loadProgress,finishMatch,buyCosmetic} from '../src/progress.js';
import {directionFromKey,directionFromPoint} from '../src/input.js';
import {requestTransitionAd} from '../src/platform.js';

test('three shield pickups spawn and claiming Boom relocates it',()=>{
  const s=createMatch({difficulty:'easy'},()=>0.25);
  assert.equal(s.pickups.length,3);
  assert.ok(s.pickups.every(item=>item.id==='shield'));
  collectPickup(s,0,'shield');assert.equal(s.players[0].effects.shield,true);
  const before={...s.boom};
  claimBoom(s,0,[before]);
  assert.notDeepEqual(s.boom,before);
  assert.equal(s.events.at(-1).type,'boom');
});
test('coins awarded once and cosmetics require funds',()=>{
  const p=loadProgress(null);
  finishMatch(p,{id:'match1',rank:1,percent:30,difficulty:'easy',durationSeconds:60});
  const coins=p.coins;assert.ok(coins>0);
  finishMatch(p,{id:'match1',rank:1,percent:30,difficulty:'easy',durationSeconds:60});
  assert.equal(p.coins,coins);
  assert.equal(buyCosmetic(p,'missing'),false);
});
test('invalid storage does not block play',()=>{
  assert.equal(loadProgress({getItem(){throw Error('blocked')}}).coins,0);
});
test('input maps keys and pointer to cardinal directions',()=>{
  assert.deepEqual(directionFromKey('ArrowUp'),{x:0,y:-1});
  assert.deepEqual(directionFromPoint(10,10,30,12),{x:-1,y:0});
});
test('missing or failed ads resolve',async()=>{
  await requestTransitionAd(null);
  await requestTransitionAd({ad:{requestAd(type,callbacks){callbacks.adError({code:'unfilled'})}}});
});

