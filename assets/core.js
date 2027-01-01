/* Retriable, bounded JSON loading. No failed request is cached. */
window.BNDPreviewData={async json(url,valid=()=>true){let last;for(const ms of [5000,8000]){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);try{const response=await fetch(url,{signal:controller.signal,cache:"default"});if(!response.ok)throw Error("HTTP "+response.status);const data=await response.json();if(!valid(data))throw Error("Invalid preview response");return data}catch(error){last=error}finally{clearTimeout(timer)}}throw last}};
(()=>{"use strict";const stage=document.querySelector("#book");if(!stage)return;function hydrate(root){if(!root)return;const nodes=[root,...root.querySelectorAll("img[data-src],source[data-srcset],[data-poster]")];for(const node of nodes)node.matches("img[data-src]")&&(node.closest(".catalog-cover,.memory-photo")||(node.loading="eager"),node.dataset.coverSrcset&&(node.srcset=node.dataset.coverSrcset,delete node.dataset.coverSrcset),node.src=node.dataset.src,delete node.dataset.src),node.matches("source[data-srcset]")&&(node.srcset=node.dataset.srcset,delete node.dataset.srcset),node.hasAttribute("data-poster")&&(node.poster=node.dataset.poster,delete node.dataset.poster)}function warm(id){hydrate(document.getElementById(id))}function current(){const hash=location.hash.slice(1);hash&&"book"!==hash&&warm(hash);for(const section of document.querySelectorAll('.chapter[aria-hidden="false"]'))hydrate(section);["loading","opening","reveal","world"].includes(stage.dataset.phase)&&warm("world-scene")}function intent(event){const link=event.target.closest("a,button");if(!link)return;link.matches("#portal,#skip-intro")&&(warm("opening-film"),warm("world-scene"));const hash=link.getAttribute("href");hash?.startsWith("#")&&hash!=="#book"&&warm(hash.slice(1))}const overview=document.querySelectorAll(".site-overview img[data-src]");if("IntersectionObserver"in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries)entry.isIntersecting&&(hydrate(entry.target),observer.unobserve(entry.target))});overview.forEach(image=>observer.observe(image))}else overview.forEach(hydrate);window.BNDAssets={hydrate:hydrate,warm:warm,ready:async function(root,budget=1500){hydrate(root);
 // The studio and the two library plates can be downloaded but not yet
 // decoded. Prepare them only on entry, before changing the visible chapter.
 const image=root?.matches("img")?root:root?.querySelector("img[src]");
 const plates=root?.matches("#library,#coming-soon");
 if(!image||!image.decode||(!plates&&image.complete&&image.naturalWidth))return;
 const images=plates?[...root.querySelectorAll("img.workshop-photo[src],img.published-plate[src]")]:[image];
 let timer;
 try{
  await Promise.race([Promise.all(images.map(img=>img.decode().catch(()=>{}))),
   new Promise(resolve=>{timer=setTimeout(resolve,budget)})]);
 }finally{clearTimeout(timer)}
}},new MutationObserver(records=>{if(records.some(r=>r.target===stage||r.target.matches?.(".chapter")))current()}).observe(stage,{subtree:!0,attributes:!0,attributeFilter:["data-phase","aria-hidden"]}),window.addEventListener("hashchange",current);for(const event of["pointerdown","pointerover","focusin"])stage.addEventListener(event,intent,{capture:!0});current()})(),window.createGardenOnce=video=>{const events=new EventTarget;let completed=false,wanted=false,epoch=0;video.loop=false;const emit=type=>events.dispatchEvent(new Event(type));const pause=()=>{wanted=false;epoch++;video.pause()};const finish=()=>{completed=true;pause()};video.addEventListener("ended",()=>{finish();emit("pause")});for(const type of ["playing","pause","volumechange","error"])video.addEventListener(type,()=>emit(type));video.querySelector("source")?.addEventListener("error",()=>emit("error"));return {addEventListener:events.addEventListener.bind(events),get completed(){return completed},get paused(){return completed||!wanted||video.paused},get muted(){return video.muted},set muted(v){video.muted=!!v},get preload(){return video.preload},set preload(v){if(!completed)video.preload=v},load(){if(!completed)video.load()},async play(){if(completed||video.ended){completed=true;return}const ticket=++epoch;wanted=true;try{await video.play();if(ticket!==epoch||!wanted||completed)video.pause()}catch(e){if(ticket===epoch&&!completed){wanted=false;throw e}}},pause,finish,reset(){pause();completed=false;if(video.readyState)video.currentTime=0}}},window.createAmbientTail=(intro,tail)=>{const events=new EventTarget;let active=intro,muted=intro.muted,wanted=!1,visibleTail=!1,ticket=0,starting=!1,tailFailed=!1;const fire=type=>events.dispatchEvent(new Event(type));function showWhenReady(){const current=ticket,show=()=>{current===ticket&&active===tail&&wanted&&tail.readyState>=2&&!tail.paused&&(visibleTail=!0,tail.dataset.tailActive="",intro.paused||intro.pause())};"function"==typeof tail.requestVideoFrameCallback?tail.requestVideoFrameCallback(show):requestAnimationFrame(show),setTimeout(show,150)}const warm=()=>{attachVideo(tail,"auto");"auto"!==tail.preload&&(tail.preload="auto")};async function play(){wanted=!0;attachVideo(active,"auto");warm();const clip=active,current=++ticket;clip.muted=muted,starting=!0,clip===tail&&tail.readyState>=2&&(tail.dataset.tailActive="");try{try{await clip.play()}catch(error){if(clip!==tail||muted||"NotAllowedError"!==error.name||current!==ticket)throw error;muted=intro.muted=tail.muted=!0,fire("volumechange"),await clip.play()}}finally{current===ticket&&(starting=!1)}current===ticket?clip!==tail||visibleTail||showWhenReady():wanted&&clip===active||clip.pause()}function pause(){wanted=!1,starting=!1,++ticket,intro.pause(),tail.pause()}async function handoff(){if(active===intro&&!tailFailed&&(active=tail,wanted))try{await play()}catch(error){if(!wanted||"AbortError"===error.name)return;wanted=!1,fire("pause")}}if(tail.addEventListener("loadeddata",()=>{active===tail&&wanted&&starting&&(tail.dataset.tailActive="")}),intro.addEventListener("ended",handoff),"function"==typeof intro.requestVideoFrameCallback){const advance=(_now,meta)=>{active===intro&&!intro.paused&&wanted&&(Number.isFinite(intro.duration)&&meta.mediaTime>=intro.duration-1.15/24?handoff():intro.requestVideoFrameCallback(advance))};let frameId;intro.addEventListener("playing",()=>{void 0!==frameId&&intro.cancelVideoFrameCallback(frameId),frameId=intro.requestVideoFrameCallback(advance)})}for(const clip of[intro,tail])clip.addEventListener("playing",()=>{clip===active&&fire("playing")}),clip.addEventListener("pause",()=>{clip===active&&fire("pause")});const primaryError=()=>{if(active===intro&&intro.querySelector("source[src]"))fire("error")};intro.addEventListener("error",primaryError),intro.querySelector("source")?.addEventListener("error",primaryError);const onTailError=()=>{tailFailed=!0,active===tail&&(wanted=!1,fire("pause"))};return tail.addEventListener("error",onTailError),tail.querySelector("source")?.addEventListener("error",onTailError),{addEventListener:events.addEventListener.bind(events),get paused(){return!wanted||active.paused&&!starting},get muted(){return muted},set muted(value){muted=!!value,intro.muted=tail.muted=muted,fire("volumechange")},get preload(){return intro.preload},set preload(value){intro.preload=value,"auto"===value&&warm()},load:()=>intro.load(),play:play,pause:pause,reset:function(settled=false){pause(),tailFailed=false,active=settled?tail:intro,visibleTail=!1,delete tail.dataset.tailActive,intro.readyState&&(intro.currentTime=0),tail.readyState&&(tail.currentTime=0)}}},window.guardVideoSurface=(video,{pending:pending,ready:ready,active:active=()=>!0})=>{const canvas=document.createElement("canvas");canvas.width=canvas.height=12;const context=canvas.getContext("2d",{willReadFrequently:!0});let generation=0,callback=0,waiting=!0;function hold(){generation++,callback&&video.cancelVideoFrameCallback&&video.cancelVideoFrameCallback(callback),callback=0,waiting=!0,active()&&pending()}function check(){return!!(waiting&&active()&&function(){if(video.readyState<2||video.seeking||!video.videoWidth)return!1;if(!context)return!0;try{context.drawImage(video,0,0,12,12);const pixels=context.getImageData(0,0,12,12).data;let lit=0;for(let i=0;i<pixels.length;i+=4)pixels[i]+pixels[i+1]+pixels[i+2]>24&&lit++;return lit>12}catch{return!0}}())&&(waiting=!1,ready(),!0)}function watch(){if(!waiting||callback||video.paused||!active())return;if("function"!=typeof video.requestVideoFrameCallback)return void check();const token=generation;callback=video.requestVideoFrameCallback(()=>{token===generation&&(callback=0,check()||watch())})}const continuousLoop=()=>video.loop&&!waiting&&active();return video.addEventListener("playing",()=>{continuousLoop()||(hold(),watch())}),video.addEventListener("emptied",hold),video.addEventListener("seeking",()=>{continuousLoop()||hold()}),video.addEventListener("seeked",()=>{video.paused?check():watch()}),video.addEventListener("loadeddata",()=>{video.paused?check():watch()}),video.addEventListener("timeupdate",()=>{"function"!=typeof video.requestVideoFrameCallback?check():watch()}),video.addEventListener("error",hold),{hold:hold}};const film=document.querySelector("#film"),opening=document.querySelector("#opening-film"),world=createGardenOnce(document.querySelector("#world-film")),worldScene=document.querySelector("#world-scene"),worldControls=document.querySelector("#world-controls"),worldChoices=document.querySelector("#world-choices"),chapters=new Map([...document.querySelectorAll(".chapter")].map(section=>["#"+section.id,section])),worldMotion=document.querySelector("#world-motion"),worldSound=document.querySelector("#world-sound"),worldReturn=document.querySelector("#world-return"),stage=document.querySelector(".stage"),portal=document.querySelector("#portal"),portalError=document.querySelector("#portal-error"),status=document.querySelector("#portal-status"),skipIntro=document.querySelector("#skip-intro"),libraryChapter=document.querySelector("#library-world"),libraryVideo=document.querySelector("#library-film"),libraryFilm=createAmbientTail(libraryVideo,document.querySelector("#library-tail")),libraryMotion=document.querySelector("#library-motion"),librarySound=document.querySelector("#library-sound");let libraryUserPaused=!1;
// The two small Library films are part of an intentional visit, not speculative
// background downloads. A fluctuating 3G estimate must not silently skip them.
const canAnimateLibrary=()=>!reduced.matches&&!connection?.saveData&&!document.hidden&&!libraryUserPaused;
const libraryIsland=document.querySelector("#library-island"),libraryLight=document.querySelector("#library-light"),libraryStep=document.querySelector("#library-step");let libraryTransfer=null,libraryVisited=false;const reduced=window.matchMedia("(prefers-reduced-motion: reduce)"),connection=navigator.connection,limitedData=()=>!!connection?.saveData||/^(slow-)?[23]g$/.test(connection?.effectiveType||"")||(Number.isFinite(connection?.downlink)&&connection.downlink>0&&connection.downlink<1.25);let mediaActivated=!1;const ambientDataRestricted=()=>!!connection?.saveData||(matchMedia("(pointer:coarse)").matches&&limitedData());const allowAmbient=()=>mediaActivated&&!reduced.matches&&!ambientDataRestricted();let openingWarmTimer,openingWatchdog,phase="intro",lastIntroWasPlaying=allowAmbient(),hiddenPlayback=null,worldPrepared=!1,revealTicket=0,chapter=null,chapterOpener=null,resumeAfterChapter=!1,worldUserPaused=!1;const veil=document.querySelector("#scene-veil"),coverLayer=document.querySelector(".cover"),papyrus=document.querySelector(".papyrus-note"),parents=new Map([["library-world","book"],["library","library-world"],["library-index","library"],["coming-soon","library-world"],["literary-universe","library-world"],["latitude-91","latitude-atlas"],["latitude-atlas","literary-universe"],["moki-collection","literary-universe"],["about","book"],["contact","book"]]),returnTargets=new Map([["latitude-atlas",".literary-page--latitude"],["moki-collection",".literary-page--moki"],["latitude-91","#latitude-trailer-link"],["literary-universe",".book-choice--universe"],["library",".book-choice--published"],["library-index","#published-index"],["coming-soon",".book-choice--coming"],["library-world","#library-step"],["about",".step--about a"],["contact",".step--contact a"]]);let sceneTransfer=null;function cancelVeil(){const active=sceneTransfer;sceneTransfer=null,active?.animations.forEach(animation=>animation.cancel()),delete stage.dataset.sceneTransition}function attachVideo(video,mode="auto"){window.BNDAssets?.hydrate(video);const source=video.querySelector("source[data-src]");source&&(video.preload=mode,source.src=source.dataset.src,delete source.dataset.src,video.load())}const wideEntrance=matchMedia("(min-width:641px) and (min-aspect-ratio:4/5)"),studioOpening=window.BNDCinemaGeometry.studioMedia;
// The stage remains the sole owner of navigation. The old film can be skipped
// at any point. Only this landscape take has the ink / bird overlap.
const studyPath = '/entrance/awakening-studio-27.mp4';
const fromStudy = () => opening.currentSrc.endsWith(studyPath);
let studioFrame = 0, landingLimit = 0, studioGeometry;
const joining = () => stage.hasAttribute('data-garden-join');
const activeTake = () => stage.hasAttribute('data-studio-take');
const easePart = (x, a, b) => {
 const p = Math.max(0, Math.min(1, (x-a)/(b-a)));
 return p*p*(3-2*p);
};
function stopStudy() {
 if (!activeTake()) return;
 if (studioFrame) {
  if (opening.cancelVideoFrameCallback) opening.cancelVideoFrameCallback(studioFrame);
  else cancelAnimationFrame(studioFrame);
 }
 clearTimeout(landingLimit);
 studioFrame = 0;
 stage.removeAttribute('data-studio-take');
 stage.removeAttribute('data-garden-join');
 opening.pause();
 for (const key of ['x','y','w','h','opacity']) opening.style.removeProperty('--take-'+key);
}
function measureStudy() {
 const w=stage.clientWidth,h=stage.clientHeight;
 const {scale,y}=window.BNDCinemaGeometry.studio(w,h);
 studioGeometry={w,y,scale,final:window.BNDCinemaGeometry.garden(w,h)};
}
function alignStudy(t) {
 const {w,y,scale,final:g}=studioGeometry;
 const a=easePart(t,.1,4.8);
 const mix=(x,y)=>(x+(y-x)*a)+'px';
 // Match both existing camera planes. On a 16:9 screen the transform is constant.
 opening.style.setProperty('--take-w',mix(1280*scale,g.w));
 opening.style.setProperty('--take-h',mix(720*scale,g.h));
 opening.style.setProperty('--take-x',mix(w/2,g.x));
 opening.style.setProperty('--take-y',mix(y,g.y));
}
function updateStudy(t) {
 if(!activeTake())return;
 if(phase==='opening'&&t>=207/24&&!document.hidden) {
  stage.setAttribute('data-garden-join','');
  landingLimit=setTimeout(stopStudy,2600);
  finishPortal(false);
 }
 if(joining()){
  // Dissolve onto the original garden still. The bird enters on frame 2,
  // so keep the live film cued until this shot has completely cleared.
  opening.style.setProperty('--take-opacity',String(1-easePart(t,9.5,239/24)));
 }
}
function nextStudyFrame(_now,frame) {
 studioFrame=0;
 if(!activeTake()||opening.ended||opening.paused||document.hidden)return;
 // Use a single presentation clock. A separate timeupdate callback can
 // report a later time than the next video frame and reverse the dissolve.
 const t=frame?.mediaTime??opening.currentTime;
 if (t<=5) alignStudy(t);
 updateStudy(t);
 if(activeTake()) studioFrame=opening.requestVideoFrameCallback?
  opening.requestVideoFrameCallback(nextStudyFrame):requestAnimationFrame(nextStudyFrame);
}
function startStudy() {
 if(!fromStudy()||!studioOpening.matches)return;
 stage.setAttribute('data-studio-take','');
 measureStudy();alignStudy(opening.currentTime);
 nextStudyFrame();
}
new ResizeObserver(()=>{
 if(activeTake()&&studioOpening.matches){measureStudy();alignStudy(opening.currentTime)}
}).observe(stage);
function leaveStudy() {
 if(!activeTake())return;
 stopStudy();
 if(phase==='opening') finishPortal(false);
}
new MutationObserver(()=>{
 if(activeTake()&&(phase==='intro'||(phase==='world'&&
  (!joining()||stage.dataset.view!=='scene'||chapter||stage.hasAttribute('data-background-paused')))))stopStudy();
}).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view','data-background-paused']});
studioOpening.addEventListener('change',()=>{
 // Changing the film format during a transition must not restart the entry.
 if(phase==='opening'||phase==='loading'){
   cancelVeil();opening.pause();finishPortal(false);
 }else if(joining())stopStudy();
});
reduced.addEventListener('change',()=>{if(reduced.matches)leaveStudy()});
opening.addEventListener('error',leaveStudy);
opening.addEventListener('ended',stopStudy);
opening.addEventListener('playing',()=>{if(activeTake()&&!studioFrame)nextStudyFrame()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&joining())stopStudy();
});

function selectOpeningFilm(){
 const source=opening.querySelector("source");
 const url=studioOpening.matches?"."+studyPath:"./entrance/door-v6-lettered.mp4";
 const poster=studioOpening.matches?"./entrance/author-studio.webp?v=finish27e":"./entrance/door-desktop-v6.webp";
 if((source.getAttribute("src")||source.dataset.src)!==url){
  opening.pause();source.removeAttribute("src");source.dataset.src=url;
  opening.poster=poster;delete opening.dataset.poster;
 }
}
function warmOpening(){clearTimeout(openingWarmTimer);if(!document.hidden&&"intro"===phase&&!limitedData()){selectOpeningFilm();attachVideo(opening,"metadata")}}
wideEntrance.addEventListener("change",()=>{if(phase!=="intro")return;selectOpeningFilm();if(!reduced.matches&&!ambientDataRestricted()&&!document.hidden)playIntro()});studioOpening.addEventListener("change",()=>{if(phase==="intro")warmOpening()});const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));async function throughVeil(change,{duration:duration=230,reveal:reveal=350,tone:tone="warm",ready:ready,veilOpacity=1,readyBeforeChange=false}={}){if(reduced.matches||!veil?.animate)return change(),!0;if(sceneTransfer)return!1;const transfer={animations:[],changed:!1};sceneTransfer=transfer,stage.dataset.sceneTransition=tone;try{if(readyBeforeChange){await ready;if(sceneTransfer!==transfer)return!1}const fade=veil.animate([{opacity:0},{opacity:veilOpacity}],{duration:duration,easing:"cubic-bezier(.45,0,.24,1)",fill:"forwards"});if(transfer.animations.push(fade),await fade.finished,sceneTransfer!==transfer)return!1;if(change(),transfer.changed=!0,await ready,await nextPaint(),sceneTransfer!==transfer)return!1;const open=veil.animate([{opacity:veilOpacity},{opacity:0}],{duration:reveal,easing:"cubic-bezier(.18,.62,.27,1)",fill:"forwards"});return transfer.animations.push(open),fade.cancel(),await open.finished,!0}catch{return sceneTransfer===transfer&&!transfer.changed&&(change(),!0)}finally{transfer.animations.forEach(a=>a.cancel()),sceneTransfer===transfer&&(sceneTransfer=null,delete stage.dataset.sceneTransition)}}window.v6Navigate=function(route,afterChange){if("world"!==phase||libraryTransfer||stage.hasAttribute("data-literary-transition"))return Promise.resolve(!1);if(location.hash===route)return Promise.resolve(!1);if(sceneTransfer){if(route==="#book"&&["about","contact"].includes(chapter?.id))cancelVeil();else return Promise.resolve(!1)}const ready=window.BNDAssets?.ready(document.getElementById(route==="#book"?"world-scene":route.slice(1)));return throughVeil(()=>{location.hash=route,showChapter(),"function"==typeof afterChange&&afterChange()},"#library"===route?{duration:160,reveal:220,tone:"published",ready:ready,veilOpacity:.22,readyBeforeChange:!0}:{duration:150,reveal:240,tone:"#latitude-91"===route||"#latitude-atlas"===route?"cinema":"warm",ready:ready,veilOpacity:.22,readyBeforeChange:!0})};const introSurface=guardVideoSurface(film,{active:()=>"intro"===phase||"loading"===phase,pending:()=>stage.removeAttribute("data-entrance-frame"),ready:()=>stage.setAttribute("data-entrance-frame","")}),worldVideo=document.querySelector("#world-film"),worldTail=document.querySelector("#world-tail"),worldSurfaces=[worldVideo,worldTail].map(video=>guardVideoSurface(video,{active:()=>"world"===phase&&!chapter&&(video===worldTail?worldTail.hasAttribute("data-tail-active"):!worldTail.hasAttribute("data-tail-active")),pending:()=>worldScene.removeAttribute("data-frame-ready"),ready:()=>worldScene.setAttribute("data-frame-ready","")}));function setPhase(next){phase=next,stage.dataset.phase=next,portal.disabled="intro"!==next,skipIntro.hidden=!["intro","loading","opening"].includes(next),"intro"!==next&&clearTimeout(openingWarmTimer),"world"!==next&&(stage.dataset.view="entrance"),worldControls.hidden=worldChoices.hidden="world"!==next,coverLayer.inert="intro"!==next&&"loading"!==next,coverLayer.setAttribute("aria-hidden",String(coverLayer.inert)),papyrus.setAttribute("aria-hidden",String("reveal"===next||"world"===next)),"loading"===next?portal.setAttribute("aria-busy","true"):portal.removeAttribute("aria-busy")}function syncWorld(){worldMotion.hidden=true,worldMotion.disabled=true;const soundOn=window.BNDGardenAudio?window.BNDGardenAudio.enabled:!world.muted;worldSound.setAttribute("aria-pressed",String(soundOn)),worldSound.textContent=soundOn?"Sound off":"Sound on",worldChoices.toggleAttribute("data-static-motto",world.paused||reduced.matches||document.hidden)}async function playIntro(recover=!1){if(stage.hasAttribute("data-background-paused")||!matchMedia("(max-aspect-ratio:4/5)").matches||reduced.matches||ambientDataRestricted()||document.hidden){film.pause();return;}recover&&(introSurface.hold(),stage.removeAttribute("data-entrance-frame")),attachVideo(film),recover&&film.load();try{await film.play()}catch{}(document.hidden||"intro"!==phase&&"loading"!==phase)&&film.pause()}async function playWorld(){if(!matchMedia("(max-aspect-ratio:4/5)").matches||world.completed){syncWorld();return}worldSurfaces.forEach(surface=>surface.hold()),worldScene.removeAttribute("data-frame-ready"),"world"!==phase||chapter||worldScene.setAttribute("data-ready","");try{await world.play(),("world"!==phase||chapter)&&world.pause()}catch{"world"===phase&&(status.textContent="The world is shown as a still. Press Play video to try again.")}syncWorld()}function syncLibraryFilm(){libraryMotion.textContent=libraryFilm.paused?"Play":"Pause",libraryMotion.setAttribute("aria-label",libraryFilm.paused?"Play Library video":"Pause Library video");const soundOn=window.BNDGardenAudio?window.BNDGardenAudio.enabled:!libraryFilm.muted;librarySound.setAttribute("aria-pressed",String(soundOn)),librarySound.textContent=soundOn?"Sound off":"Sound on"}async function playLibraryFilm(){if(chapter===libraryChapter&&"world"===phase){try{await libraryFilm.play(),(chapter!==libraryChapter||"world"!==phase||libraryUserPaused)&&libraryFilm.pause()}catch(e){if(e.name!=="AbortError")settleBloom()}syncLibraryFilm()}}libraryChapter.addEventListener("bnd:library-format",()=>{
 const visible=chapter===libraryChapter&&phase==="world";
 libraryChapter.removeAttribute("data-bloom");
 libraryFilm.reset(visible);
 libraryVideo.removeAttribute("data-ready");
 libraryMotion.disabled=librarySound.disabled=false;
 if(visible&&canAnimateLibrary())playLibraryFilm();
});

// Animate only on arrival. Back, reader close, a resize and reduced motion
// should return to a usable bench, never replay a flower over a chosen book.
function arriveAtLibrary(previous){
 const direct=!libraryVisited&&!previous&&!new URLSearchParams(location.search).has("read");
 const animate=(!!libraryTransfer||direct)&&canAnimateLibrary();
 libraryFilm.reset(!animate);
 libraryVideo.removeAttribute("data-ready");
 libraryChapter.toggleAttribute("data-bloom",animate&&libraryChapter.hasAttribute("data-shelf"));
 libraryMotion.disabled=librarySound.disabled=false;
 if(libraryChapter.hasAttribute("data-bloom"))armBloomFallback();
}
let bloomTimer=0;
function armBloomFallback(){
 clearTimeout(bloomTimer);
 bloomTimer=setTimeout(()=>{
   if(libraryChapter.hasAttribute("data-bloom")&&!document.hidden)settleBloom();
 },3200);
}
function settleBloom(){
 if(!libraryChapter.hasAttribute("data-bloom"))return;
 clearTimeout(bloomTimer);
 libraryChapter.removeAttribute("data-bloom");
 libraryVideo.removeAttribute("data-ready");
 libraryFilm.reset(true);
 if(chapter===libraryChapter&&canAnimateLibrary())playLibraryFilm();
 else syncLibraryFilm();
}
libraryVideo.addEventListener("playing",()=>clearTimeout(bloomTimer));
libraryVideo.addEventListener("waiting",()=>{if(libraryChapter.hasAttribute("data-bloom"))armBloomFallback()});
libraryVideo.addEventListener("ended",()=>libraryChapter.removeAttribute("data-bloom"));
// Award finish: warm only the likely next Library entrance after the garden
// has settled. Use its actual responsive video source, never a hidden duplicate.
let libraryWarmTimer=0,libraryWarmSrc=null,libraryWarmFailed=false;
const inGardenForWarm=()=>phase==='world'&&!chapter&&!libraryTransfer&&stage.hasAttribute('data-garden-home')&&stage.hasAttribute('data-garden-finished')&&!libraryVisited;
const canWarmLibrary=()=>inGardenForWarm()&&!document.hidden&&!reduced.matches&&!limitedData()&&!stage.hasAttribute('data-background-paused')&&!libraryWarmFailed;
function dropLibraryWarm(){
 clearTimeout(libraryWarmTimer);libraryWarmTimer=0;
 const source=libraryVideo.querySelector('source');
 if(libraryWarmSrc&&source?.getAttribute('src')===libraryWarmSrc&&libraryVideo.paused&&!libraryVisited&&!libraryTransfer&&chapter!==libraryChapter){
  source.dataset.src=libraryWarmSrc;source.removeAttribute('src');libraryVideo.preload='none';libraryVideo.load();
 }
 libraryWarmSrc=null;
}
function warmLibraryIntent(strong=false){
 if(!canWarmLibrary())return;
 const source=libraryVideo.querySelector('source');if(!source)return;
 const mode=strong&&connection?.effectiveType==='4g'?'auto':'metadata';
 if(source.dataset.src){libraryWarmSrc=source.dataset.src;attachVideo(libraryVideo,mode);}
 else if(strong&&libraryWarmSrc===source.getAttribute('src')&&mode==='auto')libraryVideo.preload='auto';
}
function syncLibraryWarm(){
 if(libraryVisited||chapter===libraryChapter||libraryTransfer){clearTimeout(libraryWarmTimer);libraryWarmTimer=0;libraryWarmSrc=null;return;}
 if(!canWarmLibrary()){dropLibraryWarm();return;}
 if(!libraryWarmSrc&&!libraryWarmTimer)libraryWarmTimer=setTimeout(()=>{libraryWarmTimer=0;warmLibraryIntent();},900);
}
libraryStep?.addEventListener('pointerenter',()=>warmLibraryIntent(true),{passive:true});
libraryStep?.addEventListener('focusin',()=>warmLibraryIntent(true));
libraryStep?.addEventListener('pointerdown',()=>warmLibraryIntent(true),{passive:true});
libraryVideo.addEventListener('error',()=>{if(libraryWarmSrc&&!libraryVisited&&!libraryTransfer&&chapter!==libraryChapter){libraryWarmFailed=true;dropLibraryWarm();}});
libraryChapter.addEventListener('bnd:library-format',()=>{libraryWarmSrc=null;libraryWarmFailed=false;syncLibraryWarm();});
new MutationObserver(syncLibraryWarm).observe(stage,{attributes:true,attributeFilter:['data-view','data-phase','data-garden-home','data-garden-finished','data-background-paused']});
document.addEventListener('visibilitychange',syncLibraryWarm);
connection?.addEventListener?.('change',syncLibraryWarm);
reduced.addEventListener('change',syncLibraryWarm);
window.addEventListener('pagehide',dropLibraryWarm);

function showChapter(){if("world"!==phase)return;const next=chapters.get(location.hash)||null;if(stage.scrollTop=stage.scrollLeft=0,next===chapter)return;const previous=chapter,wasOpen=!!chapter;
 if(next===libraryChapter)arriveAtLibrary(previous);
 else if(previous===libraryChapter){clearTimeout(bloomTimer);libraryChapter.removeAttribute("data-bloom")}
 next&&!wasOpen&&(resumeAfterChapter=!worldUserPaused&&(!world.paused||allowAmbient()),world.pause()),next!==libraryChapter&&libraryFilm.pause(),"latitude-91"===chapter?.id&&"latitude-91"!==next?.id&&document.querySelector("#latitude-trailer")?.pause(),chapter=next,next===libraryChapter&&(libraryVisited=true),next&&(next.scrollTop=0,next.scrollLeft=0,next.querySelectorAll(".sheet__scroll,.author-story,.aac-contact").forEach(el=>{el.scrollTop=0,el.scrollLeft=0})),stage.dataset.view="coming-soon"===next?.id?"workshop":"about"===next?.id?"author":"contact"===next?.id?"contact":"latitude-atlas"===next?.id?"atlas":"latitude-91"===next?.id?"cinema":"library"===next?.id?"published":next&&next!==libraryChapter&&"literary-universe"!==next.id?"reading":"scene";for(const section of chapters.values())section.inert=section!==next,section.setAttribute("aria-hidden",String(section!==next));if("latitude-atlas"!==next?.id&&"latitude-atlas"!==previous?.id||window.dispatchEvent(new CustomEvent("v6:latitude:chapter",{detail:{active:"latitude-atlas"===next?.id}})),next===libraryChapter&&canAnimateLibrary()&&playLibraryFilm(),worldChoices.inert=worldControls.inert=!!next,next){
 // Contact has no back link. Focus the labelled chapter without scrolling
 // the desk image away or opening the keyboard on a form field.
 if(next.id==="contact")next.tabIndex=-1;
 const shelf=next===libraryChapter&&next.querySelector('.bench:not([hidden])');
 const target=shelf||(next.id==="contact"||next.id==="about"?next:previous&&parents.get(previous.id)===next.id?next.querySelector(returnTargets.get(previous.id)||".sheet__back"):next.querySelector(next===libraryChapter?".book-choice--universe":".sheet__back"));target?.focus({preventScroll:!0})}else if(wasOpen){
 // The garden observer first makes the petal anchors visible again on portrait screens.
 queueMicrotask(()=>{
   if(!chapter&&phase==="world"&&!document.querySelector("dialog[open]"))
     (chapterOpener||worldChoices).focus({preventScroll:true});
 });
 stage.scrollTop=stage.scrollLeft=0;
 if(resumeAfterChapter&&!reduced.matches&&!document.hidden)playWorld();
}}window.BNDSceneMedia={reset:()=>{world.reset();worldPrepared=false;},finish:()=>{world.finish();},play:()=>{if(world.completed)return;prepareWorld();return playWorld();}};function prepareWorld(){if(!matchMedia("(max-aspect-ratio:4/5)").matches)return;worldPrepared||(worldPrepared=!0,world.preload="auto",world.load())}function finishPortal(animate=!reduced.matches){if(activeTake()&&!joining())stopStudy();clearTimeout(openingWatchdog);film.pause();const ticket=++revealTicket,showWorld=()=>{ticket===revealTicket&&(setPhase("world"),stage.dataset.view="scene",limitedData()||(libraryIsland.loading="eager"),status.textContent="Four magnolia petals on stone steps beside a waterfall.",worldChoices.focus({preventScroll:!0}),showChapter(),animate&&allowAmbient()&&!chapter&&!document.hidden?playWorld():syncWorld())};animate&&!studioOpening.matches?(setPhase("reveal"),requestAnimationFrame(()=>requestAnimationFrame(showWorld))):showWorld()}function armOpeningWatchdog(){clearTimeout(openingWatchdog);if(document.hidden)return;openingWatchdog=setTimeout(()=>{if(!document.hidden&&["loading","opening"].includes(phase)&&opening.readyState<3)playbackFailed()},5000)}function playbackFailed(){if(!["loading","opening"].includes(phase))return;clearTimeout(openingWatchdog);cancelVeil();opening.pause();portalError.hidden=true;finishPortal(false);status.textContent="The opening animation could not play. The garden and library are still available.";if(allowAmbient()&&!chapter){prepareWorld();playWorld()}}function openPortal(){"intro"===phase&&(mediaActivated=!0,lastIntroWasPlaying=!film.paused,portalError.hidden=!0,reduced.matches?finishPortal(!1):(status.textContent="Opening the book door.",selectOpeningFilm(),setPhase("loading"),attachVideo(opening),opening.preload="auto",opening.readyState&&(opening.currentTime=0),armOpeningWatchdog(),opening.play().catch(playbackFailed),limitedData()||connection?.effectiveType==="3g"||prepareWorld()))}
// Home always returns to the studio. #book and Garden remain separate destinations.
function goHome(event){
 if(phase!=="world"||event.defaultPrevented)return;
 if(event.currentTarget.matches("a")&&(event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey))return;
 event.preventDefault();
 if(libraryTransfer){
   libraryTransfer.animations.forEach(animation=>animation.cancel());
   libraryTransfer=null;
   stage.removeAttribute("data-library-transition");
 }
 cancelVeil();
 throughVeil(()=>{
   const leavingAtlas=chapter?.id==="latitude-atlas";
   resetPortal();
   if(leavingAtlas)window.dispatchEvent(new CustomEvent("v6:latitude:chapter",{detail:{active:false}}));
   window.scrollTo({top:0,left:0,behavior:"instant"});
   // The studio observer unmasks its controls after the phase changes.
   queueMicrotask(()=>{
     if(phase==="intro"&&studioOpening.matches)stage.querySelector("#bnd-studio-nav [data-door]")?.focus({preventScroll:true});
   });
 },{duration:230,reveal:440});
}
function resetPortal(){stopStudy();if("intro"!==phase){++revealTicket,opening.pause(),opening.readyState&&(opening.currentTime=0),world.reset(),worldSurfaces.forEach(surface=>surface.hold()),worldScene.removeAttribute("data-frame-ready"),worldPrepared=!1,world.muted=!0,clearTimeout(bloomTimer),libraryChapter.removeAttribute("data-bloom"),libraryFilm.reset(),document.querySelector("#latitude-trailer")?.pause(),libraryFilm.muted=!0,libraryVideo.removeAttribute("data-ready"),libraryUserPaused=!1,chapter=chapterOpener=null;for(const section of chapters.values())section.inert=!0,section.setAttribute("aria-hidden","true");if(resumeAfterChapter=!1,worldUserPaused=!1,worldChoices.inert=worldControls.inert=!1,chapters.has(location.hash)||"#book"===location.hash)try{const home=new URL(location.href);home.hash="",home.searchParams.delete("scena"),home.searchParams.delete("deschide"),history.replaceState(null,"",home.pathname+home.search)}catch{location.hash=""}worldScene.removeAttribute("data-ready"),status.textContent="",portalError.hidden=!0,introSurface.hold(),stage.removeAttribute("data-entrance-frame"),setPhase("intro"),portal.focus({preventScroll:!0}),stage.scrollTop=stage.scrollLeft=0,allowAmbient()&&!document.hidden&&playIntro(!0)}}stage.addEventListener("bnd:studio-route",event=>{const route=event.detail;if(phase!=="intro"||!chapters.has(route))return;mediaActivated=true;location.hash=route;
 // Mark just this existing entry. Forward must reopen the selected chapter
 // without adding a second history entry or treating direct URLs as shortcuts.
 try{history.replaceState({...history.state,bndStudioRoute:route},"")}catch{}
 finishPortal(false);
});window.addEventListener("popstate",({state})=>{
 // The studio shortcut shares the chapter router. Never synthesize a studio
 // entry for a deep link, the illustrated book or a reader history change.
 if(phase==="intro"&&location.hash==="#library-index"&&state?.bndStudioCatalog){
   finishPortal(false);
 }else if(phase==="intro"&&state?.bndStudioRoute===location.hash&&chapters.has(location.hash)&&!state.bndReader){
   // Let the browser finish restoring focus for this history entry first.
   requestAnimationFrame(()=>{
     if(phase==="intro"&&location.hash===state.bndStudioRoute)finishPortal(false);
   });
 }else if(!location.hash&&phase==="world"){
   if(state?.bndStudioOrigin&&chapter?.id==="library-index"){
     resetPortal();
     document.getElementById("return-library")?.focus({preventScroll:true});
   }else if(!chapterOpener&&window.BNDCinemaGeometry.studioMedia.matches)resetPortal();
 }
});portal.hidden=!1,setPhase("intro"),portal.addEventListener("click",openPortal),portal.addEventListener("pointerenter",event=>{if(event.pointerType==="mouse"&&matchMedia("(hover:hover) and (pointer:fine)").matches)warmOpening()},{passive:!0}),portal.addEventListener("focus",warmOpening),skipIntro.addEventListener("click",()=>{["intro","loading","opening"].includes(phase)&&(mediaActivated=!0,cancelVeil(),opening.pause(),portalError.hidden=!0,finishPortal(!1),allowAmbient()&&!chapter&&(prepareWorld(),playWorld()))});const invitation=document.querySelector(".invitation");function worldFailed(){
 // Rotation deliberately releases the portrait video. Its audio is independent.
 if(!worldVideo.getAttribute("src")&&!worldVideo.querySelector("source[src]"))return;
 worldScene.removeAttribute("data-ready");worldMotion.disabled=true;
 if("world"===phase&&!stage.hasAttribute("data-garden-finished"))status.textContent="The world is shown as a still. The video is unavailable.";
}function libraryFilmFailed(){if(libraryChapter.hasAttribute("data-bloom"))return settleBloom();libraryVideo.removeAttribute("data-ready"),libraryMotion.disabled=!0,librarySound.disabled=!window.BNDGardenAudio}async function enterLibraryThroughLight(){const route="#library-world",transfer={animations:[]};libraryTransfer=transfer,chapterOpener=libraryStep;try{if(libraryIsland.loading="eager",!canAnimateLibrary()||"auto"===libraryFilm.preload||(libraryFilm.preload="auto"),libraryIsland.complete||"function"!=typeof libraryIsland.decode||await Promise.race([libraryIsland.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,750))]),"world"!==phase||chapter||libraryTransfer!==transfer)return;if(reduced.matches)return void(location.hash=route);const stageBox=stage.getBoundingClientRect(),stepBox=libraryStep.getBoundingClientRect(),clamp=value=>Math.max(0,Math.min(100,value)),x=clamp(100*(stepBox.left+.5*stepBox.width-stageBox.left)/stageBox.width),y=clamp(100*(stepBox.top+.5*stepBox.height-stageBox.top)/stageBox.height);libraryLight.style.setProperty("--light-x",x+"%"),libraryLight.style.setProperty("--light-y",y+"%"),stage.setAttribute("data-library-transition","");const brighten=libraryLight.animate([{opacity:0},{opacity:.52,offset:.7},{opacity:1}],{duration:360,easing:"cubic-bezier(.40,0,.28,1)",fill:"both"});if(transfer.animations.push(brighten),await brighten.finished,"world"!==phase||chapter||libraryTransfer!==transfer)return;location.hash=route,showChapter(),await nextPaint();const reveal=libraryLight.animate([{opacity:1},{opacity:0}],{duration:540,easing:"cubic-bezier(.18,.62,.27,1)",fill:"both"});transfer.animations.push(reveal),brighten.cancel(),await reveal.finished}catch{"world"!==phase||chapter||libraryTransfer!==transfer||(location.hash=route)}finally{transfer.animations.forEach(animation=>animation.cancel()),libraryTransfer===transfer&&(libraryTransfer=null,stage.removeAttribute("data-library-transition"))}}if(invitation.addEventListener("click",()=>{const selection=window.getSelection();selection&&!selection.isCollapsed&&selection.containsNode(invitation,!0)||openPortal()}),opening.addEventListener("playing",()=>{clearTimeout(openingWatchdog);if("loading"!==phase)return;let committed=false;const present=()=>{if(committed||"loading"!==phase||opening.paused||opening.readyState<2)return;committed=true;cancelVeil();film.pause();setPhase("opening");startStudy()};if(opening.requestVideoFrameCallback)opening.requestVideoFrameCallback(present);else requestAnimationFrame(present);setTimeout(present,150)}),opening.addEventListener("ended",()=>{"opening"!==phase&&"loading"!==phase||(cancelVeil(),finishPortal())}),opening.addEventListener("timeupdate",()=>{if(activeTake())return;if("opening"===phase&&!fromStudy()&&opening.currentTime>=8.4&&opening.duration>8.8){opening.pause(),cancelVeil(),finishPortal()}}),opening.addEventListener("waiting",()=>{["loading","opening"].includes(phase)&&armOpeningWatchdog()}),opening.addEventListener("stalled",()=>{["loading","opening"].includes(phase)&&armOpeningWatchdog()}),document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTimeout(openingWatchdog);else if(["loading","opening"].includes(phase))armOpeningWatchdog()}),opening.addEventListener("error",playbackFailed),opening.querySelector("source").addEventListener("error",playbackFailed),world.addEventListener("playing",()=>{"world"!==phase||chapter||document.hidden?world.pause():(worldScene.setAttribute("data-ready",""),syncWorld())}),world.addEventListener("error",worldFailed),world.addEventListener("pause",syncWorld),world.addEventListener("volumechange",syncWorld),worldMotion.addEventListener("click",()=>{"world"===phase&&(worldUserPaused=!world.paused,world.paused?(prepareWorld(),playWorld()):world.pause())}),worldSound.addEventListener("click",()=>{"world"===phase&&(window.BNDGardenAudio?window.BNDGardenAudio.toggle():(world.muted=!world.muted,syncWorld()))}),libraryFilm.addEventListener("playing",()=>{chapter!==libraryChapter||"world"!==phase||libraryUserPaused||document.hidden?libraryFilm.pause():(libraryVideo.setAttribute("data-ready",""),syncLibraryFilm())}),libraryFilm.addEventListener("pause",syncLibraryFilm),libraryFilm.addEventListener("volumechange",syncLibraryFilm),libraryFilm.addEventListener("error",libraryFilmFailed),libraryMotion.addEventListener("click",()=>{chapter===libraryChapter&&(libraryUserPaused=!libraryFilm.paused,libraryUserPaused?(libraryFilm.pause(),settleBloom()):playLibraryFilm())}),librarySound.addEventListener("click",()=>{window.BNDGardenAudio?window.BNDGardenAudio.toggle():chapter===libraryChapter&&(libraryFilm.muted=!libraryFilm.muted)}),worldReturn.addEventListener("click",goHome),
document.querySelectorAll("#library-home, .bnd-quiet-home, .bnd-wordmark").forEach(control=>control.addEventListener("click",goHome)),
worldChoices.addEventListener("click",event=>{const link=event.target.closest("a");if(!link)return;const selection=window.getSelection();selection&&!selection.isCollapsed&&selection.containsNode(link,!0)?event.preventDefault():link!==libraryStep||reduced.matches||"function"!=typeof libraryLight.animate||event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||0!==event.button?chapterOpener=link:(event.preventDefault(),libraryTransfer||(enterLibraryThroughLight()))}),document.addEventListener("click",event=>{const link=event.target.closest('a[href^="#"]');if(!link||"world"!==phase||event.defaultPrevented||0!==event.button||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;const route=link.getAttribute("href");("#book"===route||chapters.has(route))&&(event.preventDefault(),window.v6Navigate(route))}),window.addEventListener("hashchange",showChapter),document.addEventListener("keydown",event=>{if(event.defaultPrevented||document.querySelector("dialog[open]"))return;"Escape"===event.key&&("latitude-atlas"===chapter?.id&&document.querySelector("#individual-reader[open]")||libraryTransfer&&(libraryTransfer.animations.forEach(animation=>animation.cancel()),libraryTransfer=null,stage.removeAttribute("data-library-transition"),!chapter)||sceneTransfer||stage.hasAttribute("data-literary-transition")||(chapter?window.v6Navigate("#"+(parents.get(chapter.id)||"book")):"world"===phase?throughVeil(resetPortal):"intro"!==phase&&resetPortal()))}),reduced.addEventListener("change",event=>{event.matches?(film.pause(),world.pause(),libraryFilm.pause(),settleBloom(),"opening"!==phase&&"loading"!==phase&&"reveal"!==phase||(opening.pause(),finishPortal(!1))):"intro"===phase&&allowAmbient()&&playIntro(),syncWorld()}),!location.hash&&new URLSearchParams(location.search).has("read")&&history.replaceState(null,"",location.pathname+location.search+"#library-world"),!location.hash){const entry=new URLSearchParams(location.search).get("scena"),directEntries=new Map([["gradina","#book"],["catalog","#library"],["biblioteca","#library-world"],["lumi","#literary-universe"],["latitude","#latitude-atlas"],["atlas","#latitude-atlas"],["trailer","#latitude-91"],["viitoare","#coming-soon"],["autor","#about"],["contact","#contact"]]);if(directEntries.has(entry)){const target=directEntries.get(entry);history.replaceState(null,"",location.pathname+location.search+target)}}("#book"===location.hash||chapters.has(location.hash))&&(mediaActivated=!0,finishPortal(!1),allowAmbient()&&!chapter&&(prepareWorld(),playWorld()));const entrancePoster=document.querySelector("#entrance-fallback");
stage.addEventListener("bnd:motion",()=>{
 if(phase==="intro")playIntro();
});
function activateMedia(event){event.isTrusted&&!mediaActivated&&(mediaActivated=!0,"intro"!==phase||event.target.closest("#portal,#skip-intro,.invitation")?"world"===phase&&allowAmbient()&&(chapter?chapter!==libraryChapter||libraryUserPaused||playLibraryFilm():(prepareWorld(),playWorld())):allowAmbient()&&playIntro())}Promise.resolve(entrancePoster?.decode?.()).catch(()=>{}).then(nextPaint).then(()=>{"intro"!==phase||reduced.matches||ambientDataRestricted()||document.hidden||playIntro()}),document.addEventListener("pointerdown",activateMedia,{capture:!0}),document.addEventListener("keydown",event=>{"Enter"!==event.key&&" "!==event.key||activateMedia(event)},{capture:!0}),document.addEventListener("visibilitychange",()=>{if(document.hidden)hiddenPlayback={phase:phase,chapter:chapter,intro:!film.paused,opening:!opening.paused,world:!world.paused,library:!libraryFilm.paused},film.pause(),opening.pause(),world.pause(),libraryFilm.pause();else{const old=hiddenPlayback;if(hiddenPlayback=null,!old||reduced.matches)return;"intro"===phase&&old.intro?playIntro(!0):["loading","opening"].includes(phase)&&old.opening?opening.play().catch(playbackFailed):"world"===phase&&chapter===old.chapter&&(chapter||!old.world||worldUserPaused||playWorld(),chapter===libraryChapter&&(old.library||libraryChapter.hasAttribute("data-bloom"))&&!libraryUserPaused&&playLibraryFilm())}}),window.addEventListener("pagehide",()=>{film.pause(),opening.pause(),world.pause(),libraryFilm.pause()}),(()=>{const stage=document.querySelector(".stage"),film=document.querySelector("#world-film");if(!stage||!film)return;const quads=Object.fromEntries(Object.entries({library:[[140,978],[479,1004],[432,1140],[54,1110]],about:[[230,830],[504,845],[462,931],[165,914]],contact:[[332,711],[548,728],[510,785],[269,766]],"quote-left":[[388,501],[506,495],[452,612],[324,617]],"quote-right":[[541,515],[655,519],[616,616],[500,610]]}).map(([name,corners])=>[name,corners.map(([x,y])=>[x/720,y/1280])]));function projectPlane(plane,points,surface){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=points,W=surface?.[0]??(Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x3,y2-y3))/2,H=surface?.[1]??(Math.hypot(x3-x0,y3-y0)+Math.hypot(x2-x1,y2-y1))/2,xA=x1-x2,xB=x3-x2,xC=x0-x1+x2-x3,yA=y1-y2,yB=y3-y2,yC=y0-y1+y2-y3,det=xA*yB-xB*yA;if(Math.abs(det)<.01||W<1||H<1)return;const g=(xC*yB-xB*yC)/det,k=(xA*yC-xC*yA)/det,matrix=[(x1-x0+g*x1)/W,(y1-y0+g*y1)/W,0,g/W,(x3-x0+k*x3)/H,(y3-y0+k*y3)/H,0,k/H,0,0,1,0,x0,y0,0,1];surface||(plane.style.width=W+"px",plane.style.height=H+"px"),plane.style.transform="matrix3d("+matrix.map(n=>n.toFixed(surface?12:7)).join(",")+")",plane.classList.contains("is-projected")||plane.classList.add("is-projected")}/* Stage 5: keep only the position, not the perspective distortion, of the original paper quads. */
function projectStepLabel(plane,points,scale,stageWidth){
 const cx=points.reduce((sum,p)=>sum+p[0],0)/4,cy=points.reduce((sum,p)=>sum+p[1],0)/4;
 const W=Math.min(stageWidth-12,Math.max(44,.9*(Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1])+Math.hypot(points[2][0]-points[3][0],points[2][1]-points[3][1]))/2));
 const H=Math.max(44,.88*(Math.abs(points[3][1]-points[0][1])+Math.abs(points[2][1]-points[1][1]))/2);
 const size=plane.classList.contains("step--library")?46:plane.classList.contains("step--about")?32:30;
 plane.style.left=Math.max(W/2+6,Math.min(stageWidth-W/2-6,cx))+"px";
 plane.style.top=cy+"px";plane.style.width=W+"px";plane.style.height=H+"px";
 plane.style.transform="translate(-50%,-50%)";plane.style.setProperty("--paper-label-font",size*scale+"px");
 plane.classList.add("is-projected","is-flat-label");
}
const wideGardenQuads={
 library:[[677,782],[978,799],[937,907],[609,876]],
 about:[[743,667],[967,681],[929,739],[686,725]],
 contact:[[820,572],[1040,585],[1006,626],[780,612]],
 "quote-left":[[873,401],[970,400],[931,493],[830,496]],
 "quote-right":[[1001,411],[1099,415],[1074,509],[957,496]]
};
const staticPlanes=[],magic=document.querySelector(".motto-magic"),paper=document.querySelector(".papyrus-note"),introQuad=[397,287,1003,191,1432,510,770,667],paperSurface=[313.2,264.6];let paperW=0,paperH=0;function project(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const cover=Math.max(w/720,h/1280),dx=(w-720*cover)/2,dy=(h-1280*cover)/2;
 const wide=getComputedStyle(stage).getPropertyValue("--bnd-wide-garden").trim()==="1";
 const panScale=Math.max(w/1672,h/941),panX=(w-1672*panScale)/2,panY=h-941*panScale;
 const waterScale=.735*panScale,waterX=panX+576*panScale,waterY=panY+24*panScale;
 if(wide){
  stage.style.setProperty("--bnd-water-x",waterX+"px");stage.style.setProperty("--bnd-water-y",waterY+"px");
  stage.style.setProperty("--bnd-water-w",720*waterScale+"px");stage.style.setProperty("--bnd-water-h",1280*waterScale+"px");
  stage.style.setProperty("--bnd-wide-quote-left",15.6*panScale+"px");stage.style.setProperty("--bnd-wide-quote-right",18*panScale+"px");
 }
 magic&&(magic.style.left=(wide?waterX:dx)+"px",magic.style.top=(wide?waterY:dy)+"px",magic.style.width=720*(wide?waterScale:cover)+"px",magic.style.height=1280*(wide?waterScale:cover)+"px");
 for(const[plane,corners,key]of staticPlanes)if(plane){
  const points=wide?wideGardenQuads[key].map(([x,y])=>[panX+x*panScale,panY+y*panScale]):corners.map(([x,y])=>[dx+720*x*cover,dy+1280*y*cover]);
  if(plane.classList.contains("step")){
   projectStepLabel(plane,points,wide?panScale:cover,w);
   if(wide&&key==="about")plane.style.setProperty("--paper-label-font",25*panScale+"px");
  }else projectPlane(plane,points)
 }paper&&([paperW,paperH]=paperSurface,paper.style.width=paperW+"px",paper.style.height=paperH+"px",paper.style.setProperty("--papyrus-size",.145*paperW+"px"),function(){if(!paperW||!paperH)return;const sx=stage.clientWidth/2160,sy=stage.clientHeight/3840,points=Array.from({length:4},(_,i)=>[introQuad[2*i]*sx,(introQuad[2*i+1]+2608)*sy]);projectPlane(paper,points,[paperW,paperH])}())}project(),new ResizeObserver(project).observe(stage);const search=document.querySelector("#book-search"),genre=document.querySelector("#book-genre"),lang=document.querySelector("#book-lang"),count=document.querySelector("#book-result"),items=[...document.querySelectorAll("#books-results li")],clean=s=>s.normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[’‘ʼ]/g,"'").toLowerCase().trim();if(search&&genre&&lang&&count){const filter=()=>{const q=clean(search.value);let visible=0;for(const row of items){const shown=(!q||clean([row.querySelector(".catalog-title")?.textContent,row.querySelector(".catalog-info small")?.textContent,row.dataset.genre,row.dataset.lang].filter(Boolean).join(" ")).includes(q))&&(!genre.value||row.dataset.genre.split("|").includes(genre.value))&&(!lang.value||row.dataset.lang===lang.value)&&(!document.querySelector("#bnd-only-saved")?.checked||row.dataset.saved==="true");row.hidden=!shown,shown&&visible++}count.textContent=0===visible?(document.querySelector("#bnd-only-saved")?.checked?(window.BNDRefinement?.t("No saved books yet")||"No saved books yet"):"No titles match your filters."):visible+" "+(1===visible?"title":"titles")};search.addEventListener("input",filter),genre.addEventListener("change",filter),lang.addEventListener("change",filter),filter()}const form=document.querySelector("#contact-draft"),state=document.querySelector("#draft-status"),makeDraft=()=>{const fields=new FormData(form);return"To: Alin Alex Călugăru\nSubject: "+fields.get("topic")+"\nReply email: "+fields.get("email")+"\n\n"+fields.get("message").trim()+"\n\n"+fields.get("name").trim()+"\n"};form&&state&&(form.addEventListener("submit",async e=>{if(e.preventDefault(),form.reportValidity())try{await navigator.clipboard.writeText(makeDraft()),state.textContent="Draft copied. No message was sent."}catch{state.textContent="Copy is unavailable here. Choose Download draft instead."}}),document.querySelector("#draft-download").addEventListener("click",()=>{if(!form.reportValidity())return;const u=URL.createObjectURL(new Blob([makeDraft()],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=u,a.download="message-for-alin-alex-calugaru.txt",document.body.append(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(u),1500),state.textContent="Draft downloaded. No message was sent."}))})();

