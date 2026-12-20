import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('game uses the selected dark Loop Rush palette',()=>{
 const css=readFileSync('src/styles.css','utf8');
 const renderer=readFileSync('src/render.js','utf8');
 const html=readFileSync('index.html','utf8');
 assert.match(css,/color-scheme:\s*light/);
 assert.match(css,/--ref-teal:\s*#193c3a/i);
 assert.match(css,/setup h1\{line-height:\.98;margin-bottom:28px\}/);
 assert.match(html,/fill="#0a2528"/i);
 assert.match(renderer,/#35aeea/i);
 assert.match(renderer,/#f77965/i);
});
