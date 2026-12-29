(()=>{'use strict';
if(parent===window)return;
const world=document.body.classList.contains('moki-forest-page')?'moki':'latitude',root=document.documentElement;
const send=(type,more={})=>parent.postMessage({type,world,...more},location.origin);
let generation=0,enabled=false;
async function mode(on){
 const g=++generation;enabled=on;root.toggleAttribute('data-portal-continuity',on);
 document.dispatchEvent(new Event('bnd:continuity:mode'));
 if(!on)return;
 const imgs=[...document.images];for(const im of imgs)im.loading='eager';
 await Promise.race([Promise.allSettled([document.fonts.ready,...imgs.map(im=>im.decode())]),new Promise(r=>setTimeout(r,4500))]);
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 if(g!==generation||!enabled)return;
 send('bnd:continuity:ready');
 // Respect an existing explicit atlas animation preference.
 const button=document.getElementById('background-motion');if(button)send('bnd:continuity:motion',{on:button.getAttribute('aria-pressed')!=='false'});
}
window.addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='bnd:continuity:mode'&&e.data.world===world)mode(e.data.enabled===true)});
document.getElementById('background-motion')?.addEventListener('click',()=>{if(enabled)queueMicrotask(()=>send('bnd:continuity:motion',{on:document.getElementById('background-motion').getAttribute('aria-pressed')==='true'}))});
try{mode(parent.document.getElementById('book')?.dataset.continuityWorld===world)}catch{}
})();
