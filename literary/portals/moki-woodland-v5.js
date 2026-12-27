/* Native, forward-only motion from Alin's complete 10-second background film.
   Stagger playback windows and overlap the two images, never hard-loop a video. */
(()=>{'use strict';
 const films=[document.getElementById('moki-woodland-a'),document.getElementById('moki-woodland-b')];if(films.some(v=>!v))return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const allowed=()=>!motion.matches&&!navigator.connection?.saveData&&!document.hidden;
 let front=0,raf=0,swapping=false,swapAt=Infinity,serial=0,warmed=false,retry=0;
 function source(v){if(!v.hasAttribute('src')){v.muted=true;v.src=v.dataset.src;v.preload='auto';}}
 function plan(v){swapAt=Number.isFinite(v.duration)?Math.max(v.currentTime+.5,v.duration-1.2-Math.random()*.55):Infinity;}
 function startClock(){if(!raf&&allowed())raf=requestAnimationFrame(tick);}
 function stopClock(){if(raf)cancelAnimationFrame(raf);raf=0;}
 function prepare(v){source(v);const seek=()=>{try{v.currentTime=.05+Math.random()*.95}catch{}};if(v.readyState)seek();else v.addEventListener('loadedmetadata',seek,{once:true});}
 function visibleFrame(v){return new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve()};const timer=setTimeout(finish,230);if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(finish);else requestAnimationFrame(finish);});}
 async function handoff(){if(swapping||!allowed())return;swapping=true;const ticket=++serial,old=films[front],nextIndex=1-front,next=films[nextIndex];source(next);
  try{await Promise.race([next.play(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Decoder unavailable')),1400))]);await visibleFrame(next);if(ticket!==serial||!allowed())return;
   // The outgoing image remains fully visible under the incoming image.
   old.removeAttribute('data-front');next.setAttribute('data-front','');next.setAttribute('data-ready','');
   await new Promise(resolve=>setTimeout(resolve,720));if(ticket!==serial)return;
   old.pause();old.removeAttribute('data-ready');front=nextIndex;retry=0;plan(next);prepare(old);
  }catch{next.pause();next.removeAttribute('data-ready');next.removeAttribute('data-front');old.setAttribute('data-front','');retry++;swapAt=Math.max(old.currentTime+.15,old.duration-.30);if(retry>2){/* Keep the last clean frame instead of flashing a broken decoder. */old.pause();swapAt=Infinity;}}
  finally{if(ticket===serial){swapping=false;startClock();}}
 }
 function tick(){raf=0;if(!allowed())return;const v=films[front];if(!swapping&&!v.paused&&v.currentTime>=swapAt)handoff();if(!swapping&&v.ended&&retry<3)handoff();startClock();}
 async function resume(){if(!allowed()){stopClock();films.forEach(v=>v.pause());if(motion.matches||navigator.connection?.saveData)films.forEach(v=>v.removeAttribute('data-ready'));return;}
  const v=films[front];source(v);v.setAttribute('data-front','');try{await v.play();await visibleFrame(v);if(!allowed())return;v.setAttribute('data-ready','');if(!warmed){warmed=true;prepare(films[1-front]);}if(!Number.isFinite(swapAt)||swapAt<=v.currentTime)plan(v);startClock();}catch{v.removeAttribute('data-ready');}}
 for(const v of films){v.addEventListener('loadedmetadata',()=>{if(v===films[front])plan(v)});v.addEventListener('error',()=>{if(v===films[front])v.removeAttribute('data-ready')});}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopClock();films.forEach(v=>v.pause());}else resume();});motion.addEventListener('change',resume);navigator.connection?.addEventListener?.('change',resume);
 window.addEventListener('pagehide',()=>{stopClock();films.forEach(v=>v.pause());});window.addEventListener('pageshow',resume);resume();
})();
