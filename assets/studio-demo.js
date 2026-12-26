(()=>{
'use strict';
const stage=document.getElementById('book'), plane=document.getElementById('bnd-studio-plane'),video=document.getElementById('bnd-studio-video'),nav=document.getElementById('bnd-studio-nav');
if(!stage||!plane||!video||!nav)return;
const desktop=matchMedia('(min-width:1000px) and (min-height:500px) and (min-aspect-ratio:6/5)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let inViewport=true;
let epoch=0,lastActive=false,dialogOrigin=null,studioOrigin=null;
const moodCovers=[...nav.querySelectorAll('.studio-calm-cover,.studio-mystery-cover,.studio-adventure-cover,.studio-romance-cover,.studio-laughter-cover,.studio-children-cover')].map(cover=>({video:cover.querySelector('video'),poster:cover.querySelector('img')})),moodDialog=document.getElementById('bnd-mood-dialog');
// Show all six posters immediately. Leave the first decode to the studio.
let coverTimer=0, firstTimer=0, coverBudget=0;
function releasePair(){
 clearTimeout(firstTimer);firstTimer=0;coverTimer=0;
 coverBudget=Math.min(coverBudget+2,moodCovers.length);
 sync();
}
function resetQueue(){
 clearTimeout(firstTimer);clearTimeout(coverTimer);
 firstTimer=coverTimer=coverBudget=0;
}
function scheduleCovers(){
 if(coverTimer||coverBudget===moodCovers.length)return;
 if(coverBudget||video.readyState>=2||video.error){
  clearTimeout(firstTimer);firstTimer=0;
  coverTimer=setTimeout(releasePair,coverBudget?160:120);
 }else if(!firstTimer)firstTimer=setTimeout(releasePair,1800);
}
function layout(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 const contain=Math.min(w/1280,h/720),cover=Math.max(w/1280,h/720);
 // Fill ordinary desktop windows. Limit cropping on unusually wide/tall screens to preserve all books.
 const safe=Math.min(cover,w/1050,h/645);
 plane.style.setProperty('--studio-scale',Math.max(contain,safe));
}
function sync(){
 const active=desktop.matches&&stage.dataset.view==='entrance'&&['intro','loading'].includes(stage.dataset.phase);
 if(active){const poster=plane.querySelector('img');if(!poster.getAttribute('src'))poster.src=poster.dataset.studioSrc;}
 const shouldPlay=active&&!stage.hasAttribute('data-background-paused')&&inViewport&&!reduced.matches&&!document.hidden&&!navigator.connection?.saveData&&!moodDialog?.open;
 if(shouldPlay)scheduleCovers();else resetQueue();
 let index=0;
 for(const {video:coverVideo,poster} of moodCovers){
  if(active&&poster&&!poster.getAttribute('src'))poster.src=poster.dataset.coverPoster;
  index++;
  if(!coverVideo||shouldPlay&&index>coverBudget&&!coverVideo.hasAttribute('src'))continue;
  if(shouldPlay){if(!coverVideo.getAttribute('src'))coverVideo.src=coverVideo.dataset.coverSrc||'/assets/mood/calm-waterfall-v5-cover.mp4';if(coverVideo.paused)coverVideo.play().catch(()=>{});}
  else{coverVideo.pause();if(!active||reduced.matches)coverVideo.removeAttribute('data-ready');}
 }
 nav.inert=!(active&&stage.dataset.phase==='intro');
 // Back → Forward opens a studio shortcut without a second click.
 if(!active&&lastActive&&!studioOrigin&&history.state?.bndStudioRoute===location.hash){
  studioOrigin=[...stage.querySelectorAll('#bnd-studio-nav [data-route],#studio-site-nav [data-route]')]
    .find(el=>el.dataset.route===location.hash);
 }
 // On desktop the shared portal is hidden. Wait until its visible counterpart
 // is interactive again and keep any focus already restored by the router.
 if(!nav.inert&&studioOrigin){
  const focused=document.activeElement;
  if(!focused||focused===document.body||focused.id==='portal'||focused.closest('[inert]')||
     !focused.getClientRects().length||getComputedStyle(focused).visibility==='hidden')
   studioOrigin.focus({preventScroll:true});
  studioOrigin=null;
 }
 if(!desktop.matches)studioOrigin=null;
 if(!shouldPlay){epoch++;video.pause();if(!active||reduced.matches)video.removeAttribute('data-ready');}
 else{
  if(!video.getAttribute('src'))video.src='/entrance/studio-gemini.mp4';
  if(video.paused){const ticket=++epoch;video.play().then(()=>{if(ticket!==epoch||!desktop.matches||document.hidden)video.pause();else if(video.readyState>=2)video.setAttribute('data-ready','')}).catch(()=>{});}
 }
 if(!active&&lastActive){
  // Free all seven studio decoders when another scene takes over.
  for(const clip of [video,...moodCovers.map(c=>c.video)]){
   if(!clip?.hasAttribute('src'))continue;
   clip.removeAttribute('src');clip.load();
  }
 }
 lastActive=active;
 layout();
}
for(const {video:coverVideo} of moodCovers){
 coverVideo?.addEventListener('playing',()=>{if(!coverVideo.paused)coverVideo.setAttribute('data-ready','')});
 coverVideo?.addEventListener('error',()=>coverVideo.removeAttribute('data-ready'));
}
video.addEventListener('playing',()=>{if(!video.paused&&desktop.matches&&!document.hidden){video.setAttribute('data-ready','');if(firstTimer)scheduleCovers()}});
video.addEventListener('error',()=>video.removeAttribute('data-ready'));
nav.addEventListener('click',event=>{
 const target=event.target.closest('.studio-target');if(!target||!desktop.matches||nav.inert)return;
 event.preventDefault();
 if(target.dataset.door!==undefined){studioOrigin=target;document.getElementById('portal').click();return;}
 if(target.dataset.mood){dialogOrigin=target;const trigger=document.getElementById('bnd-mood-inscription'),dialog=document.getElementById('bnd-mood-dialog');trigger.click();if(dialog.open)dialog.querySelector('[data-mood="'+target.dataset.mood+'"]')?.click();return;}
 if(target.dataset.route){studioOrigin=target;stage.dispatchEvent(new CustomEvent('bnd:studio-route',{detail:target.dataset.route}));}
});
document.getElementById('studio-site-nav').addEventListener('click',e=>{const a=e.target.closest('[data-route]');if(!a)return;e.preventDefault();studioOrigin=a;stage.dispatchEvent(new CustomEvent('bnd:studio-route',{detail:a.dataset.route}));});
document.getElementById('bnd-mood-dialog')?.addEventListener('close',()=>{if(dialogOrigin&&desktop.matches&&stage.dataset.phase==='intro')dialogOrigin.focus({preventScroll:true});dialogOrigin=null;});
if(moodDialog)new MutationObserver(sync).observe(moodDialog,{attributes:true,attributeFilter:['open']});
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
 if(inViewport!==entry.isIntersecting){inViewport=entry.isIntersecting;sync()}
}).observe(stage);
window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
new ResizeObserver(layout).observe(stage);
new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
stage.addEventListener('bnd:motion',sync);desktop.addEventListener('change',sync);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{resetQueue();video.pause();moodCovers.forEach(({video:coverVideo})=>coverVideo?.pause())});
sync();
})();
