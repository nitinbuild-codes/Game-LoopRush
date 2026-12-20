let ctx;
export function playSound(event,muted=false) {
  if(muted)return;
  try{
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
    ctx??=new Audio();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
    const freq={capture:620,escape:850,pickup:520,boom:260,elimination:180,click:350}[event]||400;
    osc.type='sine';osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(freq*1.35,now+.12);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.07,now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+.17);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.18);
  }catch{}
}
