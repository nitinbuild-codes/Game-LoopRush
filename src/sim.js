import {createGrid,getCell,setCell,clearPlayer,territoryPercent} from './grid.js';
import {closeLoop} from './capture.js';
import {chooseBotCommand} from './bots.js';
import {placePickups,updatePickups,claimBoom} from './pickups.js';
const starts=[[13,14],[65,40],[65,14],[13,41],[40,10],[40,45],[39,27]];
function seedLand(s,p,x,y) {
  p.x=x;p.y=y;p.prevX=x;p.prevY=y;p.trail=[];p.effects={};p.route=[];p.dir={x:1,y:0};
  for(let dy=-3;dy<=3;dy++) for(let dx=-3;dx<=3;dx++) {
    const c=getCell(s.grid,x+dx,y+dy);
    if(c && c.owner===-1 && c.trail===-1) setCell(s.grid,x+dx,y+dy,{owner:p.id});
  }
}
export function createMatch(settings={},rng=Math.random) {
  const difficulty=['easy','medium','hard'].includes(settings.difficulty)?settings.difficulty:'medium';
  const durationSeconds=Math.max(1,Number(settings.durationSeconds)||120);
  const count={easy:2,medium:4,hard:6}[difficulty];
  const s={grid:createGrid(80,56),players:[],difficulty,durationSeconds,remainingSeconds:durationSeconds,status:'playing',accumulator:0,elapsed:0,rng,events:[],results:[],pickups:[],boom:null,knockouts:0};
  for(let id=0;id<=count;id++) {
    const p={id,trail:[],effects:{},turn:id%2?1:-1,credit:0};
    s.players.push(p);seedLand(s,p,...starts[id]);
  }
  placePickups(s);
  return s;
}
function respawn(s,p,killerId=null) {
  clearPlayer(s.grid,p.id);
  let best=null, score=-Infinity;
  for(let y=5;y<s.grid.height-5;y+=4) for(let x=5;x<s.grid.width-5;x+=4) {
    let free=true;
    for(let dy=-3;dy<=3&&free;dy++) for(let dx=-3;dx<=3;dx++) {
      const c=getCell(s.grid,x+dx,y+dy);if(c.owner!==-1||c.trail!==-1){free=false;break;}
    }
    if(!free) continue;
    const distance=Math.min(...s.players.filter(q=>q.id!==p.id).map(q=>Math.hypot(q.x-x,q.y-y)));
    if(distance>score){score=distance;best=[x,y];}
  }
  if(!best) {
    // Reclaim a small patch at the safest available location on a crowded map.
    for(let y=4;y<s.grid.height-4;y+=4) for(let x=4;x<s.grid.width-4;x+=4) {
      const d=Math.min(...s.players.filter(q=>q.id!==p.id).map(q=>Math.hypot(q.x-x,q.y-y)));
      if(d>score){score=d;best=[x,y];}
    }
    for(let dy=-3;dy<=3;dy++) for(let dx=-3;dx<=3;dx++) setCell(s.grid,best[0]+dx,best[1]+dy,{owner:-1,trail:-1});
  }
  seedLand(s,p,...best);p.credit=0;s.events.push({type:'elimination',id:p.id,killerId});
}
function completeLoop(s,p,x,y) {
  const cells=p.trail.slice();
  const count=closeLoop(s.grid,p.id,cells);
  p.trail=[];
  const near=s.players.some(q=>q.id!==p.id && cells.some(t=>Math.hypot(q.x-t.x,q.y-t.y)<4));
  s.events.push({type:'capture',id:p.id,count,cells});
  if(near) s.events.push({type:'escape',id:p.id});
  if(s.boom && getCell(s.grid,s.boom.x,s.boom.y)?.owner===p.id) claimBoom(s,p.id,[s.boom]);
  if(s.onCapture) s.onCapture(s,p,cells);
}
function triggerBoomOnContact(s,p) {
  if(s.boom && p.x===s.boom.x && p.y===s.boom.y) claimBoom(s,p.id,[s.boom]);
}
function advance(s,p,d) {
  if(!d||(!d.x&&!d.y)) d=p.dir;
  const dir=Math.abs(d.x)>=Math.abs(d.y)?{x:Math.sign(d.x)||1,y:0}:{x:0,y:Math.sign(d.y)||1};
  const x=p.x+dir.x,y=p.y+dir.y,c=getCell(s.grid,x,y);
  if(!c) return;
  p.dir=dir;
  if(c.trail!==-1) {
    if(c.trail===p.id) {
      p.x=x;p.y=y;
      completeLoop(s,p,x,y);
      triggerBoomOnContact(s,p);
      updatePickups(s,p);
      return;
    }
    const victim=s.players[c.trail];
    if(victim) {
      if(victim.effects.shield) {
        delete victim.effects.shield;victim.effects.grace=1;
        s.events.push({type:'shield',id:victim.id});
        return;
      }
      if(victim.effects.grace>0) return;
      respawn(s,victim,p.id);
    }
  }
  p.x=x;p.y=y;
  const cell=getCell(s.grid,x,y);
  if(cell.owner===p.id) {
    if(p.trail.length) completeLoop(s,p,x,y);
  } else {
    setCell(s.grid,x,y,{trail:p.id});p.trail.push({x,y});
  }
  updatePickups(s,p);
  triggerBoomOnContact(s,p);
}
export function stepMatch(s,dt,commands={}) {
  if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0) return s;
  const elapsed=Math.min(dt,s.remainingSeconds);
  s.accumulator+=elapsed;
  const tick=1/12;
  while(s.accumulator+1e-9>=tick) {
    s.accumulator-=tick;s.elapsed+=tick;
    for(const p of s.players) {
      p.prevX=p.x;p.prevY=p.y;
      if(p.effects.grace>0) {p.effects.grace-=tick;if(p.effects.grace<=0) delete p.effects.grace;}
      const speed=p.id===0?1:s.difficulty==='easy'?0.68:s.difficulty==='hard'?1.06:0.87;
      p.credit+=speed;
      while(p.credit+1e-9>=1) {
        p.credit-=1;
        const d=p.id===0?commands[0]:chooseBotCommand(s,p.id,s.rng);
        p.prevX=p.x;p.prevY=p.y;
        advance(s,p,d);
      }
    }
  }
  s.remainingSeconds=Math.max(0,s.remainingSeconds-elapsed);
  if(s.remainingSeconds<1e-8) {
    s.remainingSeconds=0;s.status='finished';
    s.results=s.players.map(p=>({id:p.id,percent:territoryPercent(s.grid,p.id)})).sort((a,b)=>b.percent-a.percent);
    s.results.forEach((r,i)=>r.rank=i&&r.percent===s.results[i-1].percent?s.results[i-1].rank:i+1);
  }
  return s;
}



