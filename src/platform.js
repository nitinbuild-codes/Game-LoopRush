import {FULL_PLATFORM} from './build-config.js';
export async function initPlatform() {
  if(!FULL_PLATFORM)return null;
  try {
    if(!globalThis.CrazyGames?.SDK) {
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        const timer=setTimeout(()=>reject(Error('SDK load timeout')),8000);
        script.src='https://sdk.crazygames.com/crazygames-sdk-v3.js';
        script.onload=()=>{clearTimeout(timer);resolve();};
        script.onerror=()=>{clearTimeout(timer);reject(Error('SDK load failed'));};
        document.head.append(script);
      });
    }
    const sdk=globalThis.CrazyGames?.SDK;
    if(!sdk)return null;
    await sdk.init();
    sdk.game?.loadingStart?.();sdk.game?.loadingStop?.();
    return sdk;
  }catch{return null;}
}
export function requestTransitionAd(sdk) {
  return new Promise(resolve=>{
    if(!sdk?.ad?.requestAd){resolve(false);return;}
    try{sdk.ad.requestAd('midgame',{adStarted(){},adFinished(){resolve(true);},adError(){resolve(false);}});}
    catch{resolve(false);}
  });
}
export function gameplayStart(sdk){try{sdk?.game?.gameplayStart?.();}catch{}}
export function gameplayStop(sdk){try{sdk?.game?.gameplayStop?.();}catch{}}
