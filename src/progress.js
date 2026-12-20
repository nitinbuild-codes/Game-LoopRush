export const CATALOG=[
  {id:'cyan',name:'Cyan Pulse',type:'trail',price:0,color:'#39e5ff',rarity:'STARTER',effect:'Clean glow with matching land'},
  {id:'magenta',name:'Solar Pink',type:'trail',price:150,color:'#ff4fa3',rarity:'UNCOMMON',effect:'Rose spark trail'},
  {id:'lime',name:'Ion Lime',type:'trail',price:200,color:'#a6ff4d',rarity:'RARE',effect:'Moving ion dashes'},
  {id:'ice',name:'Ice Circuit',type:'territory',price:300,color:'#70baff',rarity:'EPIC',effect:'Frosted circuit territory'},
  {id:'gold',name:'Solar Gold',type:'skin',price:350,color:'#ffc357',rarity:'LEGENDARY',effect:'Solar flare pilot glow'}
];
const KEY='neon-frontier-progress-v1';
export function loadProgress(storage) {
  const p={coins:0,owned:['cyan'],equipped:{trail:'cyan'},best:{},awarded:[]};
  try {
    const d=JSON.parse(storage?.getItem(KEY)||'null'); if(!d||typeof d!=='object')return p;
    p.coins=Number.isFinite(d.coins)?Math.max(0,Math.floor(d.coins)):0;
    if(Array.isArray(d.owned)) p.owned=[...new Set(['cyan',...d.owned.filter(id=>CATALOG.some(c=>c.id===id))])];
    for(const type of ['trail','skin','territory']) if(CATALOG.some(c=>c.id===d.equipped?.[type]&&c.type===type&&p.owned.includes(c.id)))p.equipped[type]=d.equipped[type];
    if(d.best&&typeof d.best==='object') for(const [k,v] of Object.entries(d.best)) if(Number.isFinite(v)&&v>=0&&v<=100)p.best[k]=v;
    if(Array.isArray(d.awarded))p.awarded=d.awarded.filter(x=>typeof x==='string').slice(-100);
  } catch {}
  return p;
}
export function saveProgress(p,storage) {try{storage?.setItem(KEY,JSON.stringify(p));}catch{}}
export function finishMatch(p,result) {
  if(p.awarded.includes(result.id))return 0;
  const coins=20+(result.rank===1?20:0)+Math.floor(Math.max(0,result.percent)/5)*2;
  p.coins+=coins;p.awarded.push(result.id);p.awarded=p.awarded.slice(-100);
  const key=result.difficulty+':'+result.durationSeconds;
  p.best[key]=Math.max(p.best[key]||0,result.percent);return coins;
}
export function buyCosmetic(p,id) {
  const c=CATALOG.find(x=>x.id===id);if(!c||p.owned.includes(id)||p.coins<c.price)return false;
  p.coins-=c.price;p.owned.push(id);return true;
}
export function equipCosmetic(p,id) {
  const c=CATALOG.find(x=>x.id===id);if(!c||!p.owned.includes(id))return false;
  p.equipped[c.type]=id;return true;
}
