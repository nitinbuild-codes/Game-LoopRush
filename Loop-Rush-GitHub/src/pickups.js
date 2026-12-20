import {getCell,setCell} from './grid.js';
export function placePickups(s) {
  const spots=[[24,12],[53,10],[31,39]];
  s.pickups=spots.map(([x,y])=>({id:'shield',x,y,active:true,returnAt:0}));
  s.boom={x:40,y:32};
}
export function collectPickup(s,id,type) {
  const p=s.players[id]; if(!p) return;
  if(type==='shield') p.effects.shield=true;
}
export function updatePickups(s,p) {
  for(const item of s.pickups) {
    if(!item.active && s.elapsed>=item.returnAt) item.active=true;
    if(item.active && Math.abs(p.x-item.x)<=1 && Math.abs(p.y-item.y)<=1) {
      collectPickup(s,p.id,item.id);item.active=false;item.returnAt=s.elapsed+32;
      s.events.push({type:'pickup',id:p.id,pickup:item.id});
    }
  }
}
export function claimBoom(s,id,cells) {
  if(!s.boom || !cells.some(c=>c.x===s.boom.x&&c.y===s.boom.y)) return 0;
  let n=0;
  for(let y=s.boom.y-4;y<=s.boom.y+4;y++) for(let x=s.boom.x-4;x<=s.boom.x+4;x++) {
    const c=getCell(s.grid,x,y);
    if(c&&c.owner===-1&&c.trail===-1&&Math.hypot(x-s.boom.x,y-s.boom.y)<=4){setCell(s.grid,x,y,{owner:id});n++;}
  }
  const old=s.boom;
  for(let i=0;i<160;i++) {
    const x=5+Math.floor(s.rng()*(s.grid.width-10)),y=5+Math.floor(s.rng()*(s.grid.height-10));
    const c=getCell(s.grid,x,y);
    const clearOfPilots=s.players.every(p=>Math.hypot(p.x-x,p.y-y)>8);
    if(c&&c.owner===-1&&c.trail===-1&&(x!==old.x||y!==old.y)&&clearOfPilots){s.boom={x,y};break;}
  }
  if(s.boom===old) s.boom=null;
  s.events.push({type:'boom',id,count:n,x:old.x,y:old.y});return n;
}

