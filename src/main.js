import {createMatch,stepMatch} from './sim.js';
import {territoryPercent} from './grid.js';
import {render,fitView,COLORS,chooseRivalColors} from './render.js';
import {createInput} from './input.js';
import {loadProgress,saveProgress,finishMatch,CATALOG} from './progress.js';
import {playSound} from './audio.js';
import {requestTransitionAd,gameplayStart,gameplayStop,initPlatform} from './platform.js';
import {$,showScreen,formatTime,renderResults,renderShop} from './ui.js';
const canvas=$('arena'),ctx=canvas.getContext('2d');
let storage;try{storage=window.localStorage;}catch{}
const progress=loadProgress(storage);
let settings={difficulty:'medium',durationSeconds:120},state=null,input=null,view=null,appearance=null,screen='menu',paused=false,muted=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let last=0,hudTime=0,toastUntil=0,platform=null,platformMuted=false,adPending=false,serial=0,pulses=[],sparks=[];
const sound=event=>playSound(event,muted||platformMuted);
function refreshSound(){
  $('soundBtn').innerHTML=(muted||platformMuted?'♫ <span>Sound off</span>':'♫ <span>Sound on</span>');
  $('soundBtn').setAttribute('aria-pressed',String(!muted&&!platformMuted));$('muteCheck').checked=muted||platformMuted;
}
function refreshCoins(){$('menuCoins').textContent=progress.coins;}
function matchAppearance(rivalCount){
  const color=id=>CATALOG.find(item=>item.id===id)?.color;
  const trailColor=color(progress.equipped.trail)||COLORS[0];
  const territoryColor=color(progress.equipped.territory)||trailColor;
  const skinColor=color(progress.equipped.skin)||COLORS[0];
  const rivalColors=chooseRivalColors([trailColor,territoryColor,skinColor],rivalCount,[trailColor,territoryColor]);
  return {trailColor,territoryColor,skinColor,trailEffect:progress.equipped.trail||'cyan',skinEffect:progress.equipped.skin||'cyan',territoryEffect:progress.equipped.territory||'default',rivalColors,pilotColors:[trailColor,...rivalColors]};
}
function go(name){screen=name;document.body.dataset.screen=name;showScreen(name);refreshCoins();}
function menu(){
  if(screen==='game')gameplayStop(platform);
  input?.dispose();input=null;state=null;paused=false;last=0;$('pauseOverlay').hidden=true;go('menu');
}
function resize(){
  if(!state||screen!=='game')return;
  const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);view=fitView(r.width,r.height,state.grid);
}
function playerPoint(){
  if(!state||!view)return null;const p=state.players[0];
  return {x:view.x+(p.x+.5)*view.cell,y:view.y+(p.y+.5)*view.cell};
}
function attachInput(){input?.dispose();input=createInput(canvas,playerPoint);}
function start(){
  if(adPending)return;
  input?.dispose();state=createMatch(settings);appearance=matchAppearance(state.players.length-1);pulses=[];sparks=[];paused=false;last=0;hudTime=0;
  $('pauseOverlay').hidden=true;go('game');resize();attachInput();gameplayStart(platform);
  $('toast').textContent='Capture land · Touch Boom for a blast bonus';$('toast').classList.add('visible');toastUntil=performance.now()+2600;
}
function pause(){
  if(screen!=='game'||paused)return;
  paused=true;input?.dispose();input=null;$('pauseOverlay').hidden=false;gameplayStop(platform);
}
function resume(){
  if(!paused||screen!=='game')return;
  paused=false;last=0;$('pauseOverlay').hidden=true;attachInput();gameplayStart(platform);
}
function finish(){
  input?.dispose();input=null;gameplayStop(platform);
  const result=state.results.find(r=>r.id===0);
  const id=Date.now().toString(36)+'-'+(++serial)+'-'+Math.random().toString(36).slice(2);
  const coins=finishMatch(progress,{...result,id,difficulty:settings.difficulty,durationSeconds:settings.durationSeconds});
  saveProgress(progress,storage);
  const best=progress.best[settings.difficulty+':'+settings.durationSeconds]||0;
  const rows=state.results.map(row=>({...row,color:appearance?.pilotColors[row.id]||COLORS[row.id%COLORS.length]}));
  renderResults(result,rows,coins,best,async()=>{
    if(adPending)return;
    adPending=true;
    try{await requestTransitionAd(platform);}finally{adPending=false;start();}
  },menu);
  go('results');
}
function updateEffectBadges(p){
  const active=[];
  if(p.effects.shield)active.push(['shield','S','Shield ready']);
  const badges=active.map(([type,icon,label])=>{
    const badge=document.createElement('span');badge.className='ability-badge '+type;
    const mark=document.createElement('i');
    if(type==='shield'){
      mark.setAttribute('aria-hidden','true');
      const glyph=document.createElementNS('http://www.w3.org/2000/svg','svg');glyph.setAttribute('viewBox','0 0 48 48');glyph.setAttribute('class','shield-glyph');
      const shieldParts=[
        ['M24 3 43 10.5v12.7C43 34 35 42 24 46 13 42 5 34 5 23.2V10.5L24 3Z','#343c4e','#171b27','2.5'],
        ['M24 7 39 13v10.2c0 8.4-6 15.4-15 18.2-9-2.8-15-9.8-15-18.2V13l15-6Z','#596573','#303746','1.3'],
        ['M24 12 35.5 16.5v6.6c0 6.4-4.2 11.6-11.5 14-7.3-2.4-11.5-7.6-11.5-14v-6.6L24 12Z','#292d40','#ff8724','2.6'],
        ['M24 1 31 7l-2.3 9L24 19l-4.7-3L17 7l7-6Z','#ffb21a','#ffe26a','1.6']
      ];
      for(const [d,fill,stroke,width] of shieldParts){const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);path.setAttribute('fill',fill);path.setAttribute('stroke',stroke);path.setAttribute('stroke-width',width);path.setAttribute('stroke-linejoin','round');glyph.append(path);}
      const gemHighlight=document.createElementNS('http://www.w3.org/2000/svg','path');gemHighlight.setAttribute('d','M24 3 27.4 7l-1.6 7.1-1.8 1.2V3Z');gemHighlight.setAttribute('fill','#ffe26a');glyph.append(gemHighlight);
      mark.append(glyph);
    }else mark.textContent=icon;
    const text=document.createElement('span');text.textContent=label;
    badge.append(mark,text);return badge;
  });
  $('effects').replaceChildren(...badges);
}
function rankedPlayers(){
  return state.players.map(p=>({id:p.id,percent:territoryPercent(state.grid,p.id)}))
    .sort((a,b)=>b.percent-a.percent||a.id-b.id);
}
function updateLeaderboard(players){
  const rows=players.map(player=>{
    const rank=1+players.filter(other=>other.percent>player.percent).length;
    const row=document.createElement('li');row.className='leaderboard-row'+(player.id===0?' you':'');
    row.style.setProperty('--pilot-color',appearance?.pilotColors[player.id]||COLORS[player.id%COLORS.length]);
    const number=document.createElement('span');number.className='leaderboard-rank';number.textContent=String(rank);
    const name=document.createElement('span');name.className='leaderboard-name';name.textContent=player.id===0?'You':'Rival '+player.id;
    const percent=document.createElement('b');percent.className='leaderboard-percent';percent.textContent=player.percent.toFixed(1)+'%';
    row.append(number,name,percent);return row;
  });
  $('leaderboard').replaceChildren(...rows);
}
function hud(){
  const p=state.players[0],players=rankedPlayers(),percent=players.find(q=>q.id===0).percent;
  const rank=1+players.filter(q=>q.percent>percent).length;
  $('clock').textContent=formatTime(state.remainingSeconds);$('percent').textContent=percent.toFixed(1)+'%';
  $('rank').textContent='#'+rank;$('gameCoins').textContent=progress.coins;
  $('bestPercent').textContent=(progress.best[settings.difficulty+':'+settings.durationSeconds]||0).toFixed(1)+'%';
  $('knockouts').textContent='x'+state.knockouts;
  $('landFill').style.width=Math.min(100,percent)+'%';
  $('landFill').parentElement.setAttribute('aria-valuenow',percent.toFixed(1));
  updateEffectBadges(p);
  updateLeaderboard(players);
}
function burstCapture(event,now){
  const cells=event.cells||[];if(!cells.length)return;
  const color=event.id===0
    ? appearance?.territoryColor||'#a8df63'
    : appearance?.rivalColors[event.id-1]||COLORS[event.id%COLORS.length];
  const count=Math.min(30,Math.max(8,Math.ceil(Math.sqrt(cells.length)*1.7)));
  for(let i=0;i<count;i++){
    const cell=cells[Math.floor(Math.random()*cells.length)],angle=Math.random()*Math.PI*2,speed=2.5+Math.random()*5;
    sparks.push({x:cell.x+.5,y:cell.y+.5,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-1.4,rotation:Math.random()*Math.PI,spin:(Math.random()-.5)*8,color,at:now,duration:420+Math.random()*300});
  }
  if(sparks.length>180)sparks=sparks.slice(-180);
}
function burstBoom(event,now){
  const x=event.x+.5,y=event.y+.5;
  pulses.push({at:now,x,y,color:'#fff4b0',kind:'boom-flash',duration:170});
  pulses.push({at:now,x,y,r:7,color:'#ffb42c',kind:'boom',duration:520});
  const colors=['#fff6bd','#ffe342','#ff9f2f','#ff5638'];
  for(let i=0;i<28;i++){
    const angle=Math.PI*2*i/28+(Math.random()-.5)*.12,speed=3.8+Math.random()*6.5;
    sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,rotation:Math.random()*Math.PI,spin:(Math.random()-.5)*9,color:colors[i%colors.length],at:now,duration:260+Math.random()*250});
  }
  if(sparks.length>180)sparks=sparks.slice(-180);
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=last?Math.min(.1,Math.max(0,(now-last)/1000)):0;last=now;
  if(screen!=='game'||!state||paused||adPending)return;
  stepMatch(state,dt,{0:input?.readCommand()});
  for(const event of state.events.splice(0)){
    if(event.type==='capture'&&event.cells?.length){
      burstCapture(event,now);
      if(event.id===0){
        sound('capture');
        const xs=event.cells.map(c=>c.x),ys=event.cells.map(c=>c.y);
        pulses.push({at:now,x:(Math.min(...xs)+Math.max(...xs)+1)/2,y:(Math.min(...ys)+Math.max(...ys)+1)/2,r:Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))/2+2,color:'#8df4ff'});
        $('toast').textContent=event.count>=40?'Huge capture!':event.count>=16?'Great capture!':'Land claimed!';
        $('toast').classList.add('visible');toastUntil=now+1100;
      }
      continue;
    }
    if(event.type==='elimination'){
      if(event.killerId===0){
        state.knockouts++;
        sound('elimination');
        $('toast').textContent='Rival knocked out!';$('toast').classList.add('visible');toastUntil=now+1200;
      }else if(event.id===0){
        sound('elimination');
        $('toast').textContent='Respawned · Your land is back';$('toast').classList.add('visible');toastUntil=now+1400;
      }
      continue;
    }
    if(event.type==='boom'){
      burstBoom(event,now);
      if(event.id===0){sound('boom');$('toast').textContent='Boom collected · bonus land blasted open';$('toast').classList.add('visible');toastUntil=now+1500;}
      continue;
    }
    if(event.id!==0)continue;
    sound(event.type);
    if(event.type==='pickup'){
      $('toast').textContent=event.pickup==='shield'?'Shield active · blocks one hit':'Power-up collected';
      $('toast').classList.add('visible');toastUntil=now+1600;
    }
    if(event.type==='escape'||event.type==='shield'){
      $('toast').textContent={escape:'Close escape!',shield:'Shield blocked an attack!'}[event.type];
      $('toast').classList.add('visible');toastUntil=now+1400;
    }
  }
  if(now>toastUntil)$('toast').classList.remove('visible');
  if(now>hudTime){hud();hudTime=now+150;}
  pulses=pulses.filter(p=>now-p.at<(p.duration||550));
  sparks=sparks.filter(spark=>now-spark.at<spark.duration);
  const visibleSparks=sparks.map(spark=>{const age=(now-spark.at)/1000,t=age/(spark.duration/1000);return {...spark,x:spark.x+spark.vx*age,y:spark.y+spark.vy*age+.9*age*age,rotation:spark.rotation+spark.spin*age,alpha:1-t};});
  if(view)render(ctx,state,view,{reduced,dt,interpolation:state.accumulator*12,pulses:pulses.map(p=>({...p,age:(now-p.at)/(p.duration||550)})),sparks:visibleSparks,trailColor:appearance?.trailColor,trailEffect:appearance?.trailEffect,skinColor:appearance?.skinColor,skinEffect:appearance?.skinEffect,territoryColor:appearance?.territoryColor,territoryEffect:appearance?.territoryEffect,rivalColors:appearance?.rivalColors});
  if(state.status==='finished')finish();
}
for(const [id,key,convert] of [['difficulty','difficulty',x=>x],['duration','durationSeconds',Number]]){
  $(id).addEventListener('click',e=>{
    const b=e.target.closest('button[data-value]');if(!b)return;
    settings[key]=convert(b.dataset.value);
    for(const item of $(id).querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===b));
    sound('click');
  });
}
$('launch').onclick=()=>{sound('click');start();};
$('pauseBtn').onclick=pause;$('resumeBtn').onclick=resume;$('quitBtn').onclick=menu;
$('homeLink').onclick=e=>{e.preventDefault();if(screen==='game')pause();else menu();};
function updateShop(){saveProgress(progress,storage);renderShop(progress,updateShop,menu);}
$('shopBtn').onclick=()=>{updateShop();go('shop');};
function setMute(value){muted=value;refreshSound();if(!muted)sound('click');}
$('soundBtn').onclick=()=>setMute(!muted);
$('settingsBtn').onclick=()=>{if(screen==='game'&&!paused)pause();$('muteCheck').checked=muted||platformMuted;$('motionCheck').checked=reduced;$('settingsDialog').showModal();};
$('muteCheck').onchange=e=>setMute(e.target.checked);
$('motionCheck').onchange=e=>{reduced=e.target.checked;};
$('closeSettings').onclick=()=>$('settingsDialog').close();
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game')pause();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('settingsDialog').open&&screen==='game'){paused?resume():pause();}});
$('helpBtn').onclick=()=>$('helpDialog').showModal();
$('closeHelp').onclick=()=>$('helpDialog').close();
refreshCoins();refreshSound();requestAnimationFrame(frame);
initPlatform().then(sdk=>{
  platform=sdk;
  const apply=s=>{platformMuted=!!s?.muteAudio;refreshSound();};
  apply(sdk?.game?.settings);
  try{sdk?.game?.addSettingsChangeListener?.(apply);}catch{}
  if(screen==='game'&&!paused)gameplayStart(sdk);
});



