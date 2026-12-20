import {getCell} from './grid.js';
const dirs=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}];
function legal(g,p,d){const c=getCell(g,p.x+d.x,p.y+d.y);return c&&c.trail!==p.id;}
function planLoop(s,p,rng) {
  const g=s.grid, length={easy:6,medium:10,hard:13}[s.difficulty];
  let best=null,bestScore=-Infinity;
  for(let a=0;a<4;a++)for(const turn of [1,3])for(const scale of [.75,1,1.3]){
    const n=Math.round(length*scale),m=Math.round(n*.75);
    const segments=[[a,n],[(a+turn)%4,m],[(a+2)%4,n],[(a+turn+2)%4,m]];
    let x=p.x,y=p.y,left=false,valid=true,route=[],visited=new Set(),closed=false;
    outer:for(const [index,count] of segments)for(let i=0;i<count;i++){
      const d=dirs[index];x+=d.x;y+=d.y;
      const c=getCell(g,x,y),key=x+','+y;
      if(!c||c.trail===p.id||visited.has(key)){valid=false;break outer;}
      route.push(d);
      if(c.owner===p.id){if(left){closed=true;break outer;}}
      else{left=true;visited.add(key);}
    }
    if(!valid||!closed)continue;
    let danger=0;
    for(const q of s.players)if(q.id!==p.id&&Math.hypot(q.x-p.x,q.y-p.y)<8)danger+=3;
    const score=visited.size+ n*m*.7-danger*4+rng()*12;
    if(score>bestScore){bestScore=score;best=route;}
  }
  return best;
}
export function chooseBotCommand(s,id,rng=Math.random){
  const p=s.players[id],g=s.grid;if(!p)return dirs[0];
  if(s.difficulty==='hard'&&p.trail.length<=6){
    let target=null,dist=7;
    for(const q of s.players)if(q.id!==id)for(const t of q.trail){
      const d=Math.abs(t.x-p.x)+Math.abs(t.y-p.y);
      if(d<dist){dist=d;target=t;}
    }
    if(target){
      const d=dirs.filter(d=>legal(g,p,d)).sort((a,b)=>
        Math.abs(p.x+a.x-target.x)+Math.abs(p.y+a.y-target.y)-
        Math.abs(p.x+b.x-target.x)-Math.abs(p.y+b.y-target.y))[0];
      if(d){p.route=[];return d;}
    }
  }
  if(!p.route?.length||!legal(g,p,p.route[0])){
    p.route=p.trail.length?[]:(planLoop(s,p,rng)||[]);
  }
  if(p.route.length)return p.route.shift();
  // If the planned route became blocked, return toward nearby owned land.
  let target=null,best=Infinity;
  for(let y=Math.max(0,p.y-22);y<Math.min(g.height,p.y+23);y++)
    for(let x=Math.max(0,p.x-22);x<Math.min(g.width,p.x+23);x++)
      if(getCell(g,x,y).owner===id){
        const d=Math.abs(x-p.x)+Math.abs(y-p.y);
        if(d<best){best=d;target={x,y};}
      }
  const options=dirs.filter(d=>legal(g,p,d));
  if(target)options.sort((a,b)=>
    Math.abs(p.x+a.x-target.x)+Math.abs(p.y+a.y-target.y)-
    Math.abs(p.x+b.x-target.x)-Math.abs(p.y+b.y-target.y));
  return options[0]||p.dir;
}


