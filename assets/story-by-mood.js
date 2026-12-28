(()=>{
'use strict';
const trigger=document.getElementById('bnd-mood-inscription'),dialog=document.getElementById('bnd-mood-dialog');
if(!trigger||!dialog)return;
const chooser=dialog.querySelector('.bnd-mood-chooser'),experience=dialog.querySelector('.bnd-mood-experience'),choices=[...dialog.querySelectorAll('.bnd-mood-choice')],art=dialog.querySelector('.bnd-mood-scene-art'),feeling=document.getElementById('bnd-mood-feeling'),description=document.getElementById('bnd-mood-description'),shelf=dialog.querySelector('.bnd-mood-shelf'),results=document.getElementById('bnd-mood-results'),status=document.getElementById('bnd-mood-status'),title=document.getElementById('bnd-mood-title');
const moods={
 calm:{label:'Calm',description:'Let the world slow down for a little while.',art:'/assets/mood/calm-waterfall-v5-poster.webp',picks:['the-spark-code','return-to-the-first-age','le-code-de-letincelle','the-last-step-the-first-trace']},
 mystery:{label:'Mystery',description:'Follow the clues. Question what you think you know.',art:'/assets/mood/mystery-v2-clean-poster.webp',picks:['veritasis','the-13th-10-03','zidarun-duat','the-death-filter','void-warrant','atlas','latitude-91-inside-or-outside','the-universe-that-died-twice']},
 adventure:{label:'Adventure',description:'Beyond the last map, a new world awaits.',art:'/assets/mood/adventure-ruins-v2-poster.webp',picks:['latitude-91-inside-or-outside','nodia','vareth','eradyn','zirat','kryvan','thareon','herythan','karveth','atherion','elyndar','lyranth','oryndal','debris-horizon','void-warrant','the-universe-that-died-twice','atlas','zidarun-duat','fuck-earth','my-genius-partner-is-terror','overpark','utcn']},
 romance:{label:'Romance',description:'Somewhere between two hearts, a story begins.',art:'/assets/mood/romance-bench-v1-poster.webp',picks:['the-spark-code','h2l1-happiness-formula','le-code-de-letincelle','my-angel-my-problem','christmas-uninvited','how-to-break-up-in-public','engaged-by-typo']},
 laughter:{label:'Laughter',description:'Take life a little less seriously for a few pages.',art:'/assets/mood/laughter-robot-v1-poster.webp',picks:['pact-with-ailo','pact-with-ailo-2','love-sir','fuck-earth','my-genius-partner-is-terror','my-angel-my-problem','christmas-uninvited','how-to-break-up-in-public','engaged-by-typo']},
 children:{label:'For children',description:'Curious hearts, little adventures and stories to share.',art:'/assets/mood/children-fireflies-v1-poster.webp',picks:['moki-pip-the-carrot-map','moki-pip-the-sneezing-wood','moki-pip-the-last-christmas-light','moki-and-the-flower-on-the-hill','mufilo']}
};
let catalog=[["the-spark-code","The Spark Code","English · Romance, speculative fiction"],["h2l1-happiness-formula","H2L1 — Happiness Formula","English · Romance"],["fuck-earth","Fuck… Earth!","English · Speculative fiction"],["my-genius-partner-is-terror","My Genius Partner Is Terror","English · Speculative fiction"],["veritasis","Veritasis","English · Mystery, speculative fiction"],["pact-with-ailo","Pact with AILO","English · Speculative fiction"],["zidarun-duat","Zidarun Duat","English · Mystery, speculative fiction"],["the-last-step-the-first-trace","The Last Step. The First Trace.","English · Reflection"],["overpark","Overpark","English · Technology"],["utcn","UTCN","English · Technology"],["le-code-de-letincelle","Le Code de l’Étincelle","Français · Romance, speculative fiction"],["moki-and-the-flower-on-the-hill","Moki and the Flower on the Hill","English · Children’s books"],["the-13th-10-03","The 13th 10.03","English · Mystery, speculative fiction"],["return-to-the-first-age","Return to the First Age","English · Reflection"],["mufilo","Mufilo","English · Children’s books"],["latitude-91-inside-or-outside","LATITUDE 91° — Inside or Outside?","English · Speculative fiction"],["nodia","NODIA","English · Speculative fiction"],["vareth","VARETH","English · Speculative fiction"],["my-angel-my-problem","My Angel, My Problem","English · Romance, speculative fiction"],["eradyn","ERADYN","English · Science fiction"],["zirat","ZIRAT","English · Science fiction"],["moki-pip-the-carrot-map","Moki & Pip — The Carrot Map","English · Children’s fiction"],["moki-pip-the-sneezing-wood","Moki & Pip — The Sneezing Wood","English · Children’s fiction"],["pact-with-ailo-2","Pact with AILO 2","English · Comedy"],["atlas","A Thousand Lies About Salvation","English · Science fiction thriller"],["love-sir","L.O.V.E Sir!","English · Military comedy"],["christmas-uninvited","Christmas, Uninvited","English · Romantic comedy"],["moki-pip-the-last-christmas-light","Moki & Pip — The Last Christmas Light","English · Children’s fiction"],["kryvan","KRYVAN","English · Science fiction"],["thareon","THAREON","English · Science fiction"],["herythan","HERYTHAN","English · Science fiction"],["karveth","KARVETH","English · Science fiction"],["the-universe-that-died-twice","The Universe That Died Twice","English · Science fiction"],["how-to-break-up-in-public","How to Break Up in Public","English · Romantic comedy"],["engaged-by-typo","ENGAGED BY TYPO","English · Romantic comedy"],["the-death-filter","THE DEATH FILTER","English · Science fiction thriller"],["atherion","ATHERION","English · Science fiction"],["elyndar","ELYNDAR","English · Science fiction"],["debris-horizon","DEBRIS HORIZON","English · Science fiction thriller"],["void-warrant","VOID WARRANT","English · Science fiction thriller"],["lyranth","LYRANTH","English · Science fiction"],["oryndal","ORYNDAL","English · Science fiction"]];
let active=null,loaded=false,refreshPromise=null,lastChoice=null,quotePromise=null,quoteList=[],quoteIndex=0,quoteTicket=0;
const recommendation=document.getElementById('bnd-mood-recommendation');
const calmBackdrop=dialog.querySelector('.bnd-calm-backdrop'),calmIntro=calmBackdrop.querySelector('[data-calm-clip="intro"]'),calmAmbient=calmBackdrop.querySelector('[data-calm-clip="ambient"]'),calmPoster=calmBackdrop.querySelector('img'),calmMotion=dialog.querySelector('.bnd-calm-motion');
// Use the same players for the compact header and the full desktop scene.
// Mount once, before setting sources, so rotation never reparents a playing video.
art.after(calmBackdrop);
// Keep the control in the desktop tab order, away from the scrolling covers.
// In compact layouts the scene itself remains the pause target.
const sceneNav=dialog.querySelector('.bnd-mood-scene-nav');
const wideScene=matchMedia('(min-width:1000px) and (min-height:500px) and (min-aspect-ratio:6/5)');
function placeMotionControl(){
 const hadFocus=document.activeElement===calmMotion;
 if(wideScene.matches)sceneNav.querySelector('.bnd-mood-back').after(calmMotion);
 else sceneNav.after(calmMotion);
 if(hadFocus)calmMotion.focus({preventScroll:true});
}
placeMotionControl();
wideScene.addEventListener('change',placeMotionControl);
const calmReduced=matchMedia('(prefers-reduced-motion:reduce)');
let calmTicket=0,calmUserPaused=false,calmSession=false,calmPhase='intro',liveMood=null;
const cinematicSources={
 calm:{intro:null,ambient:'/assets/mood/calm-waterfall-v5.mp4',poster:'/assets/mood/calm-waterfall-v5-poster.webp',label:'garden'},
 mystery:{intro:'/assets/mood/mystery-intro-v2-clean.mp4',ambient:'/assets/mood/mystery-ambient-v2-clean.mp4',poster:'/assets/mood/mystery-v2-clean-poster.webp',label:'scene'},
 adventure:{intro:'/assets/mood/adventure-ruins-v2-intro.mp4',ambient:'/assets/mood/adventure-ruins-v2-ambient.mp4',poster:'/assets/mood/adventure-ruins-v2-poster.webp',label:'scene'},
 romance:{intro:null,ambient:'/assets/mood/romance-bench-v1-ambient.mp4',poster:'/assets/mood/romance-bench-v1-poster.webp',label:'scene'},
 laughter:{intro:null,ambient:'/assets/mood/laughter-robot-v1-ambient.mp4',poster:'/assets/mood/laughter-robot-v1-poster.webp',label:'scene'},
 children:{intro:null,ambient:'/assets/mood/children-fireflies-v1-ambient.mp4',poster:'/assets/mood/children-fireflies-v1-poster.webp',label:'scene'}
};
const calmClips=[calmIntro,calmAmbient];
const activeCalmVideo=()=>calmPhase==='intro'?calmIntro:calmAmbient;
const reader=document.getElementById('individual-reader');
const calmBlocked=()=>document.hidden||calmReduced.matches||!!navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'')||reader?.open;
const entrance=document.getElementById('book'),entranceFilm=document.getElementById('film');
let resumeEntrance=false;
function holdEntrance(){
 if(!dialog.open||!entranceFilm||entranceFilm.paused||entrance?.dataset.phase!=='intro')return;
 resumeEntrance=true;entranceFilm.pause();
}
function restoreEntrance(){
 const resume=resumeEntrance;resumeEntrance=false;
 if(!resume||dialog.open||calmBlocked()||entrance.dataset.phase!=='intro'||entrance.hasAttribute('data-background-paused'))return;
 if(matchMedia('(max-aspect-ratio:4/5)').matches)entranceFilm.play().catch(()=>{});
}
entranceFilm?.addEventListener('play',holdEntrance);
function pauseCalmClips(){calmClips.forEach(v=>v.pause());}
function releaseCalm(){
 // A pending image request can keep painting the previous mood. Clear both
 // sizes while hidden, before the next scene has a chance to render.
 for(const image of [art,calmPoster])image.removeAttribute('src');
 ++calmTicket;pauseCalmClips();calmClips.forEach(v=>{v.removeAttribute('src');v.preload='none';v.load()});
 calmBackdrop.hidden=true;calmMotion.hidden=true;delete dialog.dataset.liveCalm;delete calmBackdrop.dataset.playing;calmSession=false;calmUserPaused=false;calmPhase='intro';liveMood=null;
}
function motionLabel(){
 if(!calmSession)return;
 const label=(activeCalmVideo().paused?'Play ':'Pause ')+(cinematicSources[liveMood]?.label||'scene');
 calmMotion.toggleAttribute('data-paused',activeCalmVideo().paused);
 calmMotion.textContent=label;calmMotion.title=label;calmMotion.setAttribute('aria-label',label+' animation');
}
function prepareCalm(){
 if(!calmIntro.getAttribute('src')&&calmPhase==='intro'){
  // Prime the continuous decoder path. WebKit can stall on the first frames
  // of these short muted MP4s. Restore one-shot playback as soon as time advances.
  calmIntro.loop=true;calmIntro.preload='auto';calmIntro.src=cinematicSources[liveMood].intro;
 }
 if(!calmAmbient.getAttribute('src')){calmAmbient.preload='auto';calmAmbient.loop=true;calmAmbient.src=cinematicSources[liveMood].ambient;}
}
function startCalm(){
 if(!calmSession||calmBlocked()||calmUserPaused)return;
 if(calmPhase==='intro'&&calmIntro.ended)calmPhase='ambient';
 prepareCalm();const video=activeCalmVideo(),ticket=++calmTicket;
 video.play().then(()=>{if(ticket!==calmTicket)return;if(!calmSession||calmBlocked()||calmUserPaused||video!==activeCalmVideo())video.pause();motionLabel()}).catch(()=>{if(ticket===calmTicket)motionLabel()});
}
function syncCalm(){
 const enabled=Object.hasOwn(cinematicSources,active)&&dialog.open;
 if(!enabled){if(calmSession)releaseCalm();return;}
 if(calmSession&&liveMood!==active)releaseCalm();
 if(!calmSession){calmSession=true;liveMood=active;calmPhase=cinematicSources[liveMood].intro?'intro':'ambient';calmBackdrop.hidden=false;dialog.dataset.liveCalm='true';calmPoster.src=cinematicSources[liveMood].poster;}
 calmMotion.hidden=calmReduced.matches||!!navigator.connection?.saveData;
 if(calmBlocked()){++calmTicket;pauseCalmClips();if(calmReduced.matches||navigator.connection?.saveData)delete calmBackdrop.dataset.playing;}
 else if(!calmUserPaused&&activeCalmVideo().paused)startCalm();
 motionLabel();
}
calmClips.forEach(video=>{
 video.addEventListener('playing',()=>{
  const ticket=calmTicket;
  const reveal=()=>{
   if(ticket===calmTicket&&calmSession&&!calmBlocked()&&!video.paused&&video===activeCalmVideo()){
    calmBackdrop.dataset.playing=calmPhase;motionLabel();
   }
  };
  if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(reveal);else requestAnimationFrame(reveal);
 });
 video.addEventListener('pause',motionLabel);
});
calmIntro.addEventListener('timeupdate',()=>{if(calmIntro.loop&&calmIntro.currentTime>.25)calmIntro.loop=false});
calmIntro.addEventListener('ended',()=>{if(calmSession&&calmPhase==='intro'){calmPhase='ambient';startCalm();motionLabel()}});
calmIntro.addEventListener('error',()=>{if(calmSession&&calmPhase==='intro'){calmPhase='ambient';startCalm();}});
calmAmbient.addEventListener('error',()=>{if(calmPhase==='ambient'){delete calmBackdrop.dataset.playing;motionLabel();}});
calmMotion.addEventListener('click',()=>{if(activeCalmVideo().paused){calmUserPaused=false;startCalm()}else{calmUserPaused=true;++calmTicket;pauseCalmClips();}motionLabel()});
window.addEventListener('pagehide',()=>{++calmTicket;pauseCalmClips()});

const portalVideos=[...chooser.querySelectorAll('.bnd-portal-preview')],portalMotion=chooser.querySelector('.bnd-portal-motion');
let portalPaused=false, portalBudget=0, portalTimer=0;
// Start previews in pairs, but never cap a phone at two permanently.
function resetPortalQueue(){
 clearTimeout(portalTimer);portalTimer=portalBudget=0;
}
function schedulePortalQueue(){
 if(portalTimer||portalBudget>=portalVideos.length)return;
 portalTimer=setTimeout(()=>{
  portalTimer=0;portalBudget=Math.min(portalBudget+2,portalVideos.length);
  syncPortals();
 },120);
}
function syncPortals(){
 const visible=dialog.open&&dialog.dataset.screen==='choose'&&!chooser.hidden;
 const allowed=visible&&!calmBlocked();
 if(portalMotion){
  portalMotion.hidden=!allowed;
  const label=portalPaused?'Play previews':'Pause previews';
  portalMotion.textContent=label;portalMotion.setAttribute('aria-label',label);
  portalMotion.toggleAttribute('data-paused',portalPaused);
 }
 if(allowed&&!portalPaused){
  if(!portalBudget)portalBudget=Math.min(2,portalVideos.length);
  schedulePortalQueue();
 }else resetPortalQueue();
 const bounds=allowed&&chooser.getBoundingClientRect();
 const viewportHeight=window.visualViewport?.height||window.innerHeight;
 let playingCount=0;
 for(const v of portalVideos){
  const rect=allowed&&v.getBoundingClientRect();
  if(allowed&&!portalPaused&&playingCount<portalBudget&&(!watchPortals||rect.bottom>Math.max(0,bounds.top)&&rect.top<Math.min(viewportHeight,bounds.bottom))){
   playingCount++;
   if(!v.getAttribute('src'))v.src=v.dataset.portalSrc;
   if(v.paused)v.play().catch(error=>{
    if(error.name==='NotAllowedError'&&portalBudget===portalVideos.length&&dialog.open&&dialog.dataset.screen==='choose'&&portalVideos.every(clip=>clip.paused)){
     portalPaused=true;syncPortals();
    }
   });
  }else{
   v.pause();
   if(!visible||calmReduced.matches||navigator.connection?.saveData){
    v.removeAttribute('data-ready');
    if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}
   }
  }
 }
}
const watchPortals='IntersectionObserver' in window?new IntersectionObserver(()=>{
 if(dialog.open&&dialog.dataset.screen==='choose')syncPortals();
},{root:chooser}):null;
portalVideos.forEach(v=>{
 watchPortals?.observe(v);
 v.addEventListener('playing',()=>{
  const reveal=()=>{if(dialog.open&&dialog.dataset.screen==='choose'&&!v.paused&&!calmBlocked())v.setAttribute('data-ready','')};
  if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(reveal);else requestAnimationFrame(reveal);
 });
 v.addEventListener('error',()=>v.removeAttribute('data-ready'));
});
portalMotion?.addEventListener('click',()=>{portalPaused=!portalPaused;syncPortals()});
function syncMotion(){syncCalm();syncPortals()}
calmReduced.addEventListener('change',syncMotion);
navigator.connection?.addEventListener?.('change',syncMotion);
document.addEventListener('visibilitychange',syncMotion);
window.addEventListener('pageshow',syncMotion);
window.addEventListener('pagehide',()=>{resetPortalQueue();portalVideos.forEach(v=>v.pause())});

function quoteData(){return quotePromise||(quotePromise=fetch('/assets/mood-quotes.json?v=catalog42').then(r=>{if(!r.ok)throw Error('quotes');return r.json()}).catch(()=>({})))}
const shelfTitle=document.getElementById('bnd-mood-shelf-title');
const defaultTitle=shelfTitle.textContent;
const quoteToggle=dialog.querySelector('.bnd-mood-quote-toggle'),prev=dialog.querySelector('#bnd-mood-prev'),next=dialog.querySelector('#bnd-mood-next');
let pageSize=3,shelfBooks=[],shelfPage=0;
const featuredByMood={calm:'the-spark-code',mystery:'the-death-filter',adventure:'latitude-91-inside-or-outside',romance:'the-spark-code',laughter:'pact-with-ailo',children:'moki-pip-the-carrot-map'};
const pinnedQuote=()=>!!active && dialog.dataset.screen==='experience';
const shelfPageSize=()=>3;
function quoteOpen(){return quoteToggle.getAttribute('aria-expanded')==='true'}
function setQuoteOpen(open,sync=true){
 open=(!!open||pinnedQuote())&&quoteList.length>0;
 quoteToggle.setAttribute('aria-expanded',String(open));
 quoteToggle.textContent=open?'Close story':defaultTitle;
 recommendation.hidden=!open;
 if(open)showQuote(sync);else for(const cover of results.querySelectorAll('[aria-current]'))cover.removeAttribute('aria-current');
}
function showShelfPage(index){
 const last=Math.max(0,Math.ceil(shelfBooks.length/pageSize)-1);
 shelfPage=Math.min(last,Math.max(0,index));
 const start=shelfPage*pageSize,end=Math.min(start+pageSize,shelfBooks.length);
 results.replaceChildren(...shelfBooks.slice(start,end).map(createLink));
 prev.disabled=shelfPage===0;next.disabled=shelfPage===last;
 status.textContent=shelfBooks.length?`${start+1}–${end} / ${shelfBooks.length}`:'No books';
 const featured=quoteList[quoteIndex]?.[0]?.[0];
 if(quoteOpen()&&featured)for(const cover of results.querySelectorAll('.bnd-mood-book'))if(cover.getAttribute('href')===readingLink(featured))cover.setAttribute('aria-current','true');
}
quoteToggle.addEventListener('click',()=>setQuoteOpen(!quoteOpen()));
function browse(by){if(by<0&&prev.disabled||by>0&&next.disabled)return;if(!pinnedQuote())setQuoteOpen(false);showShelfPage(shelfPage+by)}
prev.addEventListener('click',()=>browse(-1));next.addEventListener('click',()=>browse(1));
let touchStart=null;
results.addEventListener('touchstart',e=>{touchStart=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
results.addEventListener('touchend',e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart[0],dy=t.clientY-touchStart[1];touchStart=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)browse(dx<0?1:-1)},{passive:true});
results.addEventListener('touchcancel',()=>{touchStart=null},{passive:true});
shelf.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||recommendation.contains(e.target))return;e.preventDefault();if(e.key==='Home'||e.key==='End'){if(!pinnedQuote())setQuoteOpen(false);showShelfPage(e.key==='Home'?0:Math.ceil(shelfBooks.length/pageSize)-1)}else browse(e.key==='ArrowLeft'?-1:1);if(!document.activeElement?.isConnected)results.querySelector('a')?.focus({preventScroll:true})});
function showQuote(sync=true){
 if(!recommendation||!quoteList.length)return;
 const [[slug,name],quote]=quoteList[quoteIndex%quoteList.length];
 const href=readingLink(slug);
 const label='Read 15 free pages of '+name;
 const featured=document.createElement('a');
 featured.href=href;featured.className='bnd-mood-featured bnd-read-choice';
 featured.setAttribute('aria-label',label);
 featured.append(bookImage(slug,true));
 const source=document.createElement('cite');
 source.textContent=slug==='the-death-filter'?'The Death Filter':name;
 const line=document.createElement('blockquote');
 line.textContent='“'+quote+'”';
 line.lang=source.lang=slug==='le-code-de-letincelle'?'fr':'en';
 const actions=document.createElement('div');actions.className='bnd-mood-quote-actions';
 const read=document.createElement('a');
 read.href=href;read.textContent='Read 15 free pages';read.className='bnd-mood-quote-open bnd-read-choice';read.setAttribute('aria-label',label);
 const another=document.createElement('button');
 another.type='button';another.textContent='Another story';another.hidden=quoteList.length<2;
 another.onclick=()=>{
  quoteIndex=(quoteIndex+1)%quoteList.length;
  showQuote();
  const next=recommendation.querySelector('button');
  next.focus({preventScroll:true});
  // Bring the new pick back into view without scrolling the page behind the dialog.
  const box=next.getBoundingClientRect();
  if(box.bottom>innerHeight||box.top<0)next.scrollIntoView({block:'nearest'});
 };
 actions.append(read,another);
 recommendation.replaceChildren(featured,source,line,actions);
 recommendation.hidden=!quoteOpen();
 if(quoteOpen()&&sync){const i=shelfBooks.findIndex(b=>b[0]===slug);if(i>=0&&Math.floor(i/pageSize)!==shelfPage)showShelfPage(Math.floor(i/pageSize))}
 const covers=results.querySelectorAll('.bnd-mood-book');
 for(const cover of covers){
  if(quoteOpen()&&cover.href===read.href)cover.setAttribute('aria-current','true');
  else cover.removeAttribute('aria-current');
 }
 
}
async function loadQuote(books,id){
 const ticket=++quoteTicket;if(!recommendation)return;recommendation.hidden=true;
 quoteList=[];quoteIndex=0;setQuoteOpen(false);quoteToggle.hidden=true;
 const quotes=await quoteData();if(ticket!==quoteTicket||active!==id||!dialog.open)return;
 quoteList=books.filter(b=>typeof quotes[b[0]]==='string').map(b=>[b,quotes[b[0]]]);const pos=quoteList.findIndex(([b])=>b[0]===featuredByMood[id]);if(pos>0)quoteList.unshift(quoteList.splice(pos,1)[0]);quoteIndex=0;quoteToggle.hidden=!quoteList.length;if(pinnedQuote())setQuoteOpen(true,false);else showQuote();
}
const curated=new Set(Object.values(moods).flatMap(m=>m.picks));
function belongs(id,genre){
 const g=genre.toLowerCase();
 if(id==='children')return /child|juvenile|picture book/.test(g);
 if(/child|juvenile|picture book/.test(g))return false;
 if(id==='calm')return /reflection|poetry|literary|memoir/.test(g);
 if(id==='mystery')return /mystery|thriller|suspense|crime/.test(g);
 if(id==='adventure')return /adventure|science fiction|speculative|fantasy|technology/.test(g);
 if(id==='romance')return /romance|romantic/.test(g);
 if(id==='laughter')return /comedy|humor|humour|satire/.test(g);
 return false;
}
// Books appearing on several shelves use their matching genre on a direct visit.
window.BNDReadingMood=(slug,genre='')=>{
 const ids=Object.keys(moods),shelves=ids.filter(id=>moods[id].picks.includes(slug));
 const candidates=shelves.length?shelves:ids;
 return candidates.find(id=>belongs(id,genre||''))||shelves[0]||'calm';
};
function readingLink(slug){return '/?read='+encodeURIComponent(slug)+'&skiptrailer=1#library'}
function bookImage(slug,featured=false){
 const cover=document.createElement('img');
 const path='/published/covers/'+slug;
 cover.loading=featured?'eager':'lazy';cover.decoding='async';
 const compact=["kryvan", "thareon", "herythan", "karveth"].includes(slug);
 cover.srcset=path+'-256.webp 1x, '+path+(compact?'.webp 2x':'-480.webp 2x, '+path+'.webp 3x');
 cover.src=path+'-256.webp';cover.alt='';cover.width=128;cover.height=192;
 return cover;
}
function createLink(book){
 const [slug,name,genre]=book,a=document.createElement('a');
 a.className='bnd-mood-book bnd-read-choice';a.href=readingLink(slug);a.setAttribute('aria-label','Open '+name+' — read 15 free pages');
 const cover=bookImage(slug);
 const heading=document.createElement('strong');heading.textContent=name;
 const detail=document.createElement('small');detail.textContent=genre;
 const read=document.createElement('span');read.className='bnd-mood-read';read.textContent='Read free preview';
 const bookFace=document.createElement('span');bookFace.className='bnd-mood-book-face';bookFace.append(cover);a.append(bookFace,heading,detail,read);return a;
}
let quotesReady;
function render(id){
 const mood=moods[id],bySlug=new Map(catalog.map(b=>[b[0],b]));
 const primary=mood.picks.map(slug=>bySlug.get(slug)).filter(Boolean);
 const extras=catalog.filter(b=>!curated.has(b[0])&&belongs(id,b[2]));
 const books=[...primary,...extras],fiction=books.filter(b=>!b[2].toLowerCase().includes('technology')),technology=books.filter(b=>b[2].toLowerCase().includes('technology'));
 const same=shelfBooks.length&&active===id&&shelfBooks[0]?.[0]===books[0]?.[0];
 shelfBooks=[...fiction,...technology];pageSize=shelfPageSize();showShelfPage(same?shelfPage:0);quotesReady=loadQuote(fiction,id);
}
// Reflow the actual shelf without duplicating books or reloading a playing scene on rotation.
wideScene.addEventListener('change',()=>{
 if(!active||!dialog.open)return;
 const start=shelfPage*pageSize;pageSize=shelfPageSize();showShelfPage(Math.floor(start/pageSize));
 if(pinnedQuote())setQuoteOpen(true,false);
});
function refresh(){
 if(refreshPromise)return refreshPromise;
 refreshPromise=fetch('/published/reader-data.json',{cache:'default'}).then(response=>{if(!response.ok)throw Error('catalog');return response.json()}).then(data=>{
  if(!Array.isArray(data))return;
  const fresh=data.filter(b=>b&&typeof b.slug==='string'&&typeof b.title==='string'&&typeof b.genre==='string').map(b=>[b.slug,b.title,b.genre]);
  if(!fresh.length)return;
  // Do not replace links or disturb the reader's focus if the catalog hasn't changed.
  if(JSON.stringify(fresh)===JSON.stringify(catalog))return;
  catalog=fresh;if(active&&dialog.open)render(active);
 }).catch(()=>{});
 return refreshPromise;
}
function select(choice){
 const id=choice.dataset.mood,mood=moods[id];if(!mood)return;
 shelfBooks=[];shelfPage=0;pageSize=3;active=id;lastChoice=choice;dialog.dataset.theme=id;dialog.dataset.screen='experience';dialog.setAttribute('aria-labelledby','bnd-mood-feeling');
 chooser.hidden=true;experience.hidden=false;syncPortals();
 // Reuse the selected portal while its full-size poster is in flight.
 const preview=choice.querySelector('img[data-mood-art]')?.getAttribute('src');
 for(const image of [art,calmPoster]){
  image.style.background=preview?'center / cover no-repeat url("'+preview+'")':'';
 }
 feeling.textContent=mood.label;description.textContent=mood.description;render(id);
 syncCalm();art.src=mood.art;experience.scrollTop=0;shelf.scrollTop=0;feeling.focus({preventScroll:true});
}
function showChooser(restore=true){
 origin=null;shelfBooks=[];shelfPage=0;active=null;setQuoteOpen(false);
 if(calmSession)releaseCalm();dialog.dataset.screen='choose';delete dialog.dataset.theme;dialog.setAttribute('aria-labelledby','bnd-mood-title');
 shelfTitle.textContent=defaultTitle;
 experience.hidden=true;chooser.hidden=false;results.replaceChildren();status.textContent='';++quoteTicket;if(recommendation){recommendation.hidden=true;recommendation.replaceChildren()}
 syncPortals();if(restore)(lastChoice||title).focus({preventScroll:true});
}
function prepare(){
 if(loaded)return;loaded=true;
 for(const img of chooser.querySelectorAll('[data-mood-art]')){
  const id=img.dataset.moodArt,mood=moods[id];if(mood)img.src=id==='calm'?'/assets/mood/calm-portal-v1.webp':id==='mystery'?'/assets/mood/mystery-portal-v1.webp':id==='adventure'?'/assets/mood/adventure-ruins-v2-portal.webp':id==='romance'?'/assets/mood/romance-bench-v1-portal.webp':id==='laughter'?'/assets/mood/laughter-robot-v1-portal.webp':id==='children'?'/assets/mood/children-fireflies-v1-portal.webp':mood.art;
 }
}
trigger.addEventListener('click',event=>{
 event.preventDefault();event.stopPropagation();if(dialog.open)return;
 prepare();showChooser(false);lastChoice=null;dialog.showModal();holdEntrance();trigger.setAttribute('aria-expanded','true');title.focus({preventScroll:true});
 // Use the touch activation on mobile. Desktop shortcuts select a scene immediately.
 if(event.isTrusted)syncPortals();else requestAnimationFrame(syncPortals);
 refresh();
});
choices.forEach(choice=>choice.addEventListener('click',()=>select(choice)));
// Open the reader on top of this modal. Keep real deep links for new tabs,
// copying and fallback. The reader alone owns the browser history stack.
let origin=history.state?.bndReader?history.state.bndMoodOrigin:null;
dialog.addEventListener('click',event=>{
 const link=event.target.closest('a.bnd-read-choice');
 if(!link||!active||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!window.openPhysicalReader)return;
 event.preventDefault();
 if(reader?.open||window.BNDReaderOpening)return;
 const slug=new URL(link.href).searchParams.get('read');
 origin={theme:active,quote:quoteList[quoteIndex]?.[0][0],viaQuote:recommendation?.contains(link),viaCover:link.classList.contains('bnd-mood-featured'),href:link.getAttribute('href'),
         page:shelfPage,quoteOpen:quoteOpen(),top:shelf.scrollTop,outer:experience.scrollTop,width:shelf.clientWidth};
 link.focus({preventScroll:true});
 window.openPhysicalReader(slug,link);
});
window.addEventListener('reader-open',()=>{
 if(!origin||!dialog.open)return;
 // Attach a serializable snapshot to this reader visit, never to a shared URL.
 // The reader carries it forward if the user switches volumes.
 if(history.state?.bndReader&&!history.state.bndMoodOrigin)history.replaceState({...history.state,bndMoodOrigin:origin},'');
 syncCalm();
});
// The reader closes via history.back(). Leave the history entry intact for Forward.
window.addEventListener('bnd:reader-all-moods',()=>{
 if(origin)origin={...origin,showAll:true};
});
window.addEventListener('popstate',async()=>{
 if(history.state?.bndReader){origin=history.state.bndMoodOrigin||null;return}
 const saved=origin;origin=null;
 if(!saved||!Object.hasOwn(moods,saved.theme)||reader?.open||entrance.dataset.phase!=='intro')return;
 // Usually the same modal is still mounted. A reload or a Forward visit
 // after closing the modal can require reconstructing the recommendation.
 if(!dialog.open){
  const shortcut=document.querySelector('.studio-target[data-mood="'+saved.theme+'"]');
  if(shortcut?.getClientRects().length)shortcut.click();
  if(!dialog.open)trigger.click();
 }
 if(!dialog.open)return;
 if(saved.showAll){
  lastChoice=choices.find(c=>c.dataset.mood===saved.theme);
  showChooser();return;
 }
 if(active!==saved.theme)select(choices.find(c=>c.dataset.mood===saved.theme));
 syncCalm();
 // A fresh catalogue may rebuild the links and replace the quote on reload.
 await refreshPromise;
 await quotesReady;
 if(!dialog.open||reader?.open||active!==saved.theme||origin)return;
 const index=quoteList.findIndex(([book])=>book[0]===saved.quote);
 if(index>=0)quoteIndex=index;
 setQuoteOpen(!!saved.viaQuote||!!saved.quoteOpen,false);
 // The feature is independent from the carousel; a reading return must restore both.
 const bookIndex=saved.viaQuote?-1:shelfBooks.findIndex(b=>readingLink(b[0])===saved.href);
 showShelfPage(bookIndex>=0?Math.floor(bookIndex/pageSize):saved.page||0);
 const links=saved.viaQuote
  ?recommendation.querySelectorAll(saved.viaCover?'.bnd-mood-featured':'.bnd-mood-quote-open')
  :results.querySelectorAll('a.bnd-read-choice');
 const target=[...links].find(a=>a.getAttribute('href')===saved.href)||feeling;
 // In split views the shelf scrolls independently. Portrait and wide scenes share a scrollport.
 experience.scrollTop=saved.outer||0;shelf.scrollTop=saved.top;
 target.focus({preventScroll:true});
 if(shelf.clientWidth!==saved.width)target.scrollIntoView({block:'nearest'});
});
// Give sticky controls a paper backing only when text can pass underneath.
experience.addEventListener('scroll',()=>{
 experience.toggleAttribute('data-scrolled',experience.scrollTop>10);
},{passive:true});
dialog.querySelector('.bnd-mood-back').addEventListener('click',()=>showChooser());
dialog.querySelectorAll('.bnd-mood-close').forEach(button=>button.addEventListener('click',()=>dialog.close()));
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('keydown',event=>{
 if(event.key!=='Tab'||!dialog.open||event.altKey||event.ctrlKey||event.metaKey)return;
 const stops=[...dialog.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(el=>
  el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[hidden],[inert]')&&
  el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
 if(!stops.length){event.preventDefault();(active?feeling:title).focus({preventScroll:true});return}
 const first=stops[0],last=stops[stops.length-1],current=document.activeElement;
 if(!stops.includes(current)||(event.shiftKey?current===first:current===last)){
  event.preventDefault();(event.shiftKey?last:first).focus();
 }
});
dialog.addEventListener('close',()=>{showChooser(false);restoreEntrance();trigger.setAttribute('aria-expanded','false');if(trigger.getClientRects().length)trigger.focus({preventScroll:true})});
trigger.disabled=false;
})();
