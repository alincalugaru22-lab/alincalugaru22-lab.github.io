(()=>{'use strict';
const stage=document.getElementById('book'),section=document.querySelector('#literary-universe[data-portals]');
if(!stage||!section)return;
const camera=section.querySelector('.literary-camera'),poster=section.querySelector('#literary-desk-poster'),desk=section.querySelector('#literary-desk-film'),film=section.querySelector('#literary-touch-film'),choices=section.querySelector('.literary-choices'),skip=section.querySelector('#literary-skip');
const dir='/literary/portals/', motion=matchMedia('(prefers-reduced-motion: reduce)'),W=1280,H=720;
const worlds={
 latitude:{clip:dir+'latitude-continuity-v4.mp4',still:dir+'latitude-end.webp',route:'#latitude-atlas',frame:'latitude-atlas-frame',zoomAt:5,showAt:9,loopStart:239/24},
 moki:{clip:dir+'moki-continuity-v4.mp4',still:dir+'moki-end.webp',route:'#moki-collection',frame:'moki-collection-frame',page:'/series/moki-pip/?portal=1&v=continuity-v4',zoomAt:4.5,showAt:7.65,loopStart:228/24}
};
for(const spec of Object.values(worlds)){spec.frameEl=document.getElementById(spec.frame);spec.target=document.querySelector(spec.route);}
const mokiFrame=worlds.moki.frameEl,mokiSection=worlds.moki.target,mokiLoading=document.getElementById('moki-collection-loading');
const plane=document.createElement('div'),lens=document.createElement('div'),still=document.createElement('img');
plane.id='literary-continuity';plane.hidden=true;plane.setAttribute('aria-hidden','true');lens.className='continuity-lens';still.className='continuity-still';still.alt='';still.hidden=true;
lens.append(film,still);plane.append(lens);stage.append(plane);
const active=()=>section.getAttribute('aria-hidden')==='false'&&!section.inert;
const targetActive=s=>s.target?.getAttribute('aria-hidden')==='false'&&!s.target.inert;
const allowed=()=>!motion.matches&&!navigator.connection?.saveData&&!document.hidden;
const bgKeys=['backgroundColor','backgroundImage','backgroundPosition','backgroundSize','backgroundRepeat'];
let job=null,serial=0,frameId=0,frameType='',intentTimer=0,wasActive=false;
const diagnostics=window.BNDPortalContinuity={version:'v4',sessions:[]};
function size(el,w,h){const s=w/h<1.12?Math.min(w/810,h/720):Math.min(Math.max(w/W,h/H),h/510);el.style.setProperty('--literary-w',W*s+'px');el.style.setProperty('--literary-h',H*s+'px');el.style.setProperty('--literary-portal-scale',Math.max(1,w/(W*s),h/(H*s*(w<h?.88:1))));}
function layout(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(active())size(camera,section.clientWidth,section.clientHeight);size(lens,w,h);plane.toggleAttribute('data-portrait',w<h);}
function release(v){v.pause();v.removeAttribute('data-ready');if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}}
function cancelFrame(){if(frameId){if(frameType==='video')film.cancelVideoFrameCallback?.(frameId);else cancelAnimationFrame(frameId)}frameId=0}
function cancelIntent(){clearTimeout(intentTimer);intentTimer=0}
function send(spec,type,extra={}){spec.frameEl?.contentWindow?.postMessage({type,world:spec===worlds.moki?'moki':'latitude',...extra},location.origin)}
function prepareMoki(){if(!mokiFrame.hasAttribute('src')){mokiFrame.loading='eager';mokiFrame.src=worlds.moki.page}}
function clearMoki(){if(targetActive(worlds.moki)||job?.which==='moki')return;mokiFrame.removeAttribute('data-ready');if(mokiFrame.hasAttribute('src'))mokiFrame.removeAttribute('src');if(mokiLoading)mokiLoading.hidden=false;}
function prepare(j){
 if(j.which==='latitude'){window.BNDPrepareLatitudeAtlas?.();if(!j.spec.frameEl.hasAttribute('src')){j.spec.frameEl.loading='eager';j.spec.frameEl.src=j.spec.frameEl.dataset.src;}}
 else prepareMoki();
 send(j.spec,'bnd:continuity:mode',{enabled:true});
}
function startDesk(){
 if(!active()||job)return;layout();
 if(!poster.hasAttribute('src'))poster.src=poster.dataset.src||dir+'desk-poster-v1.webp';
 if(!allowed()){desk.pause();return;}if(!desk.hasAttribute('src'))desk.src=dir+'desk-loop-v1.mp4';if(desk.paused)desk.play().catch(()=>{});
}
function cleanup(){
 const j=job;job=null;++serial;cancelFrame();cancelIntent();
 if(j){clearTimeout(j.startTimer);clearTimeout(j.deadline);clearTimeout(j.routeTimer);j.animation?.cancel();j.zoomAnimation?.cancel();send(j.spec,'bnd:continuity:mode',{enabled:false});j.record.ended=performance.now();}
 delete stage.dataset.continuityWorld;delete stage.dataset.continuityPlaying;delete stage.dataset.continuityZoom;delete stage.dataset.continuityReveal;
 section.removeAttribute('data-playing');choices.inert=false;skip.hidden=true;skip.disabled=false;skip.textContent='Skip animation';
 plane.hidden=true;plane.removeAttribute('data-zoom');release(film);still.hidden=true;still.removeAttribute('src');clearMoki();
}
function sync(){const a=active();if(a){wasActive=true;startDesk();}else if(wasActive){wasActive=false;release(desk);cancelIntent();if(!job?.routing)cleanup();}
 if(targetActive(worlds.moki))prepareMoki();else clearMoki();
}
function showPlane(j){
 if(job!==j||j.first)return;
 j.first=true;const cs=getComputedStyle(section);for(const k of bgKeys)plane.style[k]=cs[k];
 plane.hidden=false;film.dataset.ready='';stage.dataset.continuityPlaying='';desk.pause();clearTimeout(j.startTimer);j.record.first=performance.now()-j.record.start;
}
function zoom(j){
 if(job!==j||plane.hasAttribute('data-zoom'))return;
 const prev=lens.getBoundingClientRect();
 stage.dataset.continuityZoom='';layout();
 const r=lens.getBoundingClientRect(),sx=prev.width/r.width,dx=prev.left+prev.width/2-r.left-r.width/2,dy=prev.top+prev.height/2-r.top-r.height/2;
 plane.dataset.zoom='';
 // One camera plane, compositor-only push-in; no bitmap copies.
 j.zoomAnimation=lens.animate([{transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+sx+')'},{transform:'translate(-50%,-50%) scale('+getComputedStyle(lens).getPropertyValue('--literary-portal-scale').trim()+')'}],{duration:motion.matches?0:1180,easing:'cubic-bezier(.22,.61,.36,1)'});
}
function schedule(j){cancelFrame();if(job!==j||j.static||j.routing)return;const tick=(t,m)=>{frameId=0;if(job!==j||j.static||j.routing)return;
 if(film.readyState>=2&&!j.first)showPlane(j);
 const time=m?.mediaTime??film.currentTime;
 if(j.first){if(time>=j.spec.zoomAt)zoom(j);if(time>=j.spec.showAt){j.pending=true;requestReveal(j);}}
 if(!j.routing)schedule(j);
 };if(film.requestVideoFrameCallback){frameType='video';frameId=film.requestVideoFrameCallback(tick)}else{frameType='raf';frameId=requestAnimationFrame(t=>tick(t))}
}
function begin(which){
 if(!active()||job||!worlds[which])return;
 cancelIntent();const spec=worlds[which];const record={world:which,start:performance.now(),viewport:[stage.clientWidth,stage.clientHeight],loops:0,waiting:0};diagnostics.sessions.push(record);
 const j=job={id:++serial,which,spec,record,ready:false,pending:false,first:false,static:false,routing:false,motion:true};
 stage.dataset.continuityWorld=which;section.dataset.playing='';choices.inert=true;skip.hidden=false;skip.disabled=false;
 prepare(j);still.src=spec.still;still.decode().catch(()=>{});
 if(!allowed()){useStill(j);return}
 film.preload='auto';if(film.getAttribute('src')!==spec.clip||film.error)film.src=spec.clip;else if(film.currentTime)film.currentTime=0;
 j.startTimer=setTimeout(()=>{if(job===j&&!j.first)useStill(j)},7000);
 j.deadline=setTimeout(()=>{if(job===j&&!j.routing){j.pending=true;if(!j.ready)fallbackRoute(j);else useStill(j)}},18000);
 film.play().catch(()=>useStill(j));schedule(j);
}
function useStill(j){
 if(job!==j||j.routing||j.static)return;j.static=true;j.pending=true;cancelFrame();film.pause();
 const done=()=>{if(job!==j||j.routing)return;showPlane(j);still.hidden=false;zoom(j);requestReveal(j)};
 still.decode().then(done).catch(()=>{if(job===j)fallbackRoute(j)});
}
function requestReveal(j){
 if(job!==j||j.routing||!j.pending||!j.ready||!j.first)return;
 reveal(j);
}
function fallbackRoute(j){
 if(job!==j)return;const route=j.spec.route;cleanup();location.hash=route;
}
function reveal(j){
 if(job!==j||j.routing)return;j.routing=true;cancelFrame();clearTimeout(j.deadline);clearTimeout(j.startTimer);skip.hidden=true;skip.disabled=true;zoom(j);stage.dataset.continuityReveal='';j.record.reveal=performance.now()-j.record.start;j.record.media=film.currentTime;
 location.hash=j.spec.route;
 const started=performance.now();
 function activate(){
  if(job!==j||location.hash!==j.spec.route)return;
  if(!targetActive(j.spec)){if(performance.now()-started<3500){j.routeTimer=setTimeout(activate,30);return}fallbackRoute(j);return}
  // The actual destination background is transparent, so the exact same decoded video continues underneath.
  j.animation=j.spec.target.animate([{opacity:0},{opacity:1}],{duration:motion.matches?0:j.static?340:1850,easing:'cubic-bezier(.27,.06,.24,1)',fill:'forwards'});
  delete stage.dataset.continuityReveal;
  j.animation.finished.then(()=>{if(job!==j)return;j.arrived=true;if(!j.motion||motion.matches)film.pause();j.animation.cancel();j.animation=null;j.record.arrive=performance.now()-j.record.start;const q=film.getVideoPlaybackQuality?.();if(q)j.record.quality={total:q.totalVideoFrames,dropped:q.droppedVideoFrames};if(j.which==='moki')j.spec.frameEl.focus({preventScroll:true});}).catch(()=>{});
 }
 activate();
}
for(const spec of Object.values(worlds)){
 spec.frameEl?.addEventListener('load',()=>{if(spec===worlds.moki&&mokiFrame.hasAttribute('src')){try{if(mokiFrame.contentWindow.location.pathname!=='/series/moki-pip/')return}catch{return}mokiFrame.dataset.ready='';if(mokiLoading)mokiLoading.hidden=true;}
 if(job?.spec===spec)send(spec,'bnd:continuity:mode',{enabled:true});});
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin)return;
 if(e.source===mokiFrame.contentWindow&&targetActive(worlds.moki)&&e.data?.type==='bnd:moki:back'){window.v6Navigate?.('#literary-universe');return}
 const j=job;if(!j||e.source!==j.spec.frameEl.contentWindow||e.data?.world!==j.which)return;
 if(e.data.type==='bnd:continuity:ready'){j.ready=true;j.record.ready=performance.now()-j.record.start;requestReveal(j)}
 else if(e.data.type==='bnd:continuity:motion'){j.motion=!!e.data.on;if(j.motion&&!j.static&&!document.hidden)film.play().catch(()=>{});else if(j.routing)film.pause();}
});
choices.addEventListener('click',e=>{const a=e.target.closest('a[data-universe]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;if(!worlds[a.dataset.universe])return;e.preventDefault();e.stopPropagation();begin(a.dataset.universe)});
function predict(which){cancelIntent();if(!active()||job||!allowed()||!worlds[which]||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||''))return;intentTimer=setTimeout(()=>{if(!job&&active()){film.preload='metadata';film.src=worlds[which].clip}},180)}
choices.addEventListener('pointerover',e=>{const a=e.target.closest('a[data-universe]');if(a&&!a.contains(e.relatedTarget))predict(a.dataset.universe)});choices.addEventListener('focusin',e=>{const a=e.target.closest('a[data-universe]');if(a)predict(a.dataset.universe)});choices.addEventListener('pointerleave',cancelIntent,{passive:true});
desk.addEventListener('playing',()=>{if(active()&&!job&&allowed())desk.dataset.ready=''});desk.addEventListener('error',()=>desk.removeAttribute('data-ready'));
film.addEventListener('waiting',()=>{if(job)job.record.waiting++});
film.addEventListener('ended',()=>{const j=job;if(!j||j.static)return;film.currentTime=j.spec.loopStart;j.record.loops++;if(j.motion&&!document.hidden)film.play().catch(()=>{});if(!j.routing)schedule(j)});
film.addEventListener('error',()=>{if(job&&!job.routing)useStill(job)});
skip.addEventListener('click',()=>{if(job){skip.disabled=true;skip.textContent='Opening…';useStill(job)}});
section.querySelector('.literary-back')?.addEventListener('click',()=>{if(job)cleanup()});
new ResizeObserver(layout).observe(stage);new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['aria-hidden','inert']});new MutationObserver(sync).observe(mokiSection,{attributes:true,attributeFilter:['aria-hidden','inert']});
window.addEventListener('hashchange',()=>{if(job&&location.hash!=='#literary-universe'&&(!job.routing||location.hash!==job.spec.route))cleanup();else if(job?.routing&&location.hash!==job.spec.route)cleanup();sync()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){desk.pause();film.pause();cancelFrame()}else if(job&&!job.static&&job.motion){film.play().catch(()=>{if(!job?.routing)useStill(job)});if(!job.routing)schedule(job)}else if(!job)startDesk()});
motion.addEventListener('change',()=>{if(job&&motion.matches){if(!job.routing)useStill(job);else film.pause()}else if(!job)startDesk()});
window.addEventListener('pagehide',()=>{desk.pause();film.pause();cancelFrame()});window.addEventListener('pageshow',()=>{if(job&&!job.static&&job.motion&&!document.hidden){film.play().catch(()=>{});if(!job.routing)schedule(job)}sync()});
sync();
})();
