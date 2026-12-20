import {getCell,setCell} from './grid.js';
export function closeLoop(g,id,trailCells) {
  if(!trailCells.length) return 0;
  const blocked=new Uint8Array(g.owners.length), seen=new Uint8Array(blocked.length);
  for(let i=0;i<blocked.length;i++) if(g.owners[i]===id) blocked[i]=1;
  for(const {x,y} of trailCells) if(getCell(g,x,y)) blocked[y*g.width+x]=1;
  const queue=[];
  function add(x,y) {
    if(x<0||y<0||x>=g.width||y>=g.height) return;
    const i=y*g.width+x;
    if(!blocked[i]&&!seen[i]) {seen[i]=1;queue.push(i);}
  }
  for(let x=0;x<g.width;x++){add(x,0);add(x,g.height-1);}
  for(let y=0;y<g.height;y++){add(0,y);add(g.width-1,y);}
  for(let n=0;n<queue.length;n++) {
    const i=queue[n], x=i%g.width,y=Math.floor(i/g.width);
    add(x+1,y);add(x-1,y);add(x,y+1);add(x,y-1);
  }
  let count=0;
  for(let i=0;i<blocked.length;i++) if(!seen[i] && g.trails[i]!==-1 && g.trails[i]!==id) {} else if(!seen[i]) {
    if(g.owners[i]!==id) count++;
    g.owners[i]=id;
    if(g.trails[i]===id) g.trails[i]=-1;
  }
  for(const {x,y} of trailCells) if(getCell(g,x,y)?.trail===id) setCell(g,x,y,{trail:-1});
  g.version++;
  return count;
}

