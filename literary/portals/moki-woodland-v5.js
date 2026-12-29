/* Forward-only, pre-rendered seamless woodland. Keep one decoder and a matching fallback frame. */
(()=>{'use strict';
 const v=document.getElementById('moki-woodland-a');if(!v)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const allowed=()=>!motion.matches&&!navigator.connection?.saveData&&!document.hidden&&!document.documentElement.hasAttribute('data-portal-continuity');
 let ticket=0;
 async function sync(){const id=++ticket;
  if(!allowed()){v.pause();return}
  if(!v.hasAttribute('src')){v.muted=true;v.defaultMuted=true;v.src=v.dataset.src;v.preload='auto'}
  try{await v.play();if(id!==ticket)return;if(!allowed()){v.pause();return}
   if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(()=>{if(id===ticket&&allowed())v.dataset.ready=''});
   else v.dataset.ready='';
  }catch{if(id===ticket)v.removeAttribute('data-ready')}
 }
 v.addEventListener('error',()=>v.removeAttribute('data-ready'));
 document.addEventListener('bnd:continuity:mode',sync);document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
 navigator.connection?.addEventListener?.('change',sync);
 window.addEventListener('pagehide',()=>{++ticket;v.pause()});window.addEventListener('pageshow',sync);sync();
})();
