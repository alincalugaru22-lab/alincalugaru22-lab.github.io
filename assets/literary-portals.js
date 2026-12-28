(()=>{
'use strict';
const section=document.querySelector('#literary-universe[data-portals]');
if(!section)return;
const camera=section.querySelector('.literary-camera'),poster=section.querySelector('#literary-desk-poster'),
 desk=section.querySelector('#literary-desk-film'),film=section.querySelector('#literary-touch-film'),
 choices=section.querySelector('.literary-choices'),skip=section.querySelector('#literary-skip');
const dir='/literary/portals/', motion=matchMedia('(prefers-reduced-motion: reduce)');
const sources={
 latitude:{clip:dir+'latitude-portal-v3.mp4',end:dir+'latitude-handoff-v3.webp',route:'#latitude-atlas',zoomAt:5.0},
 moki:{clip:dir+'moki-portal-v3.mp4',end:dir+'moki-forest-v3.webp',route:'/series/moki-pip/',zoomAt:4.5}
};
let job=null, serial=0, bufferingTimer=0, handoff=null, visibleBefore=false;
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
function resetTransition(){
 ++serial;stopTimer();job=null;releaseVideo(film);section.removeAttribute('data-playing');section.removeAttribute('data-portal-zoom');section.removeAttribute('data-latitude-zoom');delete film.dataset.variant;
 choices.inert=false;skip.hidden=true;skip.disabled=false;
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
  else releaseVideo(film);
 }
 if(!allowed()){desk.pause();film.pause();}
}
function armFallback(ticket,delay=4500){
 stopTimer();bufferingTimer=setTimeout(()=>{if(job?.ticket===ticket&&!job.finishing)finish(true)},delay);
}
function prepare(which){
 if(which==='latitude')window.BNDPrepareLatitudeAtlas?.();
 else if(!document.querySelector('link[data-moki-prefetch]')){
  const link=document.createElement('link');link.rel='prefetch';link.href=sources.moki.route;link.dataset.mokiPrefetch='';document.head.append(link);const bg=document.createElement('link');bg.rel='prefetch';bg.href=dir+'moki-woodland-motion-v5.mp4';document.head.append(bg);
 }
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
 // The destination frame is a still taken from the supplied video, not synthesized.
 const last=new Image();last.src=spec.end;job.last=last;
 film.removeAttribute('data-ready');film.dataset.variant=which;film.preload='auto';if(film.getAttribute('src')!==spec.clip||film.error){film.src=spec.clip;}else if(film.readyState>=1&&film.currentTime>0)film.currentTime=0;
 armFallback(ticket);
 film.play().catch(()=>{if(job?.ticket===ticket&&!job.finishing)finish(true)});
}
function makeHandoff(frameRect,still){
 removeHandoff();
 const box=document.createElement('div');box.id='literary-handoff';box.setAttribute('aria-hidden','true');
 box.style.setProperty('--literary-w',frameRect.width+'px');box.style.setProperty('--literary-h',frameRect.height+'px');
 const img=document.createElement('img');img.alt='';img.src=still;box.append(img);
 document.body.append(box);handoff=box;return box;
}
async function waitForAtlas(){
 const frame=document.getElementById('latitude-atlas-frame'),atlas=document.getElementById('latitude-atlas');
 const until=performance.now()+2800;
 while(performance.now()<until&&(atlas?.getAttribute('aria-hidden')!=='false'||!frame?.hasAttribute('data-ready')))await wait(40);
}
async function revealAtlas(box,rect,skipped){
 if(!box||!box.isConnected)return;
 if(skipped||!CSS.supports('mask-image','radial-gradient(circle,transparent,black)')&&!CSS.supports('-webkit-mask-image','radial-gradient(circle,transparent,black)')){
  const anim=box.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-out',fill:'forwards'});await anim.finished.catch(()=>{});return;
 }
 // The opening is now anchored in the centre of the new clip's portal.
 // Travel forward into it, rather than jumping from a still to the atlas.
 const px=.50,py=.50,x=rect.x+rect.width*px,y=rect.y+rect.height*py;
 const img=box.querySelector('img');img.style.transformOrigin=`${px*100}% ${py*100}%`;
 const target=Math.max(Math.hypot(x,y),Math.hypot(innerWidth-x,y),Math.hypot(x,innerHeight-y),Math.hypot(innerWidth-x,innerHeight-y))+180;
 const time=performance.now(),duration=1350;
 await new Promise(resolve=>{
  function draw(now){
   if(!box.isConnected)return resolve();
   const t=Math.min(1,(now-time)/duration),ease=t*t*(3-2*t);
   img.style.transform=`translate(-50%,-50%) scale(${1+ease*.35})`;
   const q=Math.max(0,Math.min(1,(t-.10)/.90)),e=q*q*(3-2*q);
   const radius=target*e,feather=36+120*e,alpha=Math.min(1,q*4);
   const mask=`radial-gradient(circle at ${x}px ${y}px,rgba(0,0,0,${1-alpha}) ${Math.max(0,radius-feather)}px,#000 ${radius+feather}px)`;
   box.style.maskImage=mask;box.style.webkitMaskImage=mask;
   box.style.opacity=String(1-Math.max(0,(t-.88)/.12));
   if(t<1)requestAnimationFrame(draw);else resolve();
  }requestAnimationFrame(draw);
 });
}
async function finish(skipped=false){
 const current=job;if(!current||current.finishing)return;
 current.finishing=true;stopTimer();skip.disabled=true;desk.pause();film.pause();
 const spec=sources[current.which],rect=camera.getBoundingClientRect();
 try{
  if(current.which==='moki'){
   if(!skipped)try{sessionStorage.setItem('bnd-moki-portal','1')}catch{}
   location.assign(spec.route);return;
  }
  let box=null;
  if(!skipped&&current.last?.complete&&current.last.naturalWidth){
   box=makeHandoff(rect,spec.end);
  }else if(!motion.matches){
   box=makeHandoff(rect,spec.end);box.setAttribute('data-wash','');
  }
  // The actual atlas already loads during the clip. Activate its genuine route.
  location.hash=spec.route;
  if(box){await waitForAtlas();if(location.hash===spec.route)await revealAtlas(box,rect,skipped)}
 }finally{
  if(current.which==='latitude'&&job===current){removeHandoff();resetTransition();if(active())startDesk();}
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
film.addEventListener('timeupdate',()=>{if(job&&!job.finishing&&!film.paused){updatePortalZoom();armFallback(job.ticket,3000)}});
film.addEventListener('ended',()=>finish(false));
film.addEventListener('error',()=>{if(job&&!job.finishing)finish(true)});
skip.addEventListener('click',()=>finish(true));
section.querySelector('.literary-back')?.addEventListener('click',()=>{if(job&&!job.finishing){resetTransition();startDesk()}});
new ResizeObserver(layout).observe(section);
new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['aria-hidden','inert']});
window.addEventListener('hashchange',()=>{if(location.hash!=='#latitude-atlas'&&job?.which==='latitude'&&job.finishing){removeHandoff();resetTransition()}else if(handoff&&location.hash!=='#latitude-atlas')removeHandoff();sync()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelIntent();stopTimer();desk.pause();if(!job)releaseVideo(film);else film.pause();}
 else if(job&&!job.finishing&&active()&&allowed()){armFallback(job.ticket);film.play().catch(()=>finish(true))}
 sync();
});
motion.addEventListener('change',()=>{if(motion.matches&&job&&!job.finishing)finish(true);sync()});
navigator.connection?.addEventListener?.('change',sync);
window.addEventListener('pagehide',()=>{stopTimer();desk.pause();film.pause()});
window.addEventListener('pageshow',()=>{if(active()&&job?.finishing)resetTransition();sync()});
sync();
})();
