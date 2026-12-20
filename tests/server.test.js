import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
test('static server serves the game and modules',async()=>{
 const port=43000+Math.floor(Math.random()*10000);
 const child=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 try{
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('server exited')})]);
  const base='http://127.0.0.1:'+port;
  const page=await fetch(base,{signal:AbortSignal.timeout(4000)});
  assert.equal(page.status,200);const html=await page.text();
  assert.match(html,/Loop<br><span>Rush/);assert.doesNotMatch(html,/<footer\b/i);
  const module=await fetch(base+'/src/main.js',{signal:AbortSignal.timeout(4000)});
  assert.equal(module.status,200);assert.match(module.headers.get('content-type'),/javascript/);
  assert.equal((await fetch(base+'/.git/config')).status,403);
 }finally{child.kill();}
});
