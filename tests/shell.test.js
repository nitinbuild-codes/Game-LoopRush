import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('browser shell includes canvas, accessible controls and module entry',()=>{
 const html=readFileSync('index.html','utf8');
 assert.match(html,/<canvas[^>]+id="arena"/);
 assert.match(html,/type="module"/);
 assert.match(html,/Start match/i);
 assert.match(html,/Easy/);assert.match(html,/Medium/);assert.match(html,/Hard/);
});
