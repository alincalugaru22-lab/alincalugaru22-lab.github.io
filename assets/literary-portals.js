(()=>{
'use strict';
const section=document.querySelector('#literary-universe[data-portals]');
if(!section)return;
const camera=section.querySelector('.literary-camera'),poster=section.querySelector('#literary-desk-poster'),
 desk=section.querySelector('#literary-desk-film'),film=section.querySelector('#literary-touch-film'),
 choices=section.querySelector('.literary-choices'),skip=section.querySelector('#literary-skip');
const dir='/literary/portals/', motion=matchMedia('(prefers-reduced-motion: reduce)');
const sources={
 latitude:{clip:dir+'latitude-portal-v3.mp4',route:'#latitude-atlas',zoomAt:5.0,fade:1480},
 moki:{clip:dir+'moki-portal-v3.mp4',route:'#moki-collection',page:'/series/moki-pip/?portal=1',zoomAt:4.5,fade:1250}
};
const mokiSection=document.getElementById('moki-collection'),mokiFrame=document.getElementById('moki-collection-frame'),mokiLoading=document.getElementById('moki-collection-loading');
let job=null, serial=0, bufferingTimer=0, handoff=null, visibleBefore=false, mokiReadyAt=0;
const mokiActive=()=>mokiSection?.getAttribute('aria-hidden')==='false'&&!mokiSection.inert;
const active=()=>section.getAttribute('aria-hidden')==='false'&&!section.inert;
const allowed=()=>!motion.matches&&!navigator.connection?.saveData&&!document.hidden;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function layout(){
 if(!active())return;
 const w=section.clientWidth,h=section.clientHeight;
 if(!w||!h)return;
 // On a portrait screen crop the empty margins of the same photograph, keeping
 // both entire bindings. On landscape fill the display unless the books would clip.
 const s=w/h<1.12?Math.min(w/810,h/720):Math.min(Math.max(w/1280,h/720),h/510);
 camera.style.setProperty('--literary-w',(1280*s)+'px');
 camera.style.setProperty('--literary-h',(720*s)+'px');
 // A proportional cover crop, identical to the destination forest's fit.
 camera.style.setProperty('--literary-portal-scale',String(Math.max(1,w/(1280*s),h/(720*s))));
}
function releaseVideo(v){v.pause();v.removeAttribute('data-ready');if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}}
function stopTimer(){clearTimeout(bufferingTimer);bufferingTimer=0}
function removeHandoff(){handoff?.remove();handoff=null}
function releaseMoki(){if(!mokiFrame||mokiActive())return;mokiReadyAt=0;mokiFrame.removeAttribute('data-ready');if(mokiFrame.hasAttribute('src'))mokiFrame.removeAttribute('src');if(mokiLoading)mokiLoading.hidden=false;}
function prepareMoki(){if(!mokiFrame)return;if(!mokiFrame.hasAttribute('src')){mokiReadyAt=0;mokiFrame.loading='eager';mokiFrame.src=sources.moki.page;}}
function syncMoki(){if(mokiActive()){prepareMoki();return;}if(job?.which==='moki'&&active())return;if(job?.which==='moki'&&job.finishing&&location.hash===sources.moki.route)return;releaseMoki();}
mokiFrame?.addEventListener('load',()=>{if(!mokiFrame.hasAttribute('src'))return;try{if(mokiFrame.contentWindow.location.pathname!=='/series/moki-pip/')return;}catch{return;}mokiReadyAt=performance.now()+650;mokiFrame.setAttribute('data-ready','');if(mokiLoading)mokiLoading.hidden=true;});
if(mokiSection)new MutationObserver(syncMoki).observe(mokiSection,{attributes:true,attributeFilter:['aria-hidden','inert']});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===mokiFrame?.contentWindow&&mokiActive()&&e.data?.type==='bnd:moki:back'){window.v6Navigate?.('#literary-universe');}});
function resetTransition(){
 ++serial;stopTimer();job=null;releaseVideo(film);section.removeAttribute('data-playing');section.removeAttribute('data-portal-zoom');section.removeAttribute('data-latitude-zoom');delete film.dataset.variant;
 choices.inert=false;skip.hidden=true;skip.disabled=false;syncMoki();
}
function startDesk(){
 if(!active())return;
 layout();
 if(!poster.hasAttribute('src'))poster.src=poster.dataset.src||dir+'desk-poster-v1.webp';
 if(!allowed()||job){desk.pause();return;}
 if(!desk.hasAttribute('src'))desk.src=dir+'desk-loop-v1.mp4';
 if(desk.paused)desk.play().catch(()=>{});
}
function sync(){
 const now=active();
 if(now){visibleBefore=true;startDesk();if(job&&!job.finishing&&allowed()&&film.hasAttribute('data-ready'))film.play().catch(()=>{});}
 else if(visibleBefore){
  visibleBefore=false;cancelIntent();releaseVideo(desk);
  if(!job?.finishing)resetTransition();
  // Retain the decoder during the cross-dissolve; the exact last frame is sampled into the overlay.
 }
 if(!allowed()){desk.pause();film.pause();}
}
function armFallback(ticket,delay=4500){
 stopTimer();bufferingTimer=setTimeout(()=>{if(job?.ticket===ticket&&!job.finishing)finish(true)},delay);
}
function prepare(which){
 if(which==='latitude')window.BNDPrepareLatitudeAtlas?.();
 else prepareMoki();
}
const canPredict=()=>active()&&allowed()&&!job&&!/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'');
let intentTimer=0;
function cancelIntent(){clearTimeout(intentTimer);intentTimer=0;}
function predict(which){
 cancelIntent();if(!canPredict()||!sources[which])return;
 intentTimer=setTimeout(()=>{intentTimer=0;if(!canPredict())return;const clip=sources[which].clip;if(film.getAttribute('src')!==clip){film.preload='metadata';film.src=clip;}},180);
}
choices.addEventListener('pointerover',e=>{const a=e.target.closest('a[data-universe]');if(a&&!a.contains(e.relatedTarget))predict(a.dataset.universe);});
choices.addEventListener('focusin',e=>{const a=e.target.closest('a[data-universe]');if(a)predict(a.dataset.universe);});
choices.addEventListener('pointerleave',cancelIntent,{passive:true});

// Start the push-in only when the original book has opened and the portal is visible.
// CSS limits the movement to small portrait screens; all other renderings stay fixed.
function updatePortalZoom(){
 if(!job||job.finishing||!active()||!allowed()||!film.hasAttribute('data-ready'))return;
 if(film.currentTime>=sources[job.which].zoomAt&&!section.hasAttribute('data-portal-zoom')){
  layout();section.setAttribute('data-portal-zoom','');
 }
}
function select(which){
 if(!active()||job||!sources[which])return;
 cancelIntent();const ticket=++serial, spec=sources[which];
 job={which,ticket,finishing:false,rect:null};section.setAttribute('data-playing','');
 choices.inert=true;skip.hidden=false;skip.disabled=false;
 prepare(which);
 film.removeAttribute('data-ready');film.dataset.variant=which;film.preload='auto';if(film.getAttribute('src')!==spec.clip||film.error){film.src=spec.clip;}else if(film.readyState>=1&&film.currentTime>0)film.currentTime=0;
 armFallback(ticket);
 film.play().catch(()=>{if(job?.ticket===ticket&&!job.finishing)finish(true)});
}
// Match the exact decoded frame and its on-screen crop. No separately exported still,
// no second zoom, and no radial wipe. Both original destinations load beneath it.
function makeHandoff(rect){
 removeHandoff();
 if(!film.hasAttribute('data-ready')||film.readyState<2||!film.videoWidth||!film.videoHeight)return null;
 const box=document.createElement('div');box.id='literary-handoff';box.setAttribute('aria-hidden','true');
 const canvas=document.createElement('canvas');canvas.width=film.videoWidth;canvas.height=film.videoHeight;
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return null;
 try{ctx.drawImage(film,0,0,canvas.width,canvas.height);}catch{return null;}
 const cameraStyle=getComputedStyle(camera),sectionStyle=getComputedStyle(section);
 for(const name of ['backgroundColor','backgroundImage','backgroundPosition','backgroundSize','backgroundRepeat'])box.style[name]=sectionStyle[name];
 Object.assign(canvas.style,{position:'absolute',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',transform:'none'});
 for(const name of ['maskImage','maskSize','maskPosition','maskRepeat','webkitMaskImage','webkitMaskSize','webkitMaskPosition','webkitMaskRepeat'])if(cameraStyle[name])canvas.style[name]=cameraStyle[name];
 box.append(canvas);document.body.append(box);handoff=box;return {box,canvas,ctx};
}
function destinationReady(which){
 if(which==='moki')return !!mokiFrame?.hasAttribute('data-ready')&&performance.now()>=mokiReadyAt;
 return !!document.getElementById('latitude-atlas-frame')?.hasAttribute('data-ready');
}
function destinationActive(which){
 return document.getElementById(sources[which].route.slice(1))?.getAttribute('aria-hidden')==='false';
}
async function waitForDestination(current,limit=5000){
 const until=performance.now()+limit;
 while(job===current&&active()&&!destinationReady(current.which)&&performance.now()<until)await wait(40);
 return job===current&&active()&&destinationReady(current.which);
}
async function dissolve(surface,current,skipped){
 if(!surface||!surface.box.isConnected||job!==current)return;
 const duration=motion.matches?0:skipped?260:sources[current.which].fade,start=performance.now();
 await new Promise(resolve=>{
  function draw(time){
   if(job!==current||!surface.box.isConnected||location.hash!==sources[current.which].route)return resolve();
   // During the final fraction of playback keep sampling the original frame.
   if(film.readyState>=2&&!film.ended&&!film.paused)try{surface.ctx.drawImage(film,0,0,surface.canvas.width,surface.canvas.height);}catch{}
   const t=duration?Math.min(1,Math.max(0,(time-start)/duration)):1,q=t*t*(3-2*t);
   surface.box.style.opacity=String(1-q);
   if(t<1)requestAnimationFrame(draw);else resolve();
  }requestAnimationFrame(draw);
 });
}
async function finish(skipped=false){
 const current=job;if(!current||current.finishing)return;
 current.finishing=true;stopTimer();skip.disabled=true;desk.pause();current.routeStarted=false;
 const spec=sources[current.which];
 try{
  // On slow connections retain the final decoded image while the real page loads.
  const ready=destinationReady(current.which)||await waitForDestination(current,skipped?1800:5000);
  if(job!==current||!active())return;
  if(!ready&&current.which==='moki'){
   // Canonical page remains the reliable no-frame fallback, preserving all links.
   location.assign('/series/moki-pip/');return;
  }
  const surface=motion.matches?null:makeHandoff(camera.getBoundingClientRect());
  current.routeStarted=true;
  location.hash=spec.route;
  if(surface){
   const until=performance.now()+3000;
   while(job===current&&location.hash===spec.route&&(!destinationActive(current.which)||!destinationReady(current.which))&&performance.now()<until)await wait(40);
   if(job===current&&location.hash===spec.route)await dissolve(surface,current,skipped);
  }
  if(current.which==='moki'&&mokiActive())mokiFrame?.focus({preventScroll:true});
 }finally{
  if(job===current){removeHandoff();resetTransition();if(active())startDesk();}
 }
}
choices.addEventListener('click',e=>{
 const a=e.target.closest('a[data-universe]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
 if(motion.matches||navigator.connection?.saveData)return;
 e.preventDefault();e.stopPropagation();select(a.dataset.universe);
});
desk.addEventListener('playing',()=>{if(active()&&!job&&allowed())desk.setAttribute('data-ready','')});
desk.addEventListener('error',()=>desk.removeAttribute('data-ready'));
film.addEventListener('playing',()=>{
 const ticket=job?.ticket;if(!ticket)return;
 const show=()=>{if(job?.ticket!==ticket||job.finishing||!active())return;film.setAttribute('data-ready','');desk.pause();updatePortalZoom();armFallback(ticket,3000)};
 if(film.requestVideoFrameCallback)film.requestVideoFrameCallback(show);else requestAnimationFrame(show);
});
film.addEventListener('timeupdate',()=>{if(job&&!job.finishing&&!film.paused){updatePortalZoom();armFallback(job.ticket,3000);if(destinationReady(job.which)&&Number.isFinite(film.duration)&&film.duration-film.currentTime<=.24)finish(false)}});
film.addEventListener('ended',()=>finish(false));
film.addEventListener('error',()=>{if(job&&!job.finishing)finish(true)});
skip.addEventListener('click',()=>finish(true));
section.querySelector('.literary-back')?.addEventListener('click',()=>{if(job){removeHandoff();resetTransition();startDesk()}});
new ResizeObserver(layout).observe(section);
new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['aria-hidden','inert']});
window.addEventListener('hashchange',()=>{if(job&&location.hash!=='#literary-universe'&&(!job.routeStarted||location.hash!==sources[job.which].route)){removeHandoff();resetTransition()}else if(job?.routeStarted&&location.hash!==sources[job.which].route){removeHandoff();resetTransition()}sync();syncMoki()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelIntent();stopTimer();desk.pause();if(!job)releaseVideo(film);else film.pause();}
 else if(job&&!job.finishing&&active()&&allowed()){armFallback(job.ticket);film.play().catch(()=>finish(true))}
 sync();
});
motion.addEventListener('change',()=>{if(motion.matches&&job&&!job.finishing)finish(true);sync()});
navigator.connection?.addEventListener?.('change',sync);
window.addEventListener('pagehide',()=>{stopTimer();desk.pause();film.pause()});
window.addEventListener('pageshow',()=>{if(active()&&job?.finishing){removeHandoff();resetTransition()}sync();syncMoki()});
sync();syncMoki();
})();
