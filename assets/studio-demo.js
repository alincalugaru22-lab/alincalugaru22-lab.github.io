(()=>{
'use strict';
const stage=document.getElementById('book'), plane=document.getElementById('bnd-studio-plane'),video=document.getElementById('bnd-studio-video'),nav=document.getElementById('bnd-studio-nav');
if(!stage||!plane||!video||!nav)return;
const desktop=matchMedia('(min-width:1000px) and (min-height:500px) and (min-aspect-ratio:6/5)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let epoch=0,lastActive=false,dialogOrigin=null;
function layout(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 const contain=Math.min(w/1280,h/720),cover=Math.max(w/1280,h/720);
 // Fill ordinary desktop windows. Limit cropping on unusually wide/tall screens to preserve all books.
 const safe=Math.min(cover,w/1050,h/645);
 plane.style.setProperty('--studio-scale',Math.max(contain,safe));
}
function sync(){
 const active=desktop.matches&&stage.dataset.view==='entrance'&&['intro','loading'].includes(stage.dataset.phase);
 const shouldPlay=active&&!reduced.matches&&!document.hidden&&!navigator.connection?.saveData;
 nav.inert=!(active&&stage.dataset.phase==='intro');
 if(!shouldPlay){epoch++;video.pause();if(!active||reduced.matches)video.removeAttribute('data-ready');}
 else{
  if(!video.getAttribute('src'))video.src='/entrance/studio-gemini.mp4';
  if(video.paused){const ticket=++epoch;video.play().then(()=>{if(ticket!==epoch||!desktop.matches||document.hidden)video.pause();else if(video.readyState>=2)video.setAttribute('data-ready','')}).catch(()=>{});}
 }
 if(!active&&lastActive&&video.readyState)video.currentTime=0;
 lastActive=active;
 layout();
}
video.addEventListener('playing',()=>{if(!video.paused&&desktop.matches&&!document.hidden)video.setAttribute('data-ready','')});
video.addEventListener('error',()=>video.removeAttribute('data-ready'));
nav.addEventListener('click',event=>{
 const target=event.target.closest('.studio-target');if(!target||!desktop.matches||nav.inert||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(target.dataset.door!==undefined){document.getElementById('portal').click();return;}
 if(target.dataset.mood){dialogOrigin=target;const trigger=document.getElementById('bnd-mood-inscription'),dialog=document.getElementById('bnd-mood-dialog');trigger.click();if(dialog.open)dialog.querySelector('[data-mood="'+target.dataset.mood+'"]')?.click();return;}
 if(target.dataset.route)stage.dispatchEvent(new CustomEvent('bnd:studio-route',{detail:target.dataset.route}));
});
document.getElementById('studio-site-nav').addEventListener('click',e=>{const a=e.target.closest('[data-route]');if(!a)return;e.preventDefault();stage.dispatchEvent(new CustomEvent('bnd:studio-route',{detail:a.dataset.route}));});
document.getElementById('bnd-mood-dialog')?.addEventListener('close',()=>{if(dialogOrigin&&desktop.matches&&stage.dataset.phase==='intro')dialogOrigin.focus({preventScroll:true});dialogOrigin=null;});
new ResizeObserver(layout).observe(stage);
new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
desktop.addEventListener('change',sync);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>video.pause());
sync();
})();
