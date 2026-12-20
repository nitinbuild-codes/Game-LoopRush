import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, stepMatch } from '../src/sim.js';
import { createGrid, getCell, setCell, territoryPercent } from '../src/grid.js';
import { closeLoop } from '../src/capture.js';

test('difficulty creates the requested number of opponents and timer', () => {
  for (const [difficulty, count] of [['easy', 2], ['medium', 4], ['hard', 6]]) {
    const state = createMatch({ difficulty, durationSeconds: 60 }, () => 0.5);
    assert.equal(state.players.length, count + 1);
    assert.equal(state.remainingSeconds, 60);
  }
});

test('match expires and ranks players by current territory', () => {
  const state = createMatch({ difficulty: 'easy', durationSeconds: 1 }, () => 0.5);
  stepMatch(state, 2, {});
  assert.equal(state.status, 'finished');
  assert.equal(state.results.length, 3);
  assert.ok(state.results[0].percent >= state.results[1].percent);
});

test('closing a loop fills enclosed cells and preserves live enemy trails', () => {
  const grid = createGrid(7, 7);
  const trail = [];
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) {
    if (x === 1 || x === 5 || y === 1 || y === 5) {
      trail.push({ x, y });
      setCell(grid, x, y, { trail: 0 });
    }
  }
  setCell(grid, 3, 3, { trail: 1 });
  closeLoop(grid, 0, trail);
  assert.equal(getCell(grid, 2, 2).owner, 0);
  assert.equal(getCell(grid, 3, 3).trail, 1);
  assert.equal(getCell(grid, 0, 0).owner, -1);
  assert.ok(territoryPercent(grid, 0) > 0);
});

test('movement leaves a trail and frame partitioning is consistent', () => {
  const a = createMatch({ difficulty: 'easy', durationSeconds: 60 }, () => 0.5);
  const b = createMatch({ difficulty: 'easy', durationSeconds: 60 }, () => 0.5);
  stepMatch(a, 1, { 0: { x: 1, y: 0 } });
  for (let i = 0; i < 10; i++) stepMatch(b, 0.1, { 0: { x: 1, y: 0 } });
  assert.deepEqual([a.players[0].x, a.players[0].y], [b.players[0].x, b.players[0].y]);
  assert.ok(a.players[0].trail.length > 0);
});
