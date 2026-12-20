import {CATALOG} from './progress.js';
export const COLORS=['#35aeea','#f77965','#f4ad4e','#9c72e8','#58bd83','#e66f96','#6f91e8'];
const cache=new WeakMap();
function fromHsl(h,s=.84,l=.62){
  h=((h%360)+360)%360/360;
  const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1));};
  return '#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
}
const RIVAL_PALETTE=Array.from({length:24},(_,i)=>fromHsl(i*15));
function toLab(hex){
  const n=parseInt(hex.replace('#',''),16),rgb=[(n>>16)&255,(n>>8)&255,n&255].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
  const x=(rgb[0]*.4124+rgb[1]*.3576+rgb[2]*.1805)/.95047;
  const y=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  const z=(rgb[0]*.0193+rgb[1]*.1192+rgb[2]*.9505)/1.08883;
  const f=v=>v>.008856?Math.cbrt(v):7.787*v+16/116,fx=f(x),fy=f(y),fz=f(z);
  return [116*fy-16,500*(fx-fy),200*(fy-fz)];
}
function labDistance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}
function toHsl(hex){
  const n=parseInt(hex.replace('#',''),16),r=((n>>16)&255)/255,g=((n>>8)&255)/255,b=(n&255)/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,l=(max+min)/2;
  if(!delta)return [0,0,l];
  const s=delta/(1-Math.abs(2*l-1));
  let h=max===r?60*(((g-b)/delta)%6):max===g?60*((b-r)/delta+2):60*((r-g)/delta+4);
  if(h<0)h+=360;
  return [h,s,l];
}
function hueDistance(a,b){const d=Math.abs(a[0]-b[0]);return Math.min(d,360-d);}
export function chooseRivalColors(playerColors,count,protectedColors=playerColors?.slice(0,2)){
  const colors=[...new Set((playerColors||[]).filter(Boolean))];
  const protectedHues=[...new Set((protectedColors||[]).filter(Boolean))].map(toHsl),hueAnchors=colors.map(toHsl),labAnchors=colors.map(toLab),chosen=[];
  let available=[];
  for(const minPlayerHueGap of [75,60,45,30,15,0]){
    available=RIVAL_PALETTE.filter(color=>protectedHues.every(anchor=>hueDistance(toHsl(color),anchor)>=minPlayerHueGap));
    if(available.length>=count)break;
  }
  while(chosen.length<count&&available.length){
    let bestIndex=0,bestDistance=-Infinity;
    for(let i=0;i<available.length;i++){
      const hue=toHsl(available[i]),lab=toLab(available[i]);
      const hueGap=hueAnchors.length?Math.min(...hueAnchors.map(anchor=>hueDistance(hue,anchor))):180;
      const labGap=labAnchors.length?Math.min(...labAnchors.map(anchor=>labDistance(lab,anchor))):100;
      const distance=hueGap+labGap*.05;
      if(distance>bestDistance){bestDistance=distance;bestIndex=i;}
    }
    const [color]=available.splice(bestIndex,1);chosen.push(color);hueAnchors.push(toHsl(color));labAnchors.push(toLab(color));
  }
  return chosen;
}
export function fitView(width,height,grid) {
  const cell=Math.min(width/grid.width,height/grid.height);
  return {cell, x:(width-cell*grid.width)/2,y:(height-cell*grid.height)/2,width,height};
}
function strokeSmoothPath(ctx,points){
  if(!points.length)return;
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=0;i<points.length-1;i++){
    const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
    ctx.bezierCurveTo(
      p1.x+(p2.x-p0.x)/6,p1.y+(p2.y-p0.y)/6,
      p2.x-(p3.x-p1.x)/6,p2.y-(p3.y-p1.y)/6,
      p2.x,p2.y
    );
  }
  ctx.stroke();
}
function displayPoint(p,interpolation=0){
  const t=Math.max(0,Math.min(1,interpolation)),x=p.prevX??p.x,y=p.prevY??p.y;
  return {x:x+(p.x-x)*t+.5,y:y+(p.y-y)*t+.5};
}
function terrain(g,territoryColor,rivalColors=[],territoryEffect='default') {
  let entry=cache.get(g);
  const paletteKey=(territoryColor||'')+'|'+rivalColors.join('|')+'|'+territoryEffect;
  if(entry&&entry.version===g.version&&entry.paletteKey===paletteKey)return entry.canvas;
  const canvas=entry?.canvas||document.createElement('canvas'),u=10;
  canvas.width=g.width*u;canvas.height=g.height*u;
  const c=canvas.getContext('2d');
  c.fillStyle='#0b2326';c.fillRect(0,0,canvas.width,canvas.height);
  for(let y=0;y<g.height;y++)for(let x=0;x<g.width;x++){
    const owner=g.owners[y*g.width+x];
    if(owner>=0){
      const color=owner===0?(territoryColor||COLORS[0]):rivalColors[owner-1]||COLORS[owner%COLORS.length];
      c.fillStyle=color+'99';c.fillRect(x*u,y*u,u,u);
    }
  }
  c.fillStyle='#82cfc00a';
  for(let y=1;y<g.height;y+=2)for(let x=1;x<g.width;x+=2){c.beginPath();c.arc(x*u,y*u,.65,0,Math.PI*2);c.fill();}
  for(let y=1;y<g.height;y+=2)for(let x=1;x<g.width;x+=2){
    const owner=g.owners[y*g.width+x];if(owner<0)continue;
    const px=x*u+u*.5,py=y*u+u*.5;
    c.fillStyle=owner===0?'#e9fff025':'#d8f7e823';
    c.beginPath();c.arc(px,py,1.35,0,Math.PI*2);c.fill();
    c.fillStyle=owner===0?'#77dfd225':'#79cabe20';
    c.beginPath();c.arc(px+2.5,py+2,.65,0,Math.PI*2);c.fill();
    if(owner===0&&territoryEffect==='ice'&&x%4===1&&y%4===1){
      c.fillStyle='#eafaff';c.beginPath();c.moveTo(px,py-2.2);c.lineTo(px+1.3,py);c.lineTo(px,py+2.2);c.lineTo(px-1.3,py);c.closePath();c.fill();
    }
  }
  for(let id=0;id<=rivalColors.length;id++){
    c.beginPath();
    for(let y=0;y<g.height;y++)for(let x=0;x<g.width;x++){
      const i=y*g.width+x;if(g.owners[i]!==id)continue;
      const l=x*u,t=y*u,r=l+u,b=t+u;
      if(x===0||g.owners[i-1]!==id){c.moveTo(l,t);c.lineTo(l,b);}
      if(x===g.width-1||g.owners[i+1]!==id){c.moveTo(r,t);c.lineTo(r,b);}
      if(y===0||g.owners[i-g.width]!==id){c.moveTo(l,t);c.lineTo(r,t);}
      if(y===g.height-1||g.owners[i+g.width]!==id){c.moveTo(l,b);c.lineTo(r,b);}
    }
    const edgeColor=id===0?(territoryColor||COLORS[0]):rivalColors[id-1];
    c.strokeStyle=edgeColor;c.lineWidth=2.6;c.lineJoin='round';c.lineCap='round';c.shadowColor=edgeColor;c.shadowBlur=7;c.stroke();c.shadowBlur=0;
  }
  cache.set(g,{version:g.version,canvas,paletteKey});return canvas;
}
function gem(c,x,y,r,color,kind='shield',reduced=false) {
  c.save();c.translate(x,y);c.shadowColor=kind==='shield'?'#ff9c35':color;c.shadowBlur=kind==='shield'?(reduced?0:2):4;
  if(kind!=='shield'){c.fillStyle=color;c.beginPath();c.arc(0,0,r*1.2,0,Math.PI*2);c.fill();}
  c.shadowBlur=0;
  if(kind==='shield'){
    c.scale(r*1.04/24,r*1.04/24);c.translate(-24,-24);
    const drawShieldShape=(commands,fill,stroke,lineWidth)=>{
      c.beginPath();
      for(const [op,...v] of commands)c[op](...v);
      c.closePath();c.fillStyle=fill;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=lineWidth;c.lineJoin='round';c.stroke();}
    };
    c.shadowColor='#ff9c35';c.shadowBlur=reduced?0:2;
    drawShieldShape([
      ['moveTo',24,3],['lineTo',43,10.5],['lineTo',43,23.2],['bezierCurveTo',43,34,35,42,24,46],
      ['bezierCurveTo',13,42,5,34,5,23.2],['lineTo',5,10.5]
    ],'#343c4e','#171b27',2.5);
    c.shadowBlur=0;
    drawShieldShape([
      ['moveTo',24,7],['lineTo',39,13],['lineTo',39,23.2],['bezierCurveTo',39,31.6,33,38.6,24,41.4],
      ['bezierCurveTo',15,38.6,9,31.6,9,23.2],['lineTo',9,13]
    ],'#596573','#303746',1.3);
    drawShieldShape([
      ['moveTo',24,12],['lineTo',35.5,16.5],['lineTo',35.5,23.1],['bezierCurveTo',35.5,29.5,31.3,34.7,24,37.1],
      ['bezierCurveTo',16.7,34.7,12.5,29.5,12.5,23.1],['lineTo',12.5,16.5]
    ],'#292d40','#ff8724',2.6);
    c.beginPath();c.moveTo(24,12);c.lineTo(24,37);c.strokeStyle='#ff9c2f';c.lineWidth=1.8;c.lineCap='round';c.stroke();
    drawShieldShape([
      ['moveTo',24,1],['lineTo',31,7],['lineTo',28.7,16],['lineTo',24,19],['lineTo',19.3,16],['lineTo',17,7]
    ],'#ffb21a','#ffe26a',1.6);
    drawShieldShape([
      ['moveTo',24,3],['lineTo',27.4,7],['lineTo',25.8,14.1],['lineTo',24,15.3]
    ],'#ffe26a',null,0);  }else{
    c.fillStyle='#fff';c.font='bold '+(r*1.1)+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('+',0,.03);
  }
  c.restore();
}
function boomIcon(c,x,y,size=1) {
  c.save();c.translate(x,y);c.scale(size,size);
  const aura=c.createRadialGradient(0,0,.15,0,0,1.55);aura.addColorStop(0,'#ffb32f4a');aura.addColorStop(1,'#ff6b2400');
  c.fillStyle=aura;c.beginPath();c.arc(0,0,1.55,0,Math.PI*2);c.fill();
  c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(.32,-.63);c.quadraticCurveTo(.57,-1.13,1.04,-1.25);c.strokeStyle='#3e3530';c.lineWidth=.3;c.stroke();
  c.beginPath();c.moveTo(.32,-.63);c.quadraticCurveTo(.57,-1.13,1.04,-1.25);c.strokeStyle='#ffd47a';c.lineWidth=.16;c.stroke();
  c.save();c.translate(1.02,-1.28);
  const star=(outer,inner)=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?inner:outer,px=Math.cos(a)*r,py=Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();};
  star(.48,.22);c.fillStyle='#ffe529';c.strokeStyle='#191919';c.lineWidth=.1;c.fill();c.stroke();
  star(.29,.13);c.fillStyle='#ff322b';c.fill();c.restore();
  c.beginPath();c.arc(0,.02,.76,0,Math.PI*2);c.fillStyle='#06080a';c.strokeStyle='#62686b';c.lineWidth=.16;c.fill();c.stroke();
  c.beginPath();c.arc(-.01,.02,.61,Math.PI*.59,Math.PI*1.42);c.strokeStyle='#f5f7f5';c.lineWidth=.12;c.stroke();
  c.save();c.translate(.16,-.69);c.rotate(.57);c.beginPath();c.roundRect(-.47,-.2,.94,.4,.09);c.fillStyle='#111315';c.strokeStyle='#747a7e';c.lineWidth=.13;c.fill();c.stroke();c.restore();
  c.restore();
}
export function render(ctx,s,view,options={}) {
  const {width,height,cell,x,y}=view;
  ctx.clearRect(0,0,width,height);ctx.fillStyle='#0b2326';ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(x,y);ctx.scale(cell,cell);
  const rivalColors=options.rivalColors||s.players.slice(1).map(p=>COLORS[p.id%COLORS.length]);
  ctx.drawImage(terrain(s.grid,options.territoryColor,rivalColors,options.territoryEffect),0,0,s.grid.width,s.grid.height);
  ctx.lineWidth=.16;ctx.strokeStyle='#3b7770';ctx.strokeRect(0,0,s.grid.width,s.grid.height);
  const trailColor=COLORS[0];
  for(const p of s.players) {
    const color=p.id===0?(options.skinColor||COLORS[0]):rivalColors[p.id-1]||COLORS[p.id%COLORS.length];
    const tc=p.id===0?(options.trailColor||trailColor):color;
    if(p.trail.length) {
      const path=p.trail.map(t=>({x:t.x+.5,y:t.y+.5}));
      path.push(displayPoint(p,options.interpolation));
      ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
      if(p.id===0&&options.trailEffect==='magenta'){
        ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.42;ctx.strokeStyle=tc;ctx.lineWidth=1.05;ctx.shadowColor=tc;ctx.shadowBlur=options.reduced?0:18;strokeSmoothPath(ctx,path);
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.strokeStyle=tc;ctx.lineWidth=.6;ctx.shadowColor=tc;ctx.shadowBlur=options.reduced?0:10;
      strokeSmoothPath(ctx,path);ctx.restore();
      if(p.id===0&&options.trailEffect==='magenta'){
        const count=Math.min(6,path.length);
        for(let i=0;i<count;i++){
          const point=path[Math.round((i+1)*(path.length-1)/(count+1))],twinkle=.35+.55*(.5+.5*Math.sin(s.elapsed*5+i*2.1));
          ctx.save();ctx.translate(point.x,point.y);ctx.rotate(Math.PI/4+s.elapsed*.4);ctx.globalAlpha=twinkle;ctx.fillStyle='#fff7fc';ctx.shadowColor=tc;ctx.shadowBlur=options.reduced?0:8;ctx.fillRect(-.075,-.075,.15,.15);ctx.restore();
        }
      } else if(p.id===0&&options.trailEffect==='lime'){
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.78;ctx.strokeStyle='#efffd2';ctx.lineWidth=.16;ctx.lineCap='round';ctx.setLineDash([.16,.32]);ctx.lineDashOffset=options.reduced?0:-s.elapsed*1.6;strokeSmoothPath(ctx,path);ctx.restore();
      }
    }
  }
  for(const item of s.pickups) if(item.active&&item.id==='shield')gem(ctx,item.x+.5,item.y+.5,.85,'#80b8ff','shield',options.reduced);
  if(s.boom) {
    ctx.save();ctx.translate(s.boom.x+.5,s.boom.y+.5);ctx.strokeStyle='#ff9b35';ctx.shadowColor='#ff572c';ctx.shadowBlur=options.reduced?0:5;ctx.lineWidth=.12;
    for(let i=0;i<2;i++){
      const phase=options.reduced?0:(s.elapsed*.9+i*1.7)%1;
      ctx.globalAlpha=options.reduced?.17:.09+(1-phase)*.11;
      ctx.beginPath();ctx.arc(0,0,1.3+i*.55+phase*.28,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();boomIcon(ctx,s.boom.x+.5,s.boom.y+.5,.85);
  }
  if(!options.reduced) for(const pulse of options.pulses||[]) {
    ctx.save();ctx.globalAlpha=(1-pulse.age)*.8;ctx.strokeStyle=pulse.color||'#8df4ff';ctx.lineWidth=pulse.kind==='boom'?.42:.24;
    ctx.shadowColor=pulse.color||'#42e5ff';ctx.shadowBlur=pulse.kind==='boom'?22:12;
    if(pulse.kind==='boom-flash'){
      ctx.translate(pulse.x,pulse.y);const radius=1.15+2.1*pulse.age;
      const flash=ctx.createRadialGradient(0,0,.05,0,0,radius);flash.addColorStop(0,'#fff');flash.addColorStop(.35,'#fff6bd');flash.addColorStop(1,'#ff9e2f00');
      ctx.fillStyle=flash;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
    }else if(pulse.kind==='boom'){
      ctx.translate(pulse.x,pulse.y);const radius=.45+4.6*pulse.age,inner=radius*.62;
      ctx.beginPath();for(let i=0;i<20;i++){const a=-Math.PI/2+i*Math.PI/10,r=i%2?inner:radius,x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();
      const flash=ctx.createRadialGradient(0,0,.1,0,0,radius);flash.addColorStop(0,'#fffbd2');flash.addColorStop(.36,'#ffdf4a');flash.addColorStop(.75,'#ff782e');flash.addColorStop(1,'#ff3825');ctx.fillStyle=flash;ctx.fill();ctx.stroke();
    }else{ctx.beginPath();ctx.arc(pulse.x,pulse.y,Math.max(1,pulse.r*pulse.age),0,Math.PI*2);ctx.stroke();}ctx.restore();
  }
  if(!options.reduced) for(const spark of options.sparks||[]) {
    ctx.save();ctx.globalAlpha=Math.max(0,spark.alpha);ctx.translate(spark.x,spark.y);ctx.rotate(spark.rotation||0);
    ctx.fillStyle=spark.color;ctx.shadowColor=spark.color;ctx.shadowBlur=5;
    ctx.fillRect(-.16,-.16,.32,.32);ctx.restore();
  }
  for(const p of s.players) {
    const color=p.id===0?(options.skinColor||COLORS[0]):rivalColors[p.id-1]||COLORS[p.id%COLORS.length];
    const auraColor=p.id===0?(options.territoryColor||options.trailColor||color):color;
    const {x:px,y:py}=displayPoint(p,options.interpolation);
    const targetAngle=Math.atan2(p.dir.y,p.dir.x);
    if(!Number.isFinite(p.renderAngle))p.renderAngle=targetAngle;
    const angleDelta=Math.atan2(Math.sin(targetAngle-p.renderAngle),Math.cos(targetAngle-p.renderAngle));
    p.renderAngle+=angleDelta*(options.reduced?1:Math.min(1,(options.dt||1/60)*13));
    ctx.save();ctx.translate(px,py);ctx.shadowColor=color;ctx.shadowBlur=options.reduced?0:p.id===0?18:5;
    if(p.id===0){
      const pulse=options.reduced?0:(Math.sin(s.elapsed*3.5)+1)*.5;
      ctx.save();ctx.globalCompositeOperation='lighter';
      const aura=ctx.createRadialGradient(0,0,.38,0,0,4.1);
      aura.addColorStop(0,auraColor+'62');aura.addColorStop(.28,auraColor+'38');aura.addColorStop(.68,auraColor+'18');aura.addColorStop(1,auraColor+'00');
      ctx.fillStyle=aura;ctx.globalAlpha=1;ctx.beginPath();ctx.arc(0,0,4.1,0,Math.PI*2);ctx.fill();
      for(let i=0;i<4;i++){
        ctx.globalAlpha=[.72,.5,.31,.16][i];ctx.strokeStyle=auraColor;ctx.lineWidth=[.18,.15,.12,.1][i];ctx.shadowColor=auraColor;ctx.shadowBlur=options.reduced?0:[18,13,9,5][i];
        ctx.beginPath();ctx.arc(0,0,[1.15,1.95,2.75,3.55][i]+(options.reduced?0:pulse*(i+1)*.045),0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();
    }
    if(p.effects.shield||p.effects.grace>0){
      const phase=options.reduced?0:Math.sin(s.elapsed*8)*.08;
      ctx.save();ctx.fillStyle='#58bfff18';ctx.strokeStyle='#55bdff';ctx.lineWidth=.2;ctx.shadowColor='#39aaff';ctx.shadowBlur=options.reduced?0:12;
      ctx.beginPath();ctx.arc(0,0,1.35+phase,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([.48,.3]);
      ctx.beginPath();ctx.arc(0,0,1.62+phase,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.restore();
    }
    ctx.rotate(p.renderAngle);
    const scale=p.id===0?1.2:1,half=.72*scale,corner=.22*scale;
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-half,-half,half*2,half*2,corner);ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle='#ffffff58';ctx.beginPath();ctx.moveTo(-.58*scale,-.61*scale);ctx.lineTo(.58*scale,-.61*scale);ctx.lineTo(.42*scale,-.25*scale);ctx.lineTo(-.55*scale,-.25*scale);ctx.closePath();ctx.fill();
    ctx.fillStyle='#123e4b35';ctx.beginPath();ctx.moveTo(.46*scale,-.18*scale);ctx.lineTo(.68*scale,-.45*scale);ctx.lineTo(.68*scale,.51*scale);ctx.lineTo(.46*scale,.68*scale);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#ffffffd8';ctx.lineWidth=p.id===0?.13:.09;ctx.beginPath();ctx.roundRect(-half,-half,half*2,half*2,corner);ctx.stroke();
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(.18*scale,.15*scale,.14*scale,0,Math.PI*2);ctx.fill();
    if(p.id===0&&options.skinEffect==='gold'){
      const shimmer=options.reduced?.55:.45+.45*(.5+.5*Math.sin(s.elapsed*5));ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=shimmer;ctx.fillStyle='#fff1b0';ctx.shadowColor='#ffd34a';ctx.shadowBlur=options.reduced?0:12;
      for(let i=0;i<4;i++){const a=(options.reduced?0:s.elapsed*.65)+i*Math.PI/2,x=Math.cos(a)*1.12,y=Math.sin(a)*1.12;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-.17);ctx.lineTo(.07,-.05);ctx.lineTo(.18,0);ctx.lineTo(.07,.05);ctx.lineTo(0,.17);ctx.lineTo(-.07,.05);ctx.lineTo(-.18,0);ctx.lineTo(-.07,-.05);ctx.closePath();ctx.fill();ctx.restore();}
      ctx.restore();
    }
    ctx.restore();
    ctx.save();ctx.font=p.id===0?'bold 1px system-ui':'bold .9px system-ui';ctx.textAlign='center';ctx.fillStyle='#f0f6ff';ctx.shadowColor=color;ctx.shadowBlur=p.id===0&&!options.reduced?5:0;
    ctx.fillText(p.id===0?'YOU':'R'+p.id,px,py-(p.id===0?1.7:1.5));
    if(p.id===0){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(px,py-.88);ctx.lineTo(px-.17,py-1.18);ctx.lineTo(px+.17,py-1.18);ctx.closePath();ctx.fill();}
    ctx.restore();
  }
  ctx.restore();
}


