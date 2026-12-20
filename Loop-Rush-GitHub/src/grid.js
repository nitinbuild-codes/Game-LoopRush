export function createGrid(width, height) {
  return { width, height, version:0, owners: new Int16Array(width*height).fill(-1), trails: new Int16Array(width*height).fill(-1) };
}
export function getCell(g,x,y) {
  if(x<0 || y<0 || x>=g.width || y>=g.height) return null;
  const i=y*g.width+x;
  return {owner:g.owners[i],trail:g.trails[i]};
}
export function setCell(g,x,y,value) {
  if(!getCell(g,x,y)) return;
  const i=y*g.width+x;
  if(value.owner!==undefined && g.owners[i]!==value.owner) {g.owners[i]=value.owner;g.version++;}
  if(value.trail!==undefined) g.trails[i]=value.trail;
}
export function territoryPercent(g,id) {
  let n=0; for(const owner of g.owners) if(owner===id) n++;
  return n*100/g.owners.length;
}
export function clearPlayer(g,id) {
  g.version++;
  for(let i=0;i<g.owners.length;i++) {
    if(g.owners[i]===id) g.owners[i]=-1;
    if(g.trails[i]===id) g.trails[i]=-1;
  }
}

