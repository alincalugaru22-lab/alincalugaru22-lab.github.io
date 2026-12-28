(()=>{'use strict';const stage=document.getElementById('book'),intro=document.getElementById('world-film'),poster=document.getElementById('petals-poster'),world=document.getElementById('world-scene'),ambient=document.getElementById('world-tail');if(!stage||!intro||!poster)return;const geometry=window.BNDCinemaGeometry;
const mobile=matchMedia('(max-aspect-ratio:4/5)');
let mode,settled=false,activeGarden=false,arrivalWatch=0,frameRequest=0,orientationPoster=null,mediaEpoch=0;
const variant=()=>mobile.matches?'mobile':'desktop';
const file=(type,suffix)=>'/garden/v6-'+type+'-'+mode+suffix;
const desktopBird='/garden/garden-flight-26d.mp4';
// Play the approach only once. The last 17 frames lead back to the
// keyframe at frame 38 (24 fps). Keep the same decoder and visible surface.
const desktopReturn=38/24+0.001;
const desktopBirdPoster='/garden/garden-bird-original.webp';
const finalPoster=()=>mode==='desktop'?desktopBirdPoster:'/garden/petals-mobile.webp';
// The portrait petals unfold under the existing ivory veil. Reveal their
// lettering with the first picture, keeping the poster and loop cues independent.
const landing=()=>1;
const portraitArrival='/garden/arrival-3s-mobile.mp4';
const arrivalPoster=()=>mode==='desktop'?desktopBirdPoster:'/garden/arrival-3s-mobile.webp';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let ambientEpoch=0;
function canAnimate(){return !stage.hasAttribute("data-background-paused")&&!document.hidden&&!reducedMotion.matches&&!navigator.connection?.saveData;}
// The two MP4 fragments start at frames 0 and 38. Reuse the second
// fragment on a continuous timeline so the decoder never seeks at a join.
// The same file is directly playable if Media Source is unavailable.
let flight=null;
const flightCodec='video/mp4; codecs="avc1.64001f"';
const cycle=181/24,firstEnd=219/24,loopByte=1746274,flightSize=9031248;
function releaseFlight(){
  if(!flight)return;
  const old=flight;flight=null;
  old.abort.abort();
  if(old.url)URL.revokeObjectURL(old.url);
  ambient.removeAttribute('src');ambient.load();
}
function extendFlight(){
  const f=flight,buffer=f?.buffer;
  if(!f?.repeat||!buffer||buffer.updating||!canAnimate()||!activeGarden||f.media.readyState!=='open')return;
  try{
    // At most the current segment, its predecessor and one ahead.
    const buffered=buffer.buffered,now=ambient.currentTime;
    if(buffered.length&&now-buffered.start(0)>2*cycle){
      buffer.remove(0,now-cycle);return;
    }
    if(f.next-now>2.5)return;
    buffer.timestampOffset=f.count*cycle;
    buffer.appendBuffer(f.repeat);
    f.next=firstEnd+f.count*cycle;f.count++;
  }catch{f.fallback()}
}
ambient.addEventListener('timeupdate',extendFlight);
function prepareAmbient(){
  ambient.preload='auto';
  if(mode!=='desktop'||flight)return;
  const f=flight={abort:new AbortController(),count:1,next:firstEnd};
  const signal=f.abort.signal;
  f.fallback=()=>{
    if(f!==flight||f.native)return;
    f.native=true;f.abort.abort();
    if(f.url)URL.revokeObjectURL(f.url);
    f.url=null;f.media=null;f.buffer=null;f.repeat=null;
    ambient.src=desktopBird;
    if(activeGarden&&settled&&canAnimate())queueMicrotask(()=>{if(f===flight&&ambient.paused)syncAmbient()});
  };
  if(!window.MediaSource?.isTypeSupported?.(flightCodec)){f.fallback();return}
  try{
    const media=f.media=new MediaSource();
    media.addEventListener('sourceopen',async()=>{
      if(f!==flight||signal.aborted)return;
      try{
        const buffer=f.buffer=media.addSourceBuffer(flightCodec);
        buffer.addEventListener('error',f.fallback,{signal});
        const response=await fetch(desktopBird,{signal});
        if(!response.ok||!response.body)throw Error('Missing garden film');
        const stream=response.body.getReader(),data=new Uint8Array(flightSize);
        let cursor=0,appended=0;
        // Start decoding while the rest of the film is arriving.
        while(!signal.aborted){
          const {done,value}=await stream.read();
          if(value){data.set(value,cursor);cursor+=value.byteLength}
          if(cursor>appended&&(done||cursor-appended>=262144)){
            await new Promise((resolve,reject)=>{
              buffer.addEventListener('updateend',()=>{signal.removeEventListener('abort',reject);resolve()},{once:true,signal});
              signal.addEventListener('abort',reject,{once:true});
              buffer.appendBuffer(data.subarray(appended,cursor));
            });
            appended=cursor;
          }
          if(done)break;
        }
        if(signal.aborted)return;
        if(cursor!==flightSize||new DataView(data.buffer).getUint32(loopByte+4)!==0x6d6f6f66)throw Error('Unexpected garden film');
        f.repeat=data.subarray(loopByte);
        buffer.addEventListener('updateend',extendFlight,{signal});
        extendFlight();
      }catch{f.fallback()}
    },{once:true,signal});
    ambient.src=f.url=URL.createObjectURL(media);
  }catch{f.fallback()}
}
let flightFrame=0,paintFallback=0;
function cancelReveal(){
  ambientEpoch++;
  clearTimeout(paintFallback);
  if(flightFrame)ambient.cancelVideoFrameCallback?.(flightFrame);
  flightFrame=paintFallback=0;
}
function stopAmbient(){
  cancelReveal();
  ambient.removeAttribute('data-nature-active');
  ambient.pause();
}
function syncAmbient(){
  if(!activeGarden||!settled||!stage.hasAttribute('data-garden-finished')||!canAnimate()){stopAmbient();return;}
  if(stage.hasAttribute('data-garden-join')){
    // Prebuffer behind the real garden still. Never paint a paused decoder.
    prepareAmbient();return;
  }
  if(!ambient.paused&&ambient.hasAttribute('data-nature-active'))return;
  cancelReveal();
  const epoch=ambientEpoch;
  if(mode==='desktop'&&ambient.ended)ambient.currentTime=desktopReturn;
  prepareAmbient();
  const reveal=()=>{
    if(epoch!==ambientEpoch||ambient.paused||ambient.seeking||ambient.readyState<2||
       !ambient.videoWidth||!activeGarden||!canAnimate()||stage.hasAttribute('data-garden-join'))return;
    ambient.setAttribute('data-nature-active','');
    cancelReveal();
  };
  // Arm before play so even the first decoded frame can be used. Some
  // mobile browsers throttle video callbacks while a surface is hidden.
  if(ambient.requestVideoFrameCallback)flightFrame=ambient.requestVideoFrameCallback(reveal);
  ambient.play().then(()=>{
    if(epoch!==ambientEpoch)return;
    if(!flightFrame)requestAnimationFrame(reveal);
    paintFallback=setTimeout(reveal,120);
  }).catch(()=>{
    if(epoch===ambientEpoch){cancelReveal();ambient.removeAttribute('data-nature-active')}
  });
}
ambient.addEventListener('pause',()=>{
  if(ambient.paused&&!ambient.ended)ambient.removeAttribute('data-nature-active');
});
ambient.hidden=false;ambient.muted=true;ambient.defaultMuted=true;
ambient.addEventListener('ended',()=>{
  if(mode==='desktop'&&ambient.ended)syncAmbient();
});
ambient.addEventListener('error',()=>{
  if(flight&&!flight.native)flight.fallback();
  else ambient.removeAttribute('data-nature-active');
});
document.addEventListener('visibilitychange',()=>{syncAmbient();if(document.hidden)clearTimeout(arrivalWatch);else if(activeGarden&&!stage.hasAttribute('data-garden-finished'))armArrival();});
reducedMotion.addEventListener('change',syncAmbient);
window.addEventListener('pagehide',stopAmbient);
function setPoster(src){if(poster.getAttribute('src')!==src)poster.src=src;}
function preloadPosters(){
  // Match the native surface to the HTML still even if playback is denied.
  const still=finalPoster();
  if(ambient.getAttribute('poster')!==still)ambient.poster=still;
  intro.poster=arrivalPoster();
  setPoster(settled?finalPoster():arrivalPoster());
}
function showFinal(){
  if(!mode)return;
  settled=true;clearTimeout(arrivalWatch);
  setPoster(finalPoster());stage.setAttribute('data-petals-visible','');
}
function showArrival(){
  stopAmbient();settled=false;stage.removeAttribute('data-petals-visible');stage.removeAttribute('data-arrival-frame');stage.removeAttribute('data-garden-fallback');stage.removeAttribute('data-garden-finished');
  if(stage.dataset.phase!=='intro')preloadPosters();
  if(mode==='desktop'&&activeGarden)stage.setAttribute('data-petals-visible','');
}
function finishGarden(){
  showFinal();stage.setAttribute('data-garden-finished','');stage.setAttribute('data-garden-fallback','');
  window.BNDSceneMedia?.finish();syncAmbient();labelMotion();
}
function fallback(){
  if(activeGarden&&!stage.hasAttribute('data-garden-finished'))finishGarden();
}
function armArrival(){
  clearTimeout(arrivalWatch);
  if(activeGarden&&!stage.hasAttribute('data-garden-finished')&&!document.hidden)arrivalWatch=setTimeout(fallback,8000);
}
function progress(t=intro.currentTime){
  if(!activeGarden||stage.hasAttribute('data-garden-finished'))return;
  if(intro.readyState>=2&&!intro.seeking)stage.setAttribute('data-arrival-frame','');
  armArrival();
  if(t>=landing()){if(canAnimate())ambient.preload='auto';if(!settled)showFinal();if(!intro.seeking&&intro.readyState>=2&&stage.hasAttribute('data-garden-fallback')){const epoch=mediaEpoch;const reveal=()=>{if(epoch===mediaEpoch&&activeGarden&&!intro.seeking&&intro.currentTime>=landing())stage.removeAttribute('data-garden-fallback');};if(intro.requestVideoFrameCallback)intro.requestVideoFrameCallback(reveal);else requestAnimationFrame(reveal);}}
  else if(!settled)armArrival();
}
function selectMedia(){
  const v=variant();if(v===mode)return false;mode=v;mediaEpoch++;
  // Encoded from the approved original footage, not dependent on
  // playbackRate support or on the display refresh rate.
  stopAmbient();releaseFlight();ambient.loop=mode==='mobile';ambient.preload='none';
  if(ambient.loop)ambient.src=file('nature','.mp4');
  else if(ambient.hasAttribute('src')){ambient.removeAttribute('src');ambient.load()}
  // Only portrait mode has a separate arrival. Avoid a second video request
  // from the idle arrival element when the desktop film is already buffered.
  if(mode==='mobile'){
    intro.querySelector('source').src=portraitArrival;
    intro.src=portraitArrival;
  }else if(intro.hasAttribute('src')){
    intro.removeAttribute('src');intro.querySelector('source').removeAttribute('src');intro.load();
  }
  intro.loop=false;intro.playbackRate=1;
  if(stage.dataset.phase!=='intro')preloadPosters();
  if(settled)showFinal();else showArrival();
  return true;
}
function watchFrame(_now,meta){
  frameRequest=0;progress(meta?.mediaTime??intro.currentTime);
  if(!intro.paused&&!intro.ended&&activeGarden&&!stage.hasAttribute('data-garden-finished')&&intro.requestVideoFrameCallback)
    frameRequest=intro.requestVideoFrameCallback(watchFrame);
}
intro.addEventListener('playing',()=>{
  if(!activeGarden||stage.hasAttribute('data-garden-finished'))return;
  if(settled&&intro.currentTime<landing()){
    stage.setAttribute('data-garden-fallback','');intro.currentTime=landing();
  }else{
    progress();
    if(intro.requestVideoFrameCallback&&!frameRequest)frameRequest=intro.requestVideoFrameCallback(watchFrame);
  }
});
intro.addEventListener('timeupdate',()=>progress());
intro.addEventListener('loadeddata',()=>{if(activeGarden&&!intro.paused)progress();});
intro.addEventListener('seeked',()=>progress());
intro.addEventListener('ended',()=>{if(activeGarden)finishGarden();});
intro.addEventListener('error',fallback);
intro.addEventListener('waiting',armArrival);

function projectNote(plane){
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=plane.dataset.quad.split(' ').map(p=>p.split(',').map(Number));
  const [W,H]=plane.dataset.size.split(',').map(Number),xA=x1-x2,xB=x3-x2,xC=x0-x1+x2-x3,yA=y1-y2,yB=y3-y2,yC=y0-y1+y2-y3,det=xA*yB-xB*yA;
  const g=(xC*yB-xB*yC)/det,k=(xA*yC-xC*yA)/det;
  plane.style.width=W+'px';plane.style.height=H+'px';
  plane.style.transform='matrix3d('+[(x1-x0+g*x1)/W,(y1-y0+g*y1)/W,0,g/W,(x3-x0+k*x3)/H,(y3-y0+k*y3)/H,0,k/H,0,0,1,0,x0,y0,0,1].join(',')+')';
}
document.querySelectorAll('.bnd-door-note').forEach(projectNote);
// The portrait close-up magnifies the raster lettering. Place the same HTML
// inscription on the moving page, using the preloaded portrait poster as paper.
// Frame numbers are from the existing 24 fps film. After frame 68 the note
// is outside the picture. The film and the desktop composition never change.
const pageTrack=[
 [0,450,561,574,544,662,601,518,630],
 [8,446,566,571,549,662,608,514,637],
 [16,440,574,569,556,663,618,510,651],
 [24,431,585,566,566,665,634,503,670],
 [32,418,600,561,579,666,655,492,697],
 [40,402,619,556,594,669,682,478,730],
 [48,383,643,549,614,671,716,461,772],
 [56,358,670,542,636,673,756,440,822],
 [64,332,703,534,661,675,800,418,877],
 [69,314,727,527,680,677,834,403,914]
];
const noteTrack=document.createElement('div'),pagePlane=document.createElement('div');
const inscription=stage.querySelector('.bnd-old-note').cloneNode(true);
noteTrack.id='bnd-opening-track';noteTrack.setAttribute('aria-hidden','true');
inscription.className='bnd-door-note bnd-opening-note';
pagePlane.className='bnd-track-base';pagePlane.append(inscription);
noteTrack.append(pagePlane);stage.querySelector('#opening-film').after(noteTrack);
let plateReady=false,platePending=false,lastNoteFrame=-1;
function alignPage(frame){
  const upper=pageTrack.findIndex(row=>row[0]>frame);
  if(upper<1)return;
  const a=pageTrack[upper-1],b=pageTrack[upper];
  const p=a.slice(1).map((v,i)=>v+(b[i+1]-v)*(frame-a[0])/(b[0]-a[0]));
  const corner=(u,v)=>[0,1].map(i=>(1-v)*((1-u)*p[i]+u*p[i+2])+v*((1-u)*p[i+6]+u*p[i+4])).join(',');
  inscription.dataset.quad=[corner(.055,.055),corner(.96,.055),corner(.96,.96),corner(.055,.96)].join(' ');
  projectNote(inscription);
}
function preparePage(){
  if(!mobile.matches||plateReady||platePending||navigator.connection?.saveData)return;
  platePending=true;
  const plate=document.getElementById('entrance-fallback');
  Promise.all([plate.decode(),document.fonts.load('33px MagnoliaApproved')]).then(()=>{
    plateReady=true;lastNoteFrame=-1;positionOpening();
  }).catch(()=>{platePending=false});
}
function followPage(t){
  const frame=Math.max(0,Math.round(t*24));
  const visible=plateReady&&mobile.matches&&stage.dataset.phase==='opening'&&frame<69&&opening.currentSrc.endsWith('/door-v6-lettered.mp4');
  if(visible&&frame!==lastNoteFrame){alignPage(frame);lastNoteFrame=frame}
  noteTrack.toggleAttribute('data-active',visible);
}
let doorGeometry,openingFrame=0,layoutWidth=0,layoutHeight=0,layoutMobile=null;
 const deskVideo=document.getElementById('bnd-desktop-ambient');
 // Native closed landscape shot, stop before door motion. The complete
 // unmodified ten-second opening only plays after the portal gesture.
 const DESKTOP_HOLD=1.65;
 let deskActive=false,deskFrame=0,deskEpoch=0,deskFinished=false;
 function cancelDeskFrame(){if(deskFrame&&deskVideo?.cancelVideoFrameCallback)deskVideo.cancelVideoFrameCallback(deskFrame);deskFrame=0;}
 // Native 24 fps camera move, measured at the upper gilded edge.
 // Each row is [frame, centre x, centre y, zoom, change in slope].
 // Reuse the same decoder and callback that stop the closed-door shot.
 const coverLabel=deskVideo?.parentElement.querySelector('.bnd-door-touch');
 const coverTrack=[
   [0,696.50,168.58,1,0],[10,697.19,166.37,1.011,.001],
   [20,697.93,163.35,1.031,0],[30,699.28,159.20,1.057,-.003],
   [35,700.19,156.81,1.074,-.005],[39,700.96,154.57,1.089,-.012],
   [41,701.24,153.41,1.093,-.015]
 ];
 let coverFrame=-1;
 function alignCover(time){
   const f=Math.min(41,Math.max(0,Math.round(time*24)));
   if(!coverLabel||f===coverFrame)return;
   coverFrame=f;
   const i=Math.max(1,coverTrack.findIndex(row=>row[0]>=f));
   const a=coverTrack[i-1],b=coverTrack[i],t=(f-a[0])/(b[0]-a[0]);
   const at=k=>a[k]+t*(b[k]-a[k]);
   coverLabel.style.setProperty('--film-camera',
     'translate('+at(1)+'px,'+at(2)+'px) matrix('+at(3)+','+(at(3)*at(4))+',0,'+at(3)+',0,0) translate(-696.5px,-168.58px)');
 }
 function watchDesk(_now,meta){
   deskFrame=0;
   if(!deskActive||document.hidden||!deskVideo)return;
   alignCover(meta?.mediaTime??deskVideo.currentTime);
   deskVideo.setAttribute('data-ready','');
   if((meta?.mediaTime??deskVideo.currentTime)>=DESKTOP_HOLD){deskFinished=true;deskVideo.pause();return;}
   if(!deskVideo.paused&&deskVideo.requestVideoFrameCallback)deskFrame=deskVideo.requestVideoFrameCallback(watchDesk);
 }
 function syncDesk(){
   if(!deskVideo)return;
   const active=!window.BNDCinemaGeometry.studioMedia.matches&&!mobile.matches&&stage.dataset.view==='entrance'&&['intro','loading'].includes(stage.dataset.phase);
   if(!active){if(deskActive){deskEpoch++;deskVideo.pause();cancelDeskFrame();deskVideo.removeAttribute('data-ready');}deskActive=false;deskFinished=false;return;}
   if(!deskActive){deskActive=true;deskFinished=false;deskEpoch++;deskVideo.removeAttribute('data-ready');if(deskVideo.currentTime)deskVideo.currentTime=0;}
   if(!canAnimate()||deskFinished){deskVideo.pause();cancelDeskFrame();return;}
   if(!deskVideo.getAttribute('src'))deskVideo.src='/entrance/door-v6-lettered.mp4#t=0,1.65';
   if(!deskVideo.paused)return;
   const epoch=deskEpoch;
   deskVideo.play().then(()=>{if(epoch!==deskEpoch||!deskActive||!canAnimate()){deskVideo.pause();return;}if(deskVideo.requestVideoFrameCallback&&!deskFrame)deskFrame=deskVideo.requestVideoFrameCallback(watchDesk);}).catch(()=>{});
 }
 deskVideo?.addEventListener('timeupdate',()=>{if(!deskActive)return;if(deskVideo.readyState>=2){
   if(!deskVideo.requestVideoFrameCallback||!deskVideo.hasAttribute('data-ready'))alignCover(deskVideo.currentTime);
   deskVideo.setAttribute('data-ready','');
 }if(deskVideo.currentTime>=DESKTOP_HOLD-.035){deskFinished=true;deskVideo.pause();cancelDeskFrame();}});
 deskVideo?.addEventListener('pause',()=>{
   if(deskActive&&deskVideo.readyState>=2)alignCover(deskVideo.currentTime);
 });
 deskVideo?.addEventListener('error',()=>{deskVideo.removeAttribute('data-ready');deskFinished=true;});
 document.addEventListener('visibilitychange',syncDesk);
 reducedMotion.addEventListener('change',syncDesk);

const openingEase=(t,start,duration)=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,(t-start)/duration)));
// Approved mobile film framing: unchanged first 5.8s, then the original
// 10-second film pans smoothly to the reviewed final crop (783/1280).
function positionOpening(t=opening.currentTime){
  if(!doorGeometry||!opening)return;
  const d=doorGeometry,w=layoutWidth;
  followPage(t);
  let x=d.x;
  if(mobile.matches&&['opening','reveal'].includes(stage.dataset.phase)){
    const center=622+103*openingEase(t,5.8,2.2)+58*openingEase(t,7.9,1.2);
    const cx=Math.max(w/(2*d.sx),Math.min(d.bw-w/(2*d.sx),center));
    x=w/2+(d.bw/2-cx)*d.sx;
  }
  const nextLeft=x+'px';
  if(stage.style.getPropertyValue('--opening-left')!==nextLeft)stage.style.setProperty('--opening-left',nextLeft);
}
function stopOpeningFrame(){
  if(!openingFrame)return;
  if(opening.cancelVideoFrameCallback)opening.cancelVideoFrameCallback(openingFrame);
  else cancelAnimationFrame(openingFrame);
  openingFrame=0;
}
function watchOpening(_now,meta){
  openingFrame=0;
  positionOpening(meta?.mediaTime??opening.currentTime);
  armOpeningFrame();
}
function armOpeningFrame(){
  if(openingFrame||!mobile.matches||stage.dataset.phase!=='opening'||opening.paused||opening.ended||document.hidden)return;
  openingFrame=opening.requestVideoFrameCallback?opening.requestVideoFrameCallback(watchOpening):requestAnimationFrame(watchOpening);
}
function syncOpeningFrame(){
  positionOpening();
  if(!mobile.matches||stage.dataset.phase!=='opening'||opening.paused||opening.ended||document.hidden)stopOpeningFrame();
  else armOpeningFrame();
}
function layout(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||!geometry)return;
  // Avoid repeated full geometry writes from phase/resize observers at an unchanged size.
  if(w===layoutWidth&&h===layoutHeight&&layoutMobile===mobile.matches){syncOpeningFrame();return;}
  layoutWidth=w;layoutHeight=h;layoutMobile=mobile.matches;
  const d=doorGeometry=geometry.door(w,h),g=geometry.garden(w,h);
  pagePlane.style.transform='scale('+d.sx+','+d.sy+')';
   if(!mobile.matches){const cover=Math.max(w/1280,h/720),x=p=>w/2+(p-640)*cover,y=p=>h/2+(p-360)*cover,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));for(const [k,v] of Object.entries({'--desktop-cover':cover,'--desktop-mood-x':clamp(x(696),130,w-130)+'px','--desktop-mood-y':clamp(y(102),27,h-50)+'px','--desktop-focus-left':clamp(x(602),5,w-10)+'px','--desktop-focus-right':clamp(w-x(793),5,w-10)+'px','--desktop-focus-top':clamp(y(130),5,h-10)+'px','--desktop-focus-bottom':clamp(h-y(497),5,h-10)+'px'}))stage.style.setProperty(k,v);}
  const surface=stage.querySelector('.bnd-door-desktop');
  // The approved original portrait film is shown at natural proportions.
  // On wide screens it is framed like the approved demo; other scenes retain their existing wide composition.
  const scale=Math.max(Math.min(w,h*768/1344)/768,h/1344);
  const oldCenter=Math.min(w/2,w-16-(681-384)*scale);
  const oldLeft=oldCenter-384*scale,oldTop=h/2-672*scale;
  for(const [k,v] of Object.entries({'--old-scale':scale,'--old-center':oldCenter+'px','--old-width':768*scale+'px','--old-mood-x':oldLeft+540*scale+'px','--old-mood-y':oldTop+195*scale+'px','--old-mood-size':Math.max(11,Math.min(18,22*scale))+'px'}))stage.style.setProperty(k,v);
  for(const [k,v] of Object.entries({'--door-sx':d.sx,'--door-sy':d.sy,'--door-left':d.x+'px','--door-top':d.y+'px'}))surface.style.setProperty(k,v);
  for(const [k,v] of Object.entries({'--garden-base-w':g.bw+'px','--garden-base-h':g.bh+'px','--garden-render-w':g.w+'px','--garden-render-h':g.h+'px','--garden-sx':g.sx,'--garden-sy':g.sy,'--garden-left':g.x+'px','--garden-top':g.y+'px','--touch-min':(44/g.sy)+'px','--opening-width':d.w+'px','--opening-height':d.h+'px','--opening-left':d.x+'px','--opening-top':d.y+'px'}))stage.style.setProperty(k,v);
  syncOpeningFrame();
}
// Let readers reveal the motion control without covering the artwork at rest.
const motion=document.getElementById('scene-motion');
let motionTimer;
function revealMotion(event){
 if(!motion||motion.hidden||(event&&event.target.closest('a,button,input,select,textarea,dialog,summary,[role="button"]')&&!event.target.closest('#scene-motion,#entrance-music,#world-sound')))return;
 clearTimeout(motionTimer);
 motion.setAttribute('data-revealed','');
 motionTimer=setTimeout(()=>motion.removeAttribute('data-revealed'),5000);
}
stage.addEventListener('pointerup',revealMotion,{passive:true});
// On narrow touch screens the door occupies the entire background.
if(matchMedia('(pointer:coarse)').matches)setTimeout(()=>{
 if(stage.dataset.phase==='intro'&&mobile.matches&&!document.hidden&&!document.querySelector('dialog[open]'))revealMotion();
},5500);
function labelMotion(){
 if(!motion)return;
 motion.hidden=reducedMotion.matches||!!navigator.connection?.saveData||
   !(stage.dataset.phase==='intro'||(activeGarden&&settled));
 if(motion.hidden)motion.removeAttribute('data-revealed');
 motion.textContent=stage.hasAttribute('data-background-paused')?'Play animation':'Pause animation';
}
motion?.addEventListener('click',()=>{
 stage.toggleAttribute('data-background-paused');
 labelMotion();syncAmbient();syncDesk();
 stage.dispatchEvent(new Event('bnd:motion'));
});
reducedMotion.addEventListener('change',labelMotion);
window.addEventListener('pageshow',e=>{if(e.persisted){syncAmbient();syncDesk()}});
function home(){
  // Match core's chapter dispatch even for stale links such as #garden.
  const phase=stage.dataset.phase;
  const active=phase==='world'&&stage.dataset.view==='scene'&&!document.getElementById(location.hash.slice(1))?.classList.contains('chapter');
  stage.toggleAttribute('data-garden-home',active);
  if(phase==='intro'&&(activeGarden||settled||flight)){
    showArrival();releaseFlight();if(frameRequest&&intro.cancelVideoFrameCallback)intro.cancelVideoFrameCallback(frameRequest);frameRequest=0;
  }
  if(phase==='intro'&&!reducedMotion.matches)preparePage();
  if(phase==='loading'||phase==='opening'){preparePage();preloadPosters();if(mode==='desktop'&&canAnimate())prepareAmbient();}
  if(active&&!activeGarden){
    activeGarden=true;
    if(settled||mode==='desktop')finishGarden();
    else if(matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData){
      finishGarden();
    }else{showArrival();armArrival();}
  }
  if(activeGarden&&!active&&phase==='world'&&(settled||stage.hasAttribute('data-arrival-frame')))finishGarden();
  activeGarden=active;
  if(!active)clearTimeout(arrivalWatch);syncAmbient();labelMotion();
  layout();syncDesk();
}
const opening=document.getElementById('opening-film');
opening.addEventListener('loadstart',preparePage);
for(const event of ['playing','pause','seeked','timeupdate','ended','loadeddata'])opening.addEventListener(event,syncOpeningFrame);
document.addEventListener('visibilitychange',syncOpeningFrame);
window.addEventListener('pagehide',stopOpeningFrame);
selectMedia();new MutationObserver(home).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view','data-garden-join']});
new ResizeObserver(layout).observe(stage);window.addEventListener('hashchange',home);
mobile.addEventListener('change',()=>{
  // Rotating the device never restarts the entrance: switch to the matching final artwork.
  if(activeGarden||settled){
    finishGarden();intro.pause();selectMedia();finishGarden();layout();
  }else{
    window.BNDSceneMedia?.reset();selectMedia();layout();syncDesk();
  }
});
home();
})();
