(()=>{
'use strict';
const root=document.createElement('dialog');root.id='individual-reader';root.dataset.v6Single='';root.setAttribute('aria-labelledby','ir-title');
root.innerHTML=`<section id="sr-opening" aria-label="Opening book"><div class="sr-opening-surround"></div>
<div id="sr-movie" class="sr-movie"><img id="sr-plate" data-src="/published/garden-closed-v51.webp" alt=""><video id="sr-film" data-poster="/published/garden-closed-v51.webp" muted playsinline preload="none" aria-hidden="true"><source src="/published/garden-opening-v51.mp4" type="video/mp4"></video><div id="sr-jacket" class="sr-jacket"><img alt=""></div><div class="sr-ink sr-ink-left" aria-hidden="true"></div><div class="sr-ink sr-ink-right" aria-hidden="true"></div></div>
<header class="sr-opening-heading"><strong id="sr-opening-title"></strong></header><button type="button" class="sr-opening-back" id="sr-opening-back">Books</button><div class="sr-opening-actions"><button type="button" id="sr-skip">Skip opening</button></div></section>
<section id="sr-reader" hidden aria-label="Reading preview"><header class="sr-reading-header"><button type="button" id="sr-replay">Books</button><h2 id="ir-title"></h2><button type="button" id="sr-all-moods" hidden>All moods</button><div class="sr-tools"><button id="sr-trailer" class="bnd-trailer-trigger" type="button" aria-haspopup="dialog" hidden><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 2.7a.8.8 0 0 1 1.2-.7l9 5.3a.8.8 0 0 1 0 1.4l-9 5.3a.8.8 0 0 1-1.2-.7z"/></svg><span>Watch trailer</span></button><button id="sr-mode" type="button" hidden>Art</button><button id="sr-focus" type="button" aria-pressed="false" aria-label="Focus reading" title="Focus reading">◫</button><button id="sr-font" type="button" aria-label="Aa — Change text size">Aa</button><button id="sr-theme" type="button" aria-label="Reading theme: Paper" title="Reading theme: Paper">◐</button><button id="sr-sound" type="button" aria-label="Sound on">♫</button></div></header>
<nav id="sr-series" class="sr-series" aria-label="Series navigation" hidden><div id="sr-series-label" class="sr-series-label"></div><div class="sr-series-links"><button type="button" id="sr-volume-prev">Previous volume</button><a id="sr-series-all">Entire series</a><button type="button" id="sr-volume-next">Next volume</button></div></nav>
<div id="sr-book" class="sr-book" role="group" aria-label="Swipe or use the left and right arrow keys to turn pages" aria-keyshortcuts="ArrowLeft ArrowRight" tabindex="0"><article id="sr-sheet" class="sr-sheet"></article><canvas id="sr-curl" class="sr-curl" aria-hidden="true" hidden></canvas><div id="sr-measure" class="sr-sheet sr-measure" aria-hidden="true"></div></div>
<nav class="sr-navigation" aria-label="Page navigation"><button id="sr-prev" type="button">Previous</button><div class="sr-page-meter"><span id="sr-counter" role="status" aria-live="polite"></span><div class="sr-progress" aria-hidden="true"><i id="sr-progressBar"></i></div></div><button id="sr-next" type="button">Next</button></nav></section>`;
document.body.append(root);
const $=id=>root.querySelector('#'+id);
const opening=$('sr-opening'),movie=$('sr-movie'),film=$('sr-film'),jacket=$('sr-jacket'),leafL=root.querySelector('.sr-ink-left'),leafR=root.querySelector('.sr-ink-right'),reader=$('sr-reader'),book=$('sr-book'),sheet=$('sr-sheet'),measure=$('sr-measure'),curl=$('sr-curl'),prev=$('sr-prev'),next=$('sr-next'),font=$('sr-font'),counter=$('sr-counter'),bar=$('sr-progressBar'),modeBtn=$('sr-mode'),sound=$('sr-sound'),coverImg=jacket.querySelector('img');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),slow=()=>navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'');
const OPEN_AT=4.5,ctx=curl.getContext('2d',{alpha:true}),base='/published/';
const t=s=>window.V6I18n?.t(s)||s;
const jsonPreview=(u,valid)=>window.BNDPreviewData?window.BNDPreviewData.json(u,valid):fetch(u).then(r=>{if(!r.ok)throw Error('Preview unavailable');return r.json()}).then(v=>{if(!valid(v))throw Error('Invalid preview');return v});
// Reader chrome follows the current visit, never a catalogue genre or shared URL.
// One path per mood feeds both the first leaf and the page-turn canvas.
const moodMarks={
 calm:'M4 13 Q9 8 14 13T24 13T34 13T44 13M8 19Q12 16 16 19T24 19T32 19T40 19M27 5a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 mystery:'M28 2a11 11 0 1 0 6 16A10 10 0 0 1 28 2Z M35 4v7m-3.5-3.5h7',
 adventure:'M24 0l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM24 0v26M11 13h26M33 13a9 9 0 1 1-18 0a9 9 0 1 1 18 0',
 romance:'M24 23C11 9 23 3 24 1Q36 11 24 23ZM24 23Q12 21 12 9Q18 10 20 13M24 23Q36 21 36 9Q30 10 28 13M10 15L5 14Q10 25 24 23Q38 25 43 14L38 15',
 laughter:'M3 11Q12 26 20 13T29 9Q33 16 20 13T8 20M29 12Q37 19 44 8M35 2v5M39 6l4-3M8 4l3 3',
 children:'M21 2Q21 12 12 13Q21 14 21 24Q22 14 30 13Q22 12 21 2ZM34 2v8M30 6h8M9 4v5M6 6.5h6M36 20a2 2 0 1 1-4 0a2 2 0 1 1 4 0'
};
function moodMark(){
 const mark=document.createElementNS('http://www.w3.org/2000/svg','svg');
 mark.setAttribute('class','sr-mood-mark');mark.setAttribute('viewBox','0 0 48 26');
 mark.setAttribute('aria-hidden','true');mark.setAttribute('focusable','false');
 const path=document.createElementNS(mark.namespaceURI,'path');
 path.setAttribute('d',moodMarks[root.dataset.moodOrigin]);mark.append(path);
 return mark;
}
const allMoods=$('sr-all-moods');
function setMoodOrigin(id){
 const name=Object.hasOwn(moodMarks,id)&&document.querySelector('.bnd-mood-choice[data-mood="'+id+'"] strong')?.textContent.trim();
 if(name)root.dataset.moodOrigin=id;else delete root.dataset.moodOrigin;
 allMoods.hidden=!name;
 if(name)allMoods.textContent=document.querySelector('.bnd-mood-back')?.textContent.replace(/^←\s*/,'').trim()||'All moods';
 const back=$('sr-replay');
 back.textContent=name?'← '+name:t('Books');
 if(name)back.setAttribute('aria-label',t('Back')+' · '+name);
 else back.removeAttribute('aria-label');
}
allMoods.onclick=()=>{
 if(!root.dataset.moodOrigin||!root.open)return;
 window.dispatchEvent(new Event('bnd:reader-all-moods'));
 closeReader();
};
const bookmarkKey='bnd-reading-position-v1';
let bookmarks={};try{const saved=JSON.parse(localStorage.getItem(bookmarkKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))bookmarks=saved}catch{}
const focusBtn=$('sr-focus'),themeBtn=$('sr-theme');let focused=false,textureJob=0;
let preferences={zoom:false};
try{const p=JSON.parse(localStorage.getItem('bnd-reader-prefs-v1')||'{}');if(typeof p.zoom==='boolean')preferences.zoom=p.zoom}catch{}
function savePreferences(){
 try{
  const key='bnd-reader-prefs-v1',existing=JSON.parse(localStorage.getItem(key)||'{}');
  localStorage.setItem(key,JSON.stringify({...existing,...preferences}));
 }catch{}
}
// The reading palette belongs to this copy. Navigation still follows the actual entry point.
const paletteKey='bnd-reading-scene-v2:', paletteChoices=new Map();
const classic={paper:'Paper',sepia:'Sepia',night:'Night'};
const palettes=Object.keys(moodMarks);
const paletteDialog=el('dialog');paletteDialog.id='sr-palette';
paletteDialog.setAttribute('aria-labelledby','sr-palette-heading');
root.append(paletteDialog);
themeBtn.setAttribute('aria-haspopup','dialog');themeBtn.setAttribute('aria-controls',paletteDialog.id);
function paletteLabel(id){
 const mood=document.querySelector('.bnd-mood-choice[data-mood="'+id+'"] strong');
 return mood?.textContent.trim()||paletteText(classic[id]||id);
}
function paletteText(value){
 const fr={'Reading theme':'Thème de lecture',Automatic:'Automatique',Paper:'Papier',Sepia:'Sépia',Night:'Nuit',Close:'Fermer'};
 return (window.V6I18n?.lang==='fr'&&fr[value])||t(value);
}
function automaticPalette(){
 return root.dataset.moodOrigin||window.BNDReadingMood?.(selected.slug,selected.genre)||'calm';
}
function paletteChoice(){
 const slug=selected.slug;
 if(!paletteChoices.has(slug)){
  let saved;try{saved=localStorage.getItem(paletteKey+slug)}catch{}
  // A legacy global preference must not override each book’s own mood.
  paletteChoices.set(slug,palettes.includes(saved)||saved==='auto'?saved:'auto');
 }
 return paletteChoices.get(slug);
}
function applyTheme(){
 const choice=paletteChoice(),id=choice==='auto'?automaticPalette():choice;
 if(Object.hasOwn(moodMarks,id))root.dataset.readingPalette=id;
 else delete root.dataset.readingPalette;
 root.dataset.readerTheme=id;
 syncLiveReading();
 const label=paletteText('Reading theme')+': '+paletteLabel(id);
 themeBtn.title=label;themeBtn.setAttribute('aria-label',label);
 ++textureJob;cached=null;
}
function closePalette(){
 if(paletteDialog.open)paletteDialog.close();
 if(root.open&&reading)themeBtn.focus({preventScroll:true});
}
themeBtn.onclick=()=>{
 if(busy||!reading||paletteDialog.open)return;
 const title=el('h3',null,paletteText('Reading theme'));title.id='sr-palette-heading';
 const close=el('button',null,'×');close.type='button';close.setAttribute('aria-label',paletteText('Close'));close.onclick=closePalette;
 const head=el('div','sr-palette-heading');head.append(title,close);
 const list=el('div','sr-palette-list'),chosen=paletteChoice();
 for(const id of ['auto',...palettes]){
   const auto=id==='auto',swatch=auto?automaticPalette():id;
   const name=auto?paletteText('Automatic')+' · '+paletteLabel(swatch):paletteLabel(id);
   const item=el('button',null,name);item.type='button';item.dataset.swatch=swatch;item.dataset.choice=id;
   item.setAttribute('aria-pressed',String(id===chosen));
   if(id===chosen)item.autofocus=true;
   if(Object.hasOwn(classic,id))item.className='sr-classic';
   item.onclick=()=>{
    paletteChoices.set(selected.slug,id);
    try{localStorage.setItem(paletteKey+selected.slug,id)}catch{}
    applyTheme();closePalette();
   };
   list.append(item);
 }
 paletteDialog.replaceChildren(head,list);
 paletteDialog.showModal();
};
paletteDialog.addEventListener('keydown',e=>e.stopPropagation());
paletteDialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();closePalette()});
paletteDialog.addEventListener('click',e=>{
 if(e.target!==paletteDialog)return;
 const b=paletteDialog.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePalette();
});

// About-style, live reading for short landscape screens. The selected mood
// is the only ambient decoder mounted while the reader is active.

const readerScenes={
 calm:['calm-waterfall-v5','calm-waterfall-v5-poster'],
 mystery:['mystery-ambient-v2-clean','mystery-v2-clean-poster'],
 adventure:['adventure-ruins-v2-ambient','adventure-ruins-v2-poster'],
 romance:['romance-bench-v1-ambient','romance-bench-v1-poster'],
 laughter:['laughter-robot-v1-ambient','laughter-robot-v1-poster'],
 children:['children-fireflies-v1-ambient','children-fireflies-v1-poster']
};
const liveBackdrop=document.createElement('div'),livePoster=new Image(),liveVideo=document.createElement('video');
liveBackdrop.className='sr-live-backdrop';liveBackdrop.hidden=true;liveBackdrop.setAttribute('aria-hidden','true');
livePoster.alt='';livePoster.decoding='async';
liveVideo.muted=true;liveVideo.defaultMuted=true;liveVideo.playsInline=true;liveVideo.setAttribute('playsinline','');
liveVideo.setAttribute('webkit-playsinline','');liveVideo.loop=true;liveVideo.preload='none';
liveBackdrop.append(livePoster,liveVideo);reader.prepend(liveBackdrop);
const liveControl=document.createElement('button');liveControl.id='sr-live-motion';liveControl.type='button';liveControl.hidden=true;
root.querySelector('.sr-tools').prepend(liveControl);
let liveMood=null,livePaused=reduced.matches||slow(),liveTicket=0,liveSuspended=false;
function liveLabel(){
 const paused=liveVideo.paused;
 liveControl.innerHTML=paused?'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 4v16l13-8z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg>';
 const label=t(paused?'Play':'Pause')+' · '+paletteLabel(liveMood||'calm');
 liveControl.title=label;liveControl.setAttribute('aria-label',label);
 liveControl.setAttribute('aria-pressed',String(!paused));
}
function releaseLiveVideo(){
 ++liveTicket;liveVideo.pause();liveBackdrop.removeAttribute('data-frame');
 if(liveVideo.hasAttribute('src')){liveVideo.removeAttribute('src');liveVideo.load()}
}
function syncLiveReading(){
 const id=root.dataset.readingPalette,scene=readerScenes[id];
 const active=!!scene;
 root.toggleAttribute('data-live-reading',active);
 liveBackdrop.hidden=!active;liveControl.hidden=!active;
 if(!active){releaseLiveVideo();livePoster.removeAttribute('src');liveMood=null;return}
 if(id!==liveMood){
  releaseLiveVideo();liveMood=id;
  livePoster.src='/assets/mood/'+scene[1]+'.webp';
 }
 const allowed=root.open&&reading&&!document.hidden&&!livePaused&&!liveSuspended;
 if(!allowed){++liveTicket;liveVideo.pause();liveLabel();return}
 if(!liveVideo.hasAttribute('src'))liveVideo.src='/assets/mood/'+scene[0]+'.mp4';
 if(!liveVideo.paused){liveLabel();return}
 const ticket=++liveTicket;
 liveVideo.play().then(()=>{if(ticket===liveTicket&&root.open&&reading)liveLabel()}).catch(()=>{if(ticket===liveTicket)liveLabel()});
}
liveVideo.addEventListener('playing',()=>{if(root.open&&reading&&liveVideo.readyState>=2){liveBackdrop.dataset.frame='true';liveLabel()}});
liveVideo.addEventListener('pause',liveLabel);
liveVideo.addEventListener('error',()=>{liveBackdrop.removeAttribute('data-frame');liveLabel()});
liveControl.onclick=()=>{livePaused=!liveVideo.paused;syncLiveReading()};

reduced.addEventListener('change',()=>{if(reduced.matches){livePaused=true;syncLiveReading()}});
document.addEventListener('visibilitychange',()=>{if(root.open)syncLiveReading()});
window.addEventListener('bnd:book-trailer-open',()=>{liveSuspended=true;if(root.open)syncLiveReading()});
window.addEventListener('bnd:book-trailer-close',()=>{liveSuspended=false;if(root.open)syncLiveReading()});
window.addEventListener('pagehide',()=>{++liveTicket;liveVideo.pause()});
window.addEventListener('pageshow',()=>{if(root.open)syncLiveReading()});
function stopLiveReading(){
 releaseLiveVideo();liveMood=null;livePoster.removeAttribute('src');liveBackdrop.hidden=true;liveControl.hidden=true;
 root.removeAttribute('data-live-reading');liveSuspended=false;
}
// Capture the current, shaded cinematic frame only for the moving leaf.
// The one continuous live video remains behind the mesh, including during
// the turn. No restart, new video, or cream-coloured flash at each page.
function paintLiveLeaf(c,w,h){
 const frame=liveBackdrop.hasAttribute('data-frame')&&liveVideo.readyState>=2?liveVideo:livePoster;
 const fw=frame.videoWidth||frame.naturalWidth,fh=frame.videoHeight||frame.naturalHeight;
 const r=reader.getBoundingClientRect(),b=book.getBoundingClientRect();
 const dx=r.left-b.left,dy=r.top-b.top;
 c.fillStyle='#111d19';c.fillRect(0,0,w,h);
 if(fw&&fh&&r.width&&r.height){
  const k=Math.max(r.width/fw,r.height/fh),dw=fw*k,dh=fh*k;
  try{c.drawImage(frame,dx+(r.width-dw)*.5,dy+(r.height-dh)*.54,dw,dh)}catch{}
 }
 const shade=c.createLinearGradient(dx,0,dx+r.width,0);
 for(const [x,a] of [[0,.72],[.55,.70],[.76,.66],[1,.61]])shade.addColorStop(x,'rgba(7,15,12,'+a+')');
 c.fillStyle=shade;c.fillRect(0,0,w,h);
}

const FREE_PAGE_LIMIT=15,ART_PAGE_LIMIT=5;
function refreshBookmarks(){
 for(const link of document.querySelectorAll('.bnd-read-choice[data-reader-slug]')){
  const saved=bookmarks[link.dataset.readerSlug],resume=saved?.mode!=='art'&&Number.isInteger(saved?.page)&&saved.page>0;
  link.textContent=t(resume?'Resume reading':'Read sample');
  if(resume)link.setAttribute('aria-label',t('Resume reading')+' · '+t('Page')+' '+Math.min(saved.page+1,FREE_PAGE_LIMIT));
  else link.removeAttribute('aria-label');
 }
}
function remember(){
 if(!selected||!reading)return;
 const state=readerState();
 if(state?.bndReader===selected.slug&&(state.bndReaderPage!==page||state.bndReaderMode!==mode)){
  history.replaceState({...state,bndReaderPage:page,bndReaderMode:mode,bndReaderPositions:modePositions},'');
 }
 if(mode==='art')return;
 bookmarks[selected.slug]={page:Math.min(page,Math.max(0,pages.length-1)),mode,updatedAt:Date.now()};
 try{localStorage.setItem(bookmarkKey,JSON.stringify(bookmarks))}catch{}
 refreshBookmarks();
}
// The focus view only changes the available height. Keep the current leaf,
// and remember a scroll position clamped by the extra space.
const focusOffsets=new WeakMap();
function setFocus(on,relayout=true){
 const copy=relayout&&reading?sheet.querySelector('.sr-copy'):null,top=copy?.scrollTop||0;
 focused=on;root.toggleAttribute('data-reading-focus',on);
 focusBtn.setAttribute('aria-pressed',String(on));focusBtn.setAttribute('aria-label',t(on?'Exit focus reading':'Focus reading'));focusBtn.title=t(on?'Exit focus reading':'Focus reading');
 if(relayout&&reading){
  cached=null;
  if(copy){
   const saved=focusOffsets.get(copy);
   makeScrollable(copy);
   copy.scrollTop=!on&&saved&&top===saved.clamped?saved.top:top;
   if(on)focusOffsets.set(copy,{top,clamped:copy.scrollTop});
   else focusOffsets.delete(copy);
  }
  focusBtn.focus({preventScroll:true});
 }
}
focusBtn.onclick=()=>{if(!busy)setFocus(!focused)};
refreshBookmarks();
let readerHash=null,historyClosing=false;
// Store each reader visit separately, including its exact page and mode.
function readerState(){
 const state=history.state;
 return state&&typeof state.bndReader==='string'&&/^[a-z0-9-]+$/.test(state.bndReader)&&state.bndReaderHash===location.hash?state:null;
}
function withoutReader(state){
 const copy={...(state||{})};for(const key of ['bndReader','bndReaderHash','bndReaderDepth','bndReaderPage','bndReaderMode','bndReaderPositions'])delete copy[key];return copy;
}
function baseReaderURL(){const url=new URL(location.href);url.searchParams.delete('read');url.searchParams.delete('skiptrailer');return url.pathname+url.search+url.hash}
function enterHistory(slug,kind){
 const prior=readerState(),url=new URL(location.href);
 if(kind==='restore'&&prior?.bndReader===slug)return;
 const depth=prior?(Number.isSafeInteger(prior.bndReaderDepth)&&prior.bndReaderDepth>0?prior.bndReaderDepth:1)+1:1;
 // A deep link gets a same-document catalogue entry underneath it, so Back
 // and the Books button never have to navigate to an unknown external page.
 if(!prior&&url.searchParams.has('read'))history.replaceState(withoutReader(history.state),'',baseReaderURL());
 if(url.searchParams.has('read'))url.searchParams.set('read',slug);
 const state={...withoutReader(history.state),bndReader:slug,bndReaderHash:location.hash,bndReaderDepth:depth};
 history.pushState(state,'',url.pathname+url.search+url.hash);
}
let catalogPromise=null,selected=null,chapter=null,paragraphs=[],headings=[],page=0,pages=[],mode='chapter',busy=false,reading=false,started=false,timer,resizeTimer,zoom=false,gesture=null,motion=null,raf=0,cached=null,gen=0,lastFocus=null,handledCloses=0;
function readCatalog(){return catalogPromise||(catalogPromise=jsonPreview(base+'reader-data.json?v=catalog42-20261228',a=>Array.isArray(a)&&a.length>0&&a.every(b=>typeof b.slug==='string'&&Array.isArray(b.illustrations))).catch(e=>{catalogPromise=null;throw e}))}
function updateSeries(list){
 const v=selected?.series,nav=$('sr-series');nav.hidden=!v;if(!v)return;
 $('sr-series-label').textContent=v.name+' · '+(v.number==null?t('Christmas special'):window.V6I18n?.lang==='ja'?t('Volume')+v.number+'巻':window.V6I18n?.lang==='zh'?'第'+v.number+t('Volume'):t('Volume')+' '+v.number);
 $('sr-series-all').href=v.path;$('sr-series-all').textContent=t('Entire series');
 for(const [key,id,label] of [['prev','sr-volume-prev','Previous volume'],['next','sr-volume-next','Next volume']]){
  const button=$(id),neighbor=list.find(b=>b.slug===v[key]);button.disabled=!neighbor;
  button.replaceChildren(el('span','sr-volume-direction',t(label)));if(neighbor){const short=neighbor.title.replace(/^LATITUDE 91° — /,'').replace(/^Moki & Pip — /,'');button.append(el('strong','sr-neighbor-title',short))}button.title=neighbor?.title||'';
  button.onclick=()=>{if(neighbor)transitionReader(neighbor.slug)};
 }
}
function readChapter(slug){return window.BNDBookTrailer?.chapter(slug)||jsonPreview(base+'chapters/'+slug+'.json?v='+ (slug==='moki-pip-the-last-christmas-light'?'christmas-art-20261225':'free15-r2'),c=>!!c&&Array.isArray(c.pages)&&c.pages.some(p=>typeof p==='string'&&p.trim()))}
const imagePath=s=>{const path=String(s||'').replace(/^\.\//,'/');return /^\/published\/(?:art|samples)\//.test(path)?'https://alinalexcalugaru.com'+path:path;};
function fallbackBook(slug){if(/^[a-z0-9-]+$/.test(slug))location.assign('/books/'+slug+'/#opening-excerpt')}
function el(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
// Verified editorial boundaries for excerpts whose PDF extraction split or fused
// the chapter title, imprint or setting with narrative text. Nothing is removed
// from the source; consume an exact prefix, or leave the original parsing intact.
const editorialIntros={
 "the-last-step-the-first-trace": {
  "heading": ["CHAPTER 1","THE TRACE","When the Story Disappears but the Feeling Remains"],
  "lead": ["The photograph inside us"]
 },
 "vareth": {
  "heading": [
   "CHAPTER ONE —",
   "THE PERFECT ORDER"
  ]
 },
 "my-genius-partner-is-terror": {
  "heading": [
   "CHAPTER 1 -",
   "I FOUND A GENIUS"
  ]
 },
 "mufilo": {
  "heading": [
   "CHAPTER ONE",
   "THE BEAUTY OF ORDINARY DAYS"
  ],
  "lead": [
   "Hanamori, Japan"
  ]
 },
 "the-13th-10-03": {
  "heading": [
   "CHAPTER ONE —",
   "THE HIDDEN SYSTEM"
  ],
  "lead": [
   "Switzerland — February 2211"
  ]
 },
 "fuck-earth": {
  "front": [
   "FUCK...EARTH!"
  ],
  "heading": [
   "CHAPTER ONE",
   "ADAPTATION"
  ]
 },
 "return-to-the-first-age": {
  "front": [
   "RETURN TO THE FIRST AGE"
  ],
  "heading": [
   "CHAPTER 1 -",
   "EXHAUSTED"
  ]
 },
 "thareon": {
  "front": [
   "LATITUDE 91",
   "THAREON — VOLUME VII"
  ],
  "heading": [
   "CHAPTER ONE",
   "THE CITY THAT FELL NINETY-ONE CENTIMETRES"
  ]
 },
 "karveth": {
  "front": [
   "LATITUDE 91",
   "KARVETH"
  ],
  "heading": [
   "CHAPTER ONE",
   "THE EIGHTH BELL"
  ]
 },
 "the-universe-that-died-twice": {
  "front": [
   "PART ONE — THE SHIP IN THE DARK"
  ],
  "heading": [
   "CHAPTER ONE",
   "The Ninth Mass"
  ]
 },
 "le-code-de-letincelle": {
  "heading": [
   "CHAPITRE 1 —",
   "L’ÉTINCELLE"
  ],
  "lead": [
   "ALIN ALEX CALUGARU"
  ]
 },
 "zidarun-duat": {
  "heading": [
   "CHAPTER I",
   "THE SILENT INTERVAL"
  ],
  "lead": [
   "October 17, 2186"
  ]
 },
 "christmas-uninvited": {
  "heading": [
   "1 |",
   "A Bird in the Hand"
  ]
 },
 "moki-and-the-flower-on-the-hill": {
  "heading": [
   "Chapter 1:",
   "Too Small for Everything"
  ]
 }
};
let editorialFront=[],editorialLead=[];
function verifiedIntro(raw,slug){
 const spec=editorialIntros[slug];if(!spec)return null;
 const queue=raw.slice();
 for(const part of [...(spec.front||[]),...spec.heading,...(spec.lead||[])]){
  const words=part.split(/\s+/);let at=0;
  while(at<words.length){
   if(!queue.length)return null;
   const source=queue[0],tokens=[...source.matchAll(/\S+/g)],take=Math.min(tokens.length,words.length-at);
   if(!take||tokens.slice(0,take).some((token,i)=>token[0]!==words[at+i]))return null;
   at+=take;
   if(take===tokens.length)queue.shift();
   else queue[0]=source.slice(tokens[take].index);
  }
 }
 return {raw:queue,front:spec.front||[],headings:spec.heading,lead:spec.lead||[]};
}
function textParts(){
 let raw=(chapter?.pages||[]).filter(x=>typeof x==='string'&&x.trim()).flatMap(s=>s.split(/\n\s*\n/)).map(s=>s.trim()).filter(Boolean);
 headings=[];editorialFront=[];editorialLead=[];
 const verified=verifiedIntro(raw,selected?.slug);
 if(verified){raw=verified.raw;headings=verified.headings;editorialFront=verified.front;editorialLead=verified.lead;}
 else if(raw.length&&/^(CHAPTER|CHAPITRE|SECTION)\b/i.test(raw[0])&&raw[0].length<100){headings.push(raw.shift());if(raw.length&&raw[0].length<90&&(!/[.!?]$/.test(raw[0])||raw[0]===raw[0].toUpperCase()))headings.push(raw.shift());while(raw.length&&headings.length<3&&raw[0].length<35&&raw[0]===raw[0].toUpperCase()&&!/[.!?]$/.test(raw[0])){if(headings.length===1)headings.push(raw.shift());else headings[1]+=' '+raw.shift()}}
 // Some PDF excerpts contain wrapped lines; keep the original words while joining obvious continuations.
 paragraphs=[];
 for(const text of raw){
  const prior=paragraphs.at(-1),continuation=prior&&prior.length>35&&!/[.!?…:;”"’)]$/.test(prior)&&/^[a-zà-ÿ]/.test(text);
  if(continuation)paragraphs[paragraphs.length-1]=prior+' '+text;else paragraphs.push(text);
 }
}
function content(target,index,items){
 target.replaceChildren();const copy=el('div','sr-copy');target.append(copy);
 if(index===0&&root.dataset.moodOrigin)copy.append(moodMark());
 if(index===0&&headings.length){
  for(const line of editorialFront)copy.append(el('p','sr-chapter',line));
  copy.append(el('p','sr-chapter',headings[0]));
  if(selected.slug==='the-last-step-the-first-trace'&&editorialLead.length){
   copy.append(el('h1','sr-trace-title',headings[1]),el('p','sr-subtitle',headings[2]),el('p','sr-subhead',editorialLead[0]));
  }else{
   if(headings.length>1)copy.append(el('h1',null,headings.slice(1).join(' ')));
   for(const line of editorialLead)copy.append(el('p',null,line));
  }
 }
 for(const txt of items)copy.append(el('p',null,txt));
 return copy;
}
function makeBalanced(paras){
 // Divide a short authentic excerpt into nonempty reading leaves, preserving
 // every word, order and paragraph boundary. Prefer a nearby sentence break.
 const tokens=paras.flatMap(p=>p.split(/\s+/).filter(Boolean).map((word,i)=>({word,start:i===0}))),result=[];
 const count=Math.min(FREE_PAGE_LIMIT,tokens.length);
 let offset=0;
 for(let i=0;i<count;i++){
  const remaining=count-i,ideal=(tokens.length-offset)/remaining;
  const target=Math.round(ideal),lo=Math.max(1,Math.floor(ideal*.8)),hi=Math.min(tokens.length-offset-(remaining-1),Math.ceil(ideal*1.2));
  let length=remaining===1?tokens.length-offset:Math.max(1,Math.min(hi,target)),best=Infinity;
  if(remaining>1)for(let k=lo;k<=hi;k++){
   const boundary=tokens[offset+k]?.start,terminal=/[.!?…][”"’')\]]*$/.test(tokens[offset+k-1]?.word||'');
   if(!boundary&&!terminal)continue;
   const score=Math.abs(k-ideal)+(boundary?0:1.5);
   if(score<best){best=score;length=k}
  }
  const items=[];
  for(const item of tokens.slice(offset,offset+length)){
   if(item.start||!items.length)items.push(item.word);else items[items.length-1]+=' '+item.word;
  }
  if(items.length)result.push(items);offset+=length;
 }
 return result;
}
function paginate(){
 if(mode==='art'){pages=selected.illustrations.slice(0,ART_PAGE_LIMIT).map(src=>({src:imagePath(src),text:''}));return}
 if(chapter?.facsimile?.length){pages=chapter.facsimile.slice(0,FREE_PAGE_LIMIT).map((src,i)=>({src:imagePath(src),text:chapter.pages[i]||''}));return}
 if(chapter?.preserve_page_breaks){pages=chapter.pages.slice(0,FREE_PAGE_LIMIT).map(text=>({text,exact:true}));return}
 measure.style.setProperty('--font-size','clamp(17px,2.4vmin,22px)');const queue=paragraphs.slice(),all=[];
 for(let i=0;i<FREE_PAGE_LIMIT;i++){
  const current=[],c=content(measure,i,current),fits=()=>c.scrollHeight<=c.clientHeight+1;
  while(queue.length){const full=queue[0],p=el('p',null,full);c.append(p);
   if(fits()){current.push(full);queue.shift();continue}
   const words=full.split(/\s+/);let lo=0,hi=words.length;
   while(lo<hi){const m=Math.ceil((lo+hi)/2);p.textContent=words.slice(0,m).join(' ');if(fits())lo=m;else hi=m-1}
   if(lo<Math.min(7,words.length)&&current.length){p.remove();break}
   if(lo>0){let piece=words.slice(0,lo).join(' ');if(i===FREE_PAGE_LIMIT-1){const sentence=piece.match(/^(.*[.!?…][”"’)]*)/);if(sentence)piece=sentence[1]}current.push(piece);queue[0]=words.slice(lo).join(' ');if(!queue[0])queue.shift()}
   else if(!current.length){current.push(words[0]);queue[0]=words.slice(1).join(' ')}
   break
  }
  if(current.length)all.push(current);
 }
 pages=(all.length<FREE_PAGE_LIMIT?makeBalanced(paragraphs):all).map(items=>({items}));
 measure.replaceChildren();
}
function promo(target){
 target.replaceChildren();const p=el('div','sr-promo'),title=el('h1',null,t('Continue reading')),wrap=el('div','sr-cover-wrap'),im=el('img');
 im.src=base+'covers/'+selected.slug+'.webp';im.alt="Cover of "+selected.title+" by Alin Alex Călugăru"+(typeof selected.genre==="string"&&selected.genre.includes(" · ")?" — "+selected.genre.split(" · ").slice(1).join(" · "):"");wrap.append(im);
 const edition=el('p','sr-edition',selected.genre||selected.title),purchase=el('div','sr-purchase');
 const add=(url,label,cls='')=>{if(!url||!/^https:\/\//.test(url))return;const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.amazonOriginalEdition='';purchase.append(a)};
 const editions=(selected.editions?.length?selected.editions:[{url:selected.buy,format:''}]).filter(e=>e.url&&/^https:\/\//.test(e.url));
 const domains={us:'com',gb:'co.uk',ca:'ca',au:'com.au',ie:'ie',in:'in',sg:'sg',za:'co.za',be:'com.be',br:'com.br',eg:'eg',fr:'fr',de:'de',it:'it',jp:'co.jp',mx:'com.mx',nl:'nl',pl:'pl',sa:'sa',es:'es',se:'se',tr:'com.tr',ae:'ae'};
 let chosen='auto';try{chosen=sessionStorage.getItem('bnd-amazon-store')||'auto'}catch{}
 const lang=(navigator.language||'en').toLowerCase().split('-'),region=domains[lang[1]]?lang[1]:({fr:'fr',de:'de',es:'es',it:'it',ja:'jp',pt:'br',nl:'nl',pl:'pl',sv:'se',tr:'tr'}[lang[0]]||'us');
 const domain=domains[chosen==='auto'||(!domains[chosen]&&chosen!=='original')?region:chosen];
 const marketOf=e=>{try{return new URL(e.url).hostname.replace(/^www\./,'')}catch{return ''}};
 const isSearch=e=>{try{return new URL(e.url).pathname==='/s'||new URL(e.url).searchParams.has('k')}catch{return false}};
 const label=e=>t(isSearch(e)?'Find on Amazon':'Buy on Amazon')+(e.format?' · '+t(e.format):'');
 const matches=domain?editions.filter(e=>marketOf(e)==='amazon.'+domain):editions;
 // A verified edition is preferred within its actual marketplace. Otherwise
 // search the visitor's chosen marketplace; never assume cross-store ASIN availability.
 if(matches.length){matches.forEach((e,i)=>add(e.url,label(e),i===0?'sr-primary':''))}
 else if(domain&&editions.length){add('https://www.amazon.'+domain+'/s?k='+encodeURIComponent(selected.title+' Alin Alex Calugaru'),t('Find on Amazon')+'.'+domain,'sr-primary')}
 if(selected.google_play)add(selected.google_play,t('eBook on Google Play'));
 if(domain)for(const e of editions.filter(e=>!matches.includes(e))){
  const market=marketOf(e),original=window.BNDRefinement?.t('Original edition')||'Original edition';
  const suffix=(market.startsWith('amazon.')?' · Amazon.'+market.slice(7):'')+(e.format?' · '+t(e.format):'');
  add(e.url,original+suffix);
 }
 if(selected?.slug&&/^[a-z0-9-]+$/.test(selected.slug)){
  const reviewLink=el('a','sr-local',t('Reader reviews'));reviewLink.href='/books/'+selected.slug+'/#reader-reviews';reviewLink.target='_blank';reviewLink.rel='noopener noreferrer';reviewLink.setAttribute('aria-label',t('Reader reviews')+' — '+selected.title);purchase.append(reviewLink);
 }
 p.append(title,wrap,edition,purchase);window.BNDRefinement?.renderRelated(p,selected,slug=>transitionReader(slug,true));target.append(p)
}
// A larger type setting can turn a leaf into a keyboard-scrollable region.
function makeScrollable(copy){
 if(copy.scrollHeight<=copy.clientHeight+1)return;
 copy.style.overflowY='auto';copy.tabIndex=0;
 copy.setAttribute('role','region');copy.setAttribute('aria-labelledby','ir-title sr-counter');
}
// Decode only the requested illustrated page before exposing the direct reader.
async function prepareIllustration(src){
 const image=new Image();image.decoding='async';image.fetchPriority='high';image.src=imagePath(src);
 const decoded=image.decode().then(()=>true,()=>false);
 let timeout;
 const ready=await Promise.race([decoded,new Promise(done=>{timeout=setTimeout(()=>done(false),1600)})]);
 clearTimeout(timeout);
 return {image,ready,decoded};
}
function render(target,n,prepared){
 if(n>=pages.length){promo(target);return}
 const p=pages[n];if(p.src){
  const first=prepared?.image.getAttribute('src')===p.src;
  // The turning sheet already holds this image. Reuse it on commit.
  if(!first&&target.querySelector('.sr-picture img')?.getAttribute('src')===p.src)return;
  if(first&&!prepared.ready&&p.text){
   // Slow or unavailable illustrations retain the book's original page text.
   const copy=content(target,n,[p.text]);makeScrollable(copy);
   prepared.decoded.then(ok=>{
    if(ok&&root.open&&!busy&&copy.parentNode===target){
     retainFocus();prepared.ready=true;render(target,n,prepared);cached=null;
    }
   });
   return;
  }
  target.replaceChildren();const picture=el('div','sr-picture'),img=first?prepared.image:el('img');if(!first)img.src=p.src;img.alt=p.text||selected.title+' — '+t('Illustrations')+' '+(n+1);picture.append(img);target.append(picture);img.addEventListener('load',()=>{if(!busy&&target===sheet)cached=null},{once:true});img.addEventListener('error',()=>{if(p.text&&img.isConnected){makeScrollable(content(target,n,[p.text]));cached=null}},{once:true});return}
 if(p.exact){target.replaceChildren();const copy=el('div','sr-copy sr-preserved'),para=el('p',null,p.text);copy.append(para);target.append(copy);let fs=parseFloat(getComputedStyle(copy).fontSize);while(!zoom&&copy.scrollHeight>copy.clientHeight+1&&fs>15){fs-=.5;copy.style.fontSize=fs+'px'}if(copy.scrollHeight>copy.clientHeight+1)copy.style.justifyContent='flex-start';makeScrollable(copy);return}
 makeScrollable(content(target,n,p.items));
}
// Resolve against the visible volume, including direct links and history restores.
const trailerButton=$('sr-trailer');
function syncTrailerButton(){
 const api=window.BNDBookTrailer;
 trailerButton.hidden=!(api?.watch && selected && api.has(selected.slug));
 if(trailerButton.hidden)return;
 const label=t('Watch trailer');
 trailerButton.querySelector('span').textContent=label;
 trailerButton.title=label;
 trailerButton.setAttribute('aria-label',label+' — '+selected.title);
}
let trailerVisit=null;
trailerButton.onclick=async()=>{
 if(!reading||busy||!root.open||trailerButton.hidden||!selected||trailerVisit)return;
 const offset=sheet.querySelector('.sr-copy')?.scrollTop,ticket=gen,position=page,view=mode;
 const visit=trailerVisit={resize:!!resizeTimer};
 clearTimeout(resizeTimer);resizeTimer=0;
 let returned;
 try{returned=await window.BNDBookTrailer.watch(selected.slug,trailerButton)}
 finally{trailerVisit=null}
 if(!returned||!root.open||ticket!==gen||position!==page||mode!==view)return;
 // Lay out the page once at the final orientation, before restoring its offset.
 if(visit.resize)resizeReader();
 const current=sheet.querySelector('.sr-copy');
 if(current&&offset!=null)current.scrollTop=offset;
};
function controls(){
 // Give the illustrated opening its emblem in the margin without shrinking the artwork.
 const label=$('sr-series-label'),mark=label.querySelector('.sr-mood-mark');
 if(root.dataset.moodOrigin&&chapter?.facsimile?.length&&mode==='chapter'&&page===0){
  if(!mark)label.prepend(moodMark());
 }else mark?.remove();
 const end=pages.length,active=document.activeElement;
 // Move focus before native disabled removes it from the dialog.
 const boundary=(active===prev&&page===0)||(active===next&&page>=end);
 const disabling=busy&&[trailerButton,font,themeBtn,focusBtn,modeBtn].includes(active);
 if(root.open&&reading&&(boundary||disabling))book.focus({preventScroll:true});
 prev.disabled=page===0;next.disabled=page>=end;
 for(const button of [prev,next]){
  if(busy)button.setAttribute('aria-disabled','true');else button.removeAttribute('aria-disabled');
 }
 trailerButton.disabled=busy;
 font.disabled=busy;themeBtn.disabled=busy;font.hidden=mode==='art'||!!chapter?.facsimile?.length;focusBtn.disabled=busy;modeBtn.disabled=busy;modeBtn.hidden=!selected?.illustrations?.length||!chapter;modeBtn.textContent=mode==='chapter'?t('Art'):t('Read');modeBtn.setAttribute('aria-label',modeBtn.textContent+' — '+t(mode==='chapter'?'Illustrations':'Read chapter'));
 // The edition panel follows the last page and is not part of the free excerpt.
 const atEnd=page>=end,position=atEnd?t('Continue reading'):(page+1)+' / '+end;
 counter.textContent=position;
 counter.setAttribute('aria-label',atEnd?position:t(mode==='art'?'Illustrations':'Page')+' '+position);
 bar.style.width=(atEnd?100:(page+1)/end*100)+'%';
}
// Keep independent bookmarks for the chapter and illustrations. Only numeric
// positions go into history. The current book's leaves stay in memory.
let modePositions={},modeLeaves={};
const scrollRegion=()=>sheet.querySelector('.sr-copy,.sr-promo');
function restoreScroll(top){
 const region=scrollRegion();
 if(region&&Number.isFinite(top))region.scrollTop=top;
}
function switchMode(which){
 if(busy||which===mode)return;
 modePositions[mode]={page,top:scrollRegion()?.scrollTop||0};
 modeLeaves[mode]=pages;
 mode=which;root.dataset.readerMode=which;
 if(modeLeaves[mode])pages=modeLeaves[mode];else paginate();
 const saved=modePositions[mode];
 page=Number.isSafeInteger(saved?.page)?Math.max(0,Math.min(saved.page,pages.length)):0;
 draw();restoreScroll(saved?.top);book.focus({preventScroll:true});
}
// A scrolled leaf no longer matches the previously painted page-turn texture.
sheet.addEventListener('scroll',()=>{cached=null},true);
function soundLabel(){const on=!!window.BNDGardenAudio?.enabled;sound.hidden=!window.BNDGardenAudio;sound.setAttribute('aria-pressed',String(on));sound.setAttribute('aria-label',window.BNDSoundPreference.name);sound.title=t(on?'Sound off':'Sound on')}
sound.onclick=()=>window.BNDGardenAudio?.toggle();
window.addEventListener('bnd:garden-playback',soundLabel);
  // Physical paper uses exactly the V6 cylindrical mesh and shadow renderer.
  // The face is rasterized from the real typeset DOM, not a generic page image.
  const rect=()=>{const r=book.getBoundingClientRect();return {W:r.width,H:r.height,w:r.width,h:r.height}};
  const density=()=>Math.min((navigator.deviceMemory||4)<=4?1.5:2,window.devicePixelRatio||1);
  function paintPaper(c,w,h){
    if(root.hasAttribute('data-live-reading')){paintLiveLeaf(c,w,h);return}
    const theme=root.dataset.readerTheme;
    if(root.dataset.readingPalette){
      // These two washes use the same positions and radii as the mood shelf.
      const css=getComputedStyle(root);
      c.fillStyle=css.getPropertyValue('--mp-paper').trim()||'#f8efd9';c.fillRect(0,0,w,h);
      const glow=css.getPropertyValue('--mp-glow').trim();
      if(glow)for(const [x,y,r] of [[1.1,1,.45],[-.15,.44,.54]]){
        c.save();c.translate(x*w,y*h);
        c.scale(Math.max(x,1-x)*w*Math.SQRT2,Math.max(y,1-y)*h*Math.SQRT2);
        const g=c.createRadialGradient(0,0,0,0,0,r);
        g.addColorStop(0,glow);g.addColorStop(1,glow+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      return;
    }
    c.fillStyle=theme==='night'?'#181c24':theme==='sepia'?'#eee0c2':'#f8efd9';c.fillRect(0,0,w,h);if(theme!=='paper')return;
    c.save();c.translate(w*.60,h*.05);c.scale(w*.76,h*.80);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(255,248,234,.80)');g.addColorStop(1,'rgba(255,248,234,0)');c.fillStyle=g;c.fillRect(-2,-2,4,4);c.restore();
    const edge=c.createLinearGradient(0,0,w,0);edge.addColorStop(0,'rgba(179,149,89,.14)');edge.addColorStop(Math.min(.2,11/w),'transparent');edge.addColorStop(Math.max(.8,1-13/w),'transparent');edge.addColorStop(1,'rgba(179,149,89,.065)');c.fillStyle=edge;c.fillRect(0,0,w,h);
  }
  function texture(blank=false){
    const r=rect(),dpr=density(),canvas=document.createElement('canvas');canvas.width=Math.round(r.w*dpr);canvas.height=Math.round(r.h*dpr);
    const c=canvas.getContext('2d');c.scale(dpr,dpr);paintPaper(c,r.w,r.h);if(blank)return canvas;
    const origin=sheet.getBoundingClientRect();
    const clip=(x)=>({x:x.left-origin.left,y:x.top-origin.top,w:x.width,h:x.height});
    const rounded=(b,radius)=>{c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,radius)};
    c.save();c.beginPath();c.rect(0,0,r.w,r.h);c.clip();
    const mark=sheet.querySelector('.sr-mood-mark');
    if(mark&&typeof Path2D==='function'){
      const b=clip(mark.getBoundingClientRect());
      c.save();c.translate(b.x,b.y);c.scale(b.w/48,b.h/26);
      c.strokeStyle=getComputedStyle(mark).color;c.lineWidth=1.25;c.lineCap='round';c.lineJoin='round';
      c.stroke(new Path2D(mark.firstChild.getAttribute('d')));c.restore();
    }
    for(const a of sheet.querySelectorAll('.sr-purchase a')){
      const s=getComputedStyle(a),b=clip(a.getBoundingClientRect());
      rounded(b,parseFloat(s.borderRadius)||0);c.fillStyle=s.backgroundColor;c.fill();
      if(parseFloat(s.borderTopWidth)>0){c.strokeStyle=s.borderTopColor;c.lineWidth=parseFloat(s.borderTopWidth);c.stroke();}
    }
    for(const img of sheet.querySelectorAll('img')){
      if(!img.complete||!img.naturalWidth)continue;const b=clip(img.getBoundingClientRect());
      c.save();c.shadowColor='#3e2d1750';c.shadowBlur=15;c.shadowOffsetX=4;c.shadowOffsetY=8;c.drawImage(img,b.x,b.y,b.w,b.h);c.restore();
    }
    for(const element of sheet.querySelectorAll('.sr-copy p,.sr-copy h1,.sr-promo h1,.sr-promo .sr-edition,.sr-purchase a')){
      const style=getComputedStyle(element);c.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      c.fillStyle=style.color;c.textBaseline='alphabetic';if('letterSpacing' in c)c.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
      const nodes=Array.from(element.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE);
      for(const node of nodes){
        const text=node.textContent,range=document.createRange(),lines=[];let line=null;
        for(const word of text.matchAll(/\S+/g)){
          range.setStart(node,word.index);range.setEnd(node,word.index+word[0].length);const b=range.getBoundingClientRect();
          if(!b.width)continue;const y=b.top;
          if(!line||Math.abs(y-line.top)>2){line={top:y,from:word.index,to:word.index+word[0].length};lines.push(line)}else line.to=word.index+word[0].length;
        }
        for(const l of lines){range.setStart(node,l.from);range.setEnd(node,l.to);const b=clip(range.getBoundingClientRect()),sample=text.slice(l.from,l.to);const metrics=c.measureText(sample);
          const ascent=metrics.fontBoundingBoxAscent||parseFloat(style.fontSize)*.8,descent=metrics.fontBoundingBoxDescent||parseFloat(style.fontSize)*.2;
          c.fillText(sample,b.x,b.y+(b.h-ascent-descent)/2+ascent);
          if(style.textDecorationLine.includes('underline')){c.strokeStyle=style.color;c.lineWidth=.8;c.beginPath();c.moveTo(b.x,b.y+b.h+1);c.lineTo(b.x+b.w,b.y+b.h+1);c.stroke()}
        }
      }
    }
    c.restore();return canvas;
  }
  // Keep the focus inside the modal when an active scroll region is replaced.
  function retainFocus(){
    if(sheet.contains(document.activeElement))book.focus({preventScroll:true});
  }
  function draw(prepared){
    retainFocus();render(sheet,page,prepared);controls();cached=null;remember();
    const current=page,job=++textureJob;
    if(!reduced.matches)requestAnimationFrame(()=>{if(job===textureJob&&root.open&&!busy&&current===page&&book.clientWidth>0)cached=texture()});
    // Only the following illustrated leaf is decoded, never the entire book.
    if(reading&&pages[page+1]?.src&&!slow()){const img=new Image();img.decoding='async';img.src=pages[page+1].src;}
  }
  function drawCurl(){
    if(!motion)return;const r=motion.r,d=density(),W=Math.round(r.W*d),H=Math.round(r.H*d);
    if(curl.width!==W||curl.height!==H){curl.width=W;curl.height=H}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,r.W,r.H);
    // Put the spine at the visible screen edge. The folded verso travels
    // out of view, while the actual next single page is uncovered below.
    const geometry={...r,x:motion.dir===1?-r.w:0,y:0};
    book.dataset.paperRenderer=BookPaper.draw(ctx,motion.front,motion.back,motion,geometry,motion.dir);
    if(motion.p>0&&motion.p<1)book.dataset.paperEngine=book.dataset.paperRenderer;
  }
  function prepareTurn(dir,grip=.86,automatic=false){
    if(busy||page+dir<0||page+dir>pages.length)return false;
    const r=rect();if(r.w<10||r.h<10)return false;
    // Capture the current page before replacing the underlying DOM.
    const front=(root.hasAttribute('data-live-reading')||sheet.querySelector("img")?texture():cached)||texture(),back=texture(true);
    motion={dir,grip,p:0,dy:0,automatic,r,front,back,top:scrollRegion()?.scrollTop};
    busy=true;curl.hidden=false;book.classList.add('sr-turning');drawCurl();
    retainFocus();sheet.inert=true;render(sheet,page+dir);controls();return true;
  }
  function finishTurn(dir,commit,progress=0){
    if(!motion)return;cancelAnimationFrame(raf);
    const state=motion,from=state.p,fromY=state.dy,end=commit?1:0,start=performance.now();
    const duration=reduced.matches?0:Math.max(170,Math.round(Math.abs(end-from)*850));
    function tick(now){
      if(motion!==state)return;
      const k=duration?Math.min(1,(now-start)/duration):1,ease=BookPaper.ease(k);
      state.p=from+(end-from)*ease;state.dy=state.automatic?-state.r.h*.20*Math.sin(Math.PI*state.p):fromY*(1-ease);
      drawCurl();
      if(k<1){raf=requestAnimationFrame(tick);return}
      if(commit)page+=dir;motion=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning');draw();
      if(!commit)restoreScroll(state.top);
    }
    if(duration)raf=requestAnimationFrame(tick);else tick(start);
  }
  function turn(dir){if(reduced.matches){if(!busy&&page+dir>=0&&page+dir<=pages.length){page+=dir;draw()}return}if(prepareTurn(dir,.86,true))finishTurn(dir,true,0)}
  book.addEventListener('pointerdown',e=>{if(!reading||busy||e.target.closest('a,button')||e.isPrimary===false||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dir:0,last:0,t:performance.now()};});
  // A native image or selection drag must not cancel an in-progress page turn.
  book.addEventListener('dragstart',e=>{if(gesture)e.preventDefault()});
  book.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.dir){
      if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
      if(Math.abs(dx)<15||Math.abs(dx)<Math.abs(dy)*1.3)return;
      const dir=dx<0?1:-1,grip=(gesture.y-book.getBoundingClientRect().top)/book.clientHeight;
      // Reduced motion still allows cancellation before the finger lifts.
      gesture.instant=reduced.matches;
      if(gesture.instant)book.classList.add('sr-turning');
      if(!gesture.instant&&!prepareTurn(dir,grip)){gesture=null;return}
      gesture.dir=dir;
      try{book.setPointerCapture(e.pointerId)}catch{}
    }
    const progress=Math.max(0,Math.min(.999,(-dx*gesture.dir)/(Math.max(1,book.clientWidth)*2)));
    gesture.last=progress;if(motion){motion.p=progress;motion.dy=dy;drawCurl()}
  });
  const endGesture=(e,cancel=false)=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const g=gesture;gesture=null;if(!g.dir)return;
    const distance=(g.x-e.clientX)*g.dir;
    const horizontal=distance>Math.abs(e.clientY-g.y)*1.3;
    const quick=performance.now()-g.t<420&&distance>35;
    const commit=!cancel&&horizontal&&(quick||distance>Math.min(96,book.clientWidth*.32));
    if(g.instant){book.classList.remove('sr-turning');if(commit)turn(g.dir)}
    else finishTurn(g.dir,commit,g.last);
  };
  book.addEventListener('pointerup',e=>endGesture(e));book.addEventListener('pointercancel',e=>endGesture(e,true));
  // Ignore implicit capture transferred from a paragraph or illustration.
  book.addEventListener('lostpointercapture',e=>{if(e.target===book)endGesture(e,true)});

function setupInk(){
 const raw=chapter?.pages||[],pieces=raw.flatMap(x=>String(x).split(/\n\s*\n/)).filter(Boolean);
 leafL.replaceChildren();leafR.replaceChildren();
 const h=el('strong',null,selected.title);leafL.append(h);
 for(const p of pieces.slice(0,4))leafL.append(el('p',null,p));
 for(const p of pieces.slice(4,9))leafR.append(el('p',null,p));
}
function renderTrack(time){if(!root.open||reading)return;if(started&&time>=OPEN_AT){enterReading();return}window.GardenBookTrack.render(movie,jacket,[leafL,leafR],time)}
function enterReading(){if(!root.open||reading)return;reading=true;clearTimeout(timer);timer=0;film.pause();opening.hidden=true;reader.inert=false;reader.removeAttribute('aria-hidden');root.dataset.readerMode=mode;syncLiveReading();remember();book.focus({preventScroll:true})}
function armTimeout(){if(!timer&&root.open&&!reading&&!document.hidden)timer=setTimeout(enterReading,6500)}
for(const ev of ['waiting','stalled'])film.addEventListener(ev,armTimeout);
film.addEventListener('playing',()=>{if(!root.open||reading||document.hidden){film.pause();return}movie.classList.add('sr-playing');clearTimeout(timer);timer=0});
window.SurfaceTrack.follow(film,renderTrack);
film.addEventListener('timeupdate',()=>{if(started&&film.currentTime>=OPEN_AT)enterReading()});
film.addEventListener('ended',enterReading);film.addEventListener('error',enterReading);
async function open(slug,trigger,forceDirect=false,historyKind='new'){
 if(root.open||!(/^[a-z0-9-]+$/.test(slug)))return;const id=++gen;
 const chapterRequest=readChapter(slug).catch(()=>null);
 let list;try{list=await readCatalog()}catch{if(id===gen)fallbackBook(slug);return}if(id!==gen)return;
 selected=list.find(b=>b.slug===slug);if(!selected){fallbackBook(slug);return}updateSeries(list);
 lastFocus=trigger;chapter=await chapterRequest;
 if(id!==gen)return;if(!chapter&&!selected.illustrations?.length){fallbackBook(slug);return}
 coverImg.src=base+'covers/'+slug+'.webp';coverImg.alt="Cover of "+selected.title+" by Alin Alex Călugăru"+(typeof selected.genre==="string"&&selected.genre.includes(" · ")?" — "+selected.genre.split(" · ").slice(1).join(" · "):"");
 const restored=historyKind==='restore'?readerState():null,saved=bookmarks[slug],resume=saved?.mode!=='art'&&Number.isInteger(saved?.page)&&saved.page>0;
 // The common book-opening film is portrait-only. Desktops enter the reader directly.
 const nativeDesktop=matchMedia('(min-width:540px) and (min-aspect-ratio:6/5)').matches;
 const direct=nativeDesktop||forceDirect||resume||trigger?.classList.contains('bnd-read-choice')||new URLSearchParams(location.search).get('skiptrailer')==='1'||reduced.matches||slow();
 let illustration;
 if(direct&&chapter?.facsimile?.length&&restored?.bndReaderMode!=='art'){
  const index=Number.isSafeInteger(restored?.bndReaderPage)?restored.bndReaderPage:resume?saved.page:0;
  if(chapter.facsimile[index]&&typeof Image.prototype.decode==='function'){
   illustration=await prepareIllustration(chapter.facsimile[index]);
   if(id!==gen)return;
  }
 }
 const coverReady=direct?false:await Promise.race([coverImg.decode().then(()=>true).catch(()=>false),new Promise(res=>setTimeout(()=>res(false),650))]);
 if(id!==gen)return;
 if(historyKind==='new'&&trigger?.matches('.bnd-mood-book,.bnd-mood-quote-open,.bnd-mood-featured')&&
    (!trigger.isConnected||!trigger.closest('#bnd-mood-dialog[open]')))return;
 window.BNDAssets?.hydrate(root);page=0;busy=false;reading=false;started=false;
 modeLeaves={};modePositions={...restored?.bndReaderPositions};
 if(resume&&!modePositions.chapter)modePositions.chapter={page:saved.page,top:0};
 mode=restored?.bndReaderMode==='art'&&selected.illustrations?.length?'art':chapter?'chapter':'art';textParts();zoom=preferences.zoom;setFocus(false,false);font.setAttribute('aria-pressed',String(zoom));
 root.style.setProperty('--font-size',zoom?'clamp(20px,2.9vmin,25px)':'clamp(17px,2.4vmin,22px)');root.dataset.readerMode='opening';$('ir-title').textContent=selected.title;$('sr-opening-title').textContent=selected.title;syncTrailerButton();
 sheet.lang=slug==='le-code-de-letincelle'?'fr':'en';setMoodOrigin(historyKind==='new'?trigger?.closest?.('#bnd-mood-dialog[open]')?.dataset.theme:readerState()?.bndMoodOrigin?.theme);applyTheme();$('sr-opening-back').textContent=t('Books');$('sr-skip').textContent=t('Skip opening');prev.textContent=t('Previous');next.textContent=t('Next');soundLabel();
 opening.hidden=false;reader.hidden=false;reader.inert=true;reader.setAttribute('aria-hidden','true');movie.classList.remove('sr-playing');film.pause();film.currentTime=0;film.playbackRate=1.28;
 readerHash=location.hash;root.showModal();enterHistory(slug,historyKind);paginate();if(restored&&Number.isSafeInteger(restored.bndReaderPage))page=Math.max(0,Math.min(restored.bndReaderPage,pages.length));else if(resume&&mode!=='art')page=Math.min(saved.page,Math.max(0,pages.length-1));draw(illustration);if(!direct&&coverReady){setupInk();renderTrack(0)}window.dispatchEvent(new Event('reader-open'));$('sr-opening-back').focus({preventScroll:true});
 if(direct||!coverReady||!chapter){enterReading();return}
 started=true;film.play().catch(enterReading);armTimeout()
}
window.openPhysicalReader=async function(slug,trigger){
 if(root.open||historyClosing||window.BNDReaderOpening)return;window.BNDReaderOpening=true;
 const ticket=gen;readCatalog().catch(()=>{});
 try{const proceed=!window.BNDBookTrailer||await window.BNDBookTrailer.beforeOpen(slug);if(proceed&&ticket===gen)await open(slug,trigger)}finally{window.BNDReaderOpening=false}
};
// Both series navigation and editorial recommendations belong to the same
// reader session. Block competing opens while data or the trailer loads.
async function transitionReader(slug,withTrailer=false){
 if(!root.open||busy||historyClosing||window.BNDReaderOpening||!selected||slug===selected.slug||!(/^[a-z0-9-]+$/.test(slug)))return;
 const origin=lastFocus,previous=selected.slug;
 window.BNDReaderOpening=true;remember();closeReader(true);const ticket=gen;
 try{
  const proceed=!withTrailer||!window.BNDBookTrailer||await window.BNDBookTrailer.beforeOpen(slug);
  if(ticket!==gen)return;
  if(proceed)await open(slug,origin,!withTrailer,'series');
  else await open(previous,origin,true,'restore');
 }finally{window.BNDReaderOpening=false}
}
function restoreOriginFocus(target,hash){
 const ticket=gen;setTimeout(()=>{
  if(ticket!==gen||root.open||location.hash!==hash||!target?.isConnected||target.closest('[inert],[hidden]')||!target.getClientRects().length)return;
  if(document.activeElement===document.body||document.activeElement===document.documentElement)target.focus({preventScroll:true});
 },0);
}
function cleanUp(keepHistory=false,fromNavigation=false){if(paletteDialog.open)paletteDialog.close();++gen;clearTimeout(timer);timer=0;cancelAnimationFrame(raf);motion=null;gesture=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning');film.pause();started=false;reading=false;stopLiveReading();window.dispatchEvent(new Event('reader-close'));if(!fromNavigation||!readerState())lastFocus?.focus?.({preventScroll:true});
 if(!keepHistory&&!fromNavigation){
  const state=readerState(),depth=state?.bndReaderDepth;
  if(Number.isSafeInteger(depth)&&depth>0){historyClosing=true;history.go(-depth)}
  else if(state||new URLSearchParams(location.search).has('read'))history.replaceState(withoutReader(history.state),'',baseReaderURL());
 }
}
function closeReader(keepHistory=false,fromNavigation=false){if(root.open){++handledCloses;root.close();cleanUp(keepHistory===true,fromNavigation)}}
root.addEventListener('close',()=>{if(handledCloses){--handledCloses;return}if(!root.open)cleanUp()});
root.addEventListener('cancel',e=>{e.preventDefault();closeReader()});$('sr-replay').onclick=closeReader;$('sr-opening-back').onclick=closeReader;$('sr-skip').onclick=enterReading;
prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);modeBtn.onclick=()=>switchMode(mode==='chapter'?'art':'chapter');
font.onclick=()=>{if(busy)return;
 const copy=sheet.querySelector('.sr-copy'),fraction=copy?copy.scrollTop/Math.max(1,copy.scrollHeight-copy.clientHeight):0;
 zoom=!zoom;root.style.setProperty('--font-size',zoom?'clamp(20px,2.9vmin,25px)':'clamp(17px,2.4vmin,22px)');font.setAttribute('aria-pressed',String(zoom));preferences.zoom=zoom;savePreferences();page=Math.min(page,pages.length);draw();
 const resized=sheet.querySelector('.sr-copy');
 if(resized&&fraction)resized.scrollTop=fraction*(resized.scrollHeight-resized.clientHeight);
};
root.addEventListener('keydown',e=>{
 if(trailerVisit||document.querySelector('#bnd-book-trailer[open]')||
    e.target.closest('audio,video,input,textarea,select,[role="slider"]')||e.target.isContentEditable)return;
 if(e.key==='Escape'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&root.open){e.preventDefault();e.stopPropagation();closeReader();return}if(!reading||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();turn(e.key==='ArrowRight'?1:-1)}});
window.addEventListener('resize',()=>{
 clearTimeout(resizeTimer);
 if(trailerVisit){trailerVisit.resize=true;return}
 resizeTimer=setTimeout(resizeReader,100);
});
function resizeReader(){
 resizeTimer=0;
 if(!root.open)return;
 // Orientation, fullscreen and mobile toolbar changes must never move words
 // between pages while reading. Reflow the existing leaf and allow scrolling.
 const offset=motion?motion.top:scrollRegion()?.scrollTop;
 if(busy){cancelAnimationFrame(raf);motion=null;gesture=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning')}
 draw();
 if(reading)restoreScroll(offset);
 if(!reading)renderTrack(film.currentTime)
}
document.addEventListener('visibilitychange',()=>{if(!root.open||reading)return;if(document.hidden){clearTimeout(timer);timer=0;film.pause()}else if(started){armTimeout();film.play().catch(enterReading)}});
reduced.addEventListener?.('change',()=>{if(root.open&&!reading&&reduced.matches)enterReading()});
window.addEventListener('v6:language-ready',()=>{refreshBookmarks();if(!root.open||busy)return;syncTrailerButton();setMoodOrigin(root.dataset.moodOrigin);applyTheme();setFocus(focused,false);readCatalog().then(updateSeries).catch(()=>{});prev.textContent=t('Previous');next.textContent=t('Next');soundLabel();draw()});
function cancelOnNavigation(event){
 const target=readerState();
 if(event.type==='hashchange'&&target)return; // popstate owns managed reader entries
 historyClosing=false;
 const origin=lastFocus?.isConnected?lastFocus:null;
 const originHash=readerHash;
 // A new history entry can represent the same slug and page. Always cancel
 // pending turns and requests before restoring it, rather than guessing equality.
 if(root.open)closeReader(true,true);else ++gen;
 if(event.type==='popstate'&&target)open(target.bndReader,origin,true,'restore');
 else if(!target)restoreOriginFocus(origin,originHash);
}
window.addEventListener('hashchange',cancelOnNavigation);window.addEventListener('popstate',cancelOnNavigation);
const requestedBook=new URLSearchParams(location.search).get('read'),restoredReader=readerState();if(restoredReader&&(!requestedBook||restoredReader.bndReader===requestedBook))open(restoredReader.bndReader,null,true,'restore');else if(requestedBook&&/^[a-z0-9-]+$/.test(requestedBook))window.openPhysicalReader(requestedBook,null);
window.addEventListener('pagehide',()=>film.pause());
document.addEventListener('click',e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const link=e.target.closest('#published-book-title-link,#books-results a[data-reader-slug],#about a[href*="/books/"]');if(!link||root.open||e.defaultPrevented)return;const slug=link.dataset.readerSlug||new URL(link.href).pathname.split('/').filter(Boolean).pop();if(!slug)return;e.preventDefault();e.stopPropagation();window.openPhysicalReader(slug,link)});
})();
