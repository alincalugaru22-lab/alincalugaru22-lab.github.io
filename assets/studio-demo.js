(()=>{
'use strict';
const stage=document.getElementById('book'), plane=document.getElementById('bnd-studio-plane'),video=document.getElementById('bnd-studio-video'),nav=document.getElementById('bnd-studio-nav');
if(!stage||!plane||!video||!nav)return;
const studio=plane.parentElement;
const desktop=window.BNDCinemaGeometry.studioMedia,reduced=matchMedia('(prefers-reduced-motion:reduce)');
let inViewport=true,departed=false;
let epoch=0,lastActive=false,dialogOrigin=null,studioOrigin=null;
const moodCovers=[...nav.querySelectorAll('.studio-calm-cover,.studio-mystery-cover,.studio-adventure-cover,.studio-romance-cover,.studio-laughter-cover,.studio-children-cover')].map(cover=>({video:cover.querySelector('video'),poster:cover.querySelector('img')})),moodDialog=document.getElementById('bnd-mood-dialog');
// Show all six posters immediately. Leave the first decode to the studio.
let coverTimer=0, firstTimer=0, coverBudget=0;
// Every mood is available on touch devices too; queue just the initial decodes.
const maxCovers=()=>moodCovers.length;
const constrained=()=>{const c=navigator.connection;return !!c?.saveData||(/^(slow-)?[23]g$/.test(c?.effectiveType||'')||(Number.isFinite(c?.downlink)&&c.downlink>0&&c.downlink<1.25))&&matchMedia('(pointer:coarse)').matches};
function releasePair(){
 clearTimeout(firstTimer);firstTimer=0;coverTimer=0;
 coverBudget=Math.min(coverBudget+2,maxCovers());
 sync();
}
function resetQueue(){
 clearTimeout(firstTimer);clearTimeout(coverTimer);
 firstTimer=coverTimer=coverBudget=0;
}
function scheduleCovers(){
 if(coverTimer||coverBudget>=maxCovers())return;
 if(coverBudget||video.readyState>=2||video.error){
  clearTimeout(firstTimer);firstTimer=0;
  const connection=navigator.connection, slow=connection&&(connection.saveData||/^(2g|slow-2g|3g)$/.test(connection.effectiveType)||connection.downlink<2);
  coverTimer=setTimeout(releasePair,slow?(coverBudget?700:400):(coverBudget?160:120));
 }else if(!firstTimer)firstTimer=setTimeout(releasePair,1800);
}
let layoutWidth=0,layoutHeight=0;
function layout(){
 // The landscape studio is not laid out at all while portrait/another scene is active.
 if(!desktop.matches||stage.dataset.view!=='entrance')return;
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 if(w===layoutWidth&&h===layoutHeight)return;
 layoutWidth=w;layoutHeight=h;
 const {scale,y}=window.BNDCinemaGeometry.studio(w,h);
 plane.style.setProperty('--studio-scale',scale);
 plane.style.top=y+'px';
}
const expand=document.getElementById('studio-fullscreen'),root=document.documentElement;
if(expand&&document.fullscreenEnabled&&root.requestFullscreen){
 const notice=document.getElementById('studio-fullscreen-notice');
 let owner=false,noticeTimer;
 function clearNotice(){clearTimeout(noticeTimer);notice.textContent=''}
 function refresh(){
  const full=document.fullscreenElement===root;
  expand.setAttribute('aria-label',full?'Exit full screen':'Full screen');
  expand.hidden=!!document.fullscreenElement&&!full;
  if(!full)owner=false;
 }
 function exitIfNeeded(){
  clearNotice();
  const scene=stage.dataset.view==='entrance'||stage.hasAttribute('data-garden-home');
  if(owner&&(!desktop.matches||!scene)&&document.fullscreenElement===root)
   document.exitFullscreen().catch(refresh);
 }
 expand.addEventListener('click',async()=>{
  try{
   if(document.fullscreenElement===root)await document.exitFullscreen();
   else{
    await root.requestFullscreen({navigationUI:'hide'});
    owner=true;
    exitIfNeeded();
   }
  }catch{
   refresh();clearNotice();
   if(!document.fullscreenElement){
    notice.textContent='Full screen is unavailable in this browser.';
    noticeTimer=setTimeout(clearNotice,3500);
   }
  }
 });
 desktop.addEventListener('change',exitIfNeeded);
 document.addEventListener('fullscreenchange',refresh);
 new MutationObserver(exitIfNeeded).observe(stage,{attributes:true,attributeFilter:['data-view','data-garden-home']});
 refresh();
}
// The portal enters "opening" only after a frame is available. Preserve the
// last rendered studio (including the six current video frames) until the
// blend ends. A skip, rotation or chapter change releases it immediately.
studio.addEventListener('animationend',event=>{
 if(event.target!==studio||event.animationName!=='studio-departure')return;
 departed=true;
 sync();
});
function sync(){
 const phase=stage.dataset.phase;
 if(phase!=='opening')departed=false;
 const entrance=desktop.matches&&stage.dataset.view==='entrance';
 const blending=entrance&&phase==='opening'&&stage.hasAttribute('data-studio-take')&&!departed&&!reduced.matches;
 studio.toggleAttribute('data-dissolve',blending);
 const active=entrance&&(phase==='intro'||phase==='loading'||blending);
 if(active){const poster=plane.querySelector('img');if(!poster.getAttribute('src'))poster.src=poster.dataset.studioSrc;}
 const shouldPlay=active&&!blending&&!stage.hasAttribute('data-background-paused')&&inViewport&&!reduced.matches&&!document.hidden&&!constrained()&&!moodDialog?.open;
 if(shouldPlay)scheduleCovers();else resetQueue();
 let index=0;
 for(const {video:coverVideo,poster} of moodCovers){
  if(active&&poster&&!poster.getAttribute('src'))poster.src=poster.dataset.coverPoster;
  index++;
  if(!coverVideo)continue;
  if(shouldPlay&&index>Math.min(coverBudget,maxCovers())){coverVideo.pause();coverVideo.removeAttribute("data-ready");continue;}
  if(shouldPlay){if(!coverVideo.getAttribute('src'))coverVideo.src=coverVideo.dataset.coverSrc||'/assets/mood/calm-waterfall-v5-cover.mp4';if(coverVideo.paused)coverVideo.play().catch(()=>{});}
  else{coverVideo.pause();if(!active||reduced.matches||constrained())coverVideo.removeAttribute('data-ready');}
 }
 nav.inert=!(active&&stage.dataset.phase==='intro');
 if(nav.inert)nav.setAttribute('aria-hidden','true');
 else nav.removeAttribute('aria-hidden');
 // Back → Forward opens a studio shortcut without a second click.
 if(!active&&lastActive&&!studioOrigin&&history.state?.bndStudioRoute===location.hash){
  studioOrigin=[...nav.querySelectorAll('[data-route]')]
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
 if(!shouldPlay){epoch++;video.pause();if(!active||reduced.matches||constrained())video.removeAttribute('data-ready');}
 else{
  if(!video.getAttribute('src'))video.src='/entrance/studio-gemini-steam30-optimized-28.mp4?v=final28a';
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
document.getElementById('bnd-mood-dialog')?.addEventListener('close',()=>{if(dialogOrigin&&desktop.matches&&stage.dataset.phase==='intro')dialogOrigin.focus({preventScroll:true});dialogOrigin=null;});
if(moodDialog)new MutationObserver(sync).observe(moodDialog,{attributes:true,attributeFilter:['open']});
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
 if(inViewport!==entry.isIntersecting){inViewport=entry.isIntersecting;sync()}
}).observe(stage);
window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
new ResizeObserver(layout).observe(stage);
new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
navigator.connection?.addEventListener?.('change',sync);stage.addEventListener('bnd:motion',sync);desktop.addEventListener('change',sync);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{resetQueue();video.pause();moodCovers.forEach(({video:coverVideo})=>coverVideo?.pause())});
sync();
})();
