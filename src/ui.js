import {CATALOG,buyCosmetic,equipCosmetic} from './progress.js';
import {COLORS} from './render.js';
export const $=id=>document.getElementById(id);
export function showScreen(name) {
  for(const id of ['menu','game','results','shop']) $(id).hidden=id!==name;
}
export function formatTime(seconds) {
  const n=Math.max(0,Math.ceil(seconds));
  return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
export function renderResults(result,rows,coins,best,onReplay,onMenu) {
  const el=$('results');el.className='center-panel result-screen';el.replaceChildren();
  const tag=document.createElement('div');tag.className='eyebrow';tag.textContent='MATCH COMPLETE';el.append(tag);
  const h=document.createElement('h2');h.textContent=result.rank===1?'Victory':'You finished #'+result.rank;el.append(h);
  const score=document.createElement('div');score.className='result-score';score.textContent=result.percent.toFixed(1)+'%';
  const summary=document.createElement('div');summary.className='result-summary';
  for(const [label,value] of [['BEST',best.toFixed(1)+'%'],['COINS','+'+coins]]){
    const stat=document.createElement('div');stat.className='result-stat';
    const name=document.createElement('span');name.textContent=label;
    const amount=document.createElement('b');amount.textContent=value;stat.append(name,amount);summary.append(stat);
  }
  const list=document.createElement('div');list.className='result-grid';
  for(const r of rows){
    const line=document.createElement('div');line.className='result-line'+(r.id===0?' you':'');if(r.id===0)line.setAttribute('aria-current','true');line.style.setProperty('--pilot-color',r.color||COLORS[r.id%COLORS.length]);
    const who=document.createElement('b');who.textContent='#'+r.rank+'  '+(r.id===0?'You':'Rival '+r.id);
    const pct=document.createElement('span');pct.textContent=r.percent.toFixed(1)+'%';line.append(who,pct);list.append(line);
  }
  const actions=document.createElement('div');actions.className='result-actions';
  for(const [label,cls,fn] of [['Play again','primary',onReplay],['Main menu','secondary',onMenu]]){
    const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;actions.append(b);
  }
  el.append(score,summary,list,actions);
}
export function renderShop(progress,onChange,onBack) {
  const el=$('shop');el.replaceChildren();
  const header=document.createElement('div');header.className='shop-header';
  const tag=document.createElement('div');tag.className='eyebrow';tag.textContent='STYLE LAB';
  const back=document.createElement('button');back.className='secondary shop-back';back.textContent='Back to menu';back.onclick=onBack;
  header.append(tag,back);
  const h=document.createElement('h2');h.textContent='Customize your pilot';
  const p=document.createElement('p');p.className='intro';p.textContent=progress.coins+' coins available · Earn coins in matches to unlock more looks.';
  const grid=document.createElement('div');grid.className='catalog';
  for(const item of CATALOG) {
    const owned=progress.owned.includes(item.id),equipped=progress.equipped[item.type]===item.id;
    const card=document.createElement('div');card.className='catalog-item rarity-'+item.rarity.toLowerCase()+(owned?'':' locked');card.style.setProperty('--swatch-color',item.color);
    const swatch=document.createElement('div');swatch.className='swatch';swatch.dataset.cosmetic=item.id;swatch.style.setProperty('--swatch-color',item.color);swatch.setAttribute('aria-hidden','true');
    const preview=document.createElement('span');preview.className='swatch-preview';
    const aura=document.createElement('span');aura.className='swatch-aura';
    const trail=document.createElement('span');trail.className='swatch-trail';
    const core=document.createElement('span');core.className='swatch-core';
    preview.append(aura,trail,core);swatch.append(preview);
    const rarity=document.createElement('span');rarity.className='cosmetic-rarity';rarity.textContent=item.rarity;
    let lock=null;
    if(!owned){lock=document.createElement('span');lock.className='cosmetic-lock';lock.textContent='LOCKED';}
    const title=document.createElement('b');title.textContent=item.name;
    const type=document.createElement('div');type.className='hint';
    type.textContent=item.type==='trail'?'Trail + captured land':item.type==='territory'?'Land color override':'Pilot skin';
    const effect=document.createElement('div');effect.className='cosmetic-effect';effect.textContent=item.effect;
    const b=document.createElement('button');b.className='secondary';
    b.textContent=equipped?'Equipped':owned?'Equip':'🔒 Buy · '+item.price;
    b.disabled=equipped||(!owned&&progress.coins<item.price);
    b.onclick=()=>{
      let purchased=false;
      if(owned)equipCosmetic(progress,item.id);
      else if(buyCosmetic(progress,item.id)){equipCosmetic(progress,item.id);purchased=true;}
      onChange();
      if(purchased)showUnlockDialog(item);
    };
    card.append(swatch,rarity);if(lock)card.append(lock);card.append(title,type,effect,b);grid.append(card);
  }
  el.append(header,h,p,grid);
}
function showUnlockDialog(item){
  const dialog=document.createElement('dialog');dialog.className='unlock-dialog';dialog.setAttribute('aria-labelledby','unlockTitle');
  const card=document.createElement('div');card.className='unlock-card';
  const eyebrow=document.createElement('div');eyebrow.className='unlock-eyebrow';eyebrow.textContent=item.rarity+' COSMETIC UNLOCKED';
  const stage=document.createElement('div');stage.className='unlock-stage';stage.setAttribute('aria-hidden','true');
  const burst=document.createElement('div');burst.className='unlock-burst';
  const sparkleColors=['#ffd21f','#58d9f2','#ff75ae','#8ee86d','#b48cff','#ffad55'];
  for(let i=0;i<18;i++){
    const sparkle=document.createElement('span');sparkle.className='unlock-sparkle';
    const angle=(Math.PI*2*i)/18,distance=48+(i%3)*16;
    sparkle.style.setProperty('--spark-x',Math.round(Math.cos(angle)*distance)+'px');
    sparkle.style.setProperty('--spark-y',Math.round(Math.sin(angle)*distance)+'px');
    sparkle.style.setProperty('--spark-rotation',(i*37)+'deg');
    sparkle.style.setProperty('--spark-delay',(i%4)*25+'ms');
    sparkle.style.setProperty('--spark-color',sparkleColors[i%sparkleColors.length]);
    burst.append(sparkle);
  }
  const preview=document.createElement('div');preview.className='unlock-preview';preview.dataset.cosmetic=item.id;preview.style.setProperty('--unlock-color',item.color);
  stage.append(burst,preview);
  const title=document.createElement('h2');title.id='unlockTitle';title.textContent='Congratulations!';
  const name=document.createElement('b');name.className='unlock-item-name';name.textContent=item.name;
  const message=document.createElement('p');message.className='unlock-message';message.textContent=item.effect+'. Take your new look into the next match!';
  const button=document.createElement('button');button.className='primary unlock-dismiss';button.textContent='Let’s go!';button.onclick=()=>dialog.close();
  card.append(eyebrow,stage,title,name,message,button);dialog.append(card);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);dialog.showModal();requestAnimationFrame(()=>button.focus());
}
