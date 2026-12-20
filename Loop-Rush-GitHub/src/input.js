export function directionFromKey(key) {
  const k=key.toLowerCase();
  return ({arrowup:{x:0,y:-1},w:{x:0,y:-1},arrowdown:{x:0,y:1},s:{x:0,y:1},arrowleft:{x:-1,y:0},a:{x:-1,y:0},arrowright:{x:1,y:0},d:{x:1,y:0}})[k]||null;
}
export function directionFromPoint(x,y,px,py) {
  const dx=x-px,dy=y-py;
  if(Math.abs(dx)+Math.abs(dy)<5)return null;
  return Math.abs(dx)>=Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
}
export function createInput(canvas,getPlayerPoint) {
  let command={x:1,y:0}, touch=null;
  const key=e=>{const d=directionFromKey(e.key);if(d){e.preventDefault();command=d;}};
  const steer=e=>{const r=canvas.getBoundingClientRect(),p=getPlayerPoint();if(!p)return;
    const d=directionFromPoint(e.clientX-r.left,e.clientY-r.top,p.x,p.y);if(d)command=d;};
  const down=e=>{if(e.pointerType==='touch'){touch=e.pointerId;canvas.setPointerCapture?.(e.pointerId);}steer(e);};
  const move=e=>{if(e.pointerType==='mouse'||e.pointerId===touch)steer(e);};
  const end=()=>{touch=null;};
  window.addEventListener('keydown',key);canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);window.addEventListener('blur',end);
  return {readCommand:()=>command,dispose(){window.removeEventListener('keydown',key);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);window.removeEventListener('blur',end);}};
}
