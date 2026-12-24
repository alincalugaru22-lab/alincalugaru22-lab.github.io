(()=>{
'use strict';
const root=document.createElement('dialog');root.id='individual-reader';root.dataset.v6Single='';root.setAttribute('aria-labelledby','ir-title');
root.innerHTML=`<section id="sr-opening" aria-label="Opening book"><div class="sr-opening-surround"></div>
<div id="sr-movie" class="sr-movie"><img id="sr-plate" data-src="/published/garden-closed-v51.webp" alt=""><video id="sr-film" data-poster="/published/garden-closed-v51.webp" muted playsinline preload="none" aria-hidden="true"><source src="/published/garden-opening-v51.mp4" type="video/mp4"></video><div id="sr-jacket" class="sr-jacket"><img alt=""></div><div class="sr-ink sr-ink-left" aria-hidden="true"></div><div class="sr-ink sr-ink-right" aria-hidden="true"></div></div>
<header class="sr-opening-heading"><strong id="sr-opening-title"></strong></header><button type="button" class="sr-opening-back" id="sr-opening-back">Books</button><div class="sr-opening-actions"><button type="button" id="sr-skip">Skip opening</button></div></section>
<section id="sr-reader" hidden aria-label="Reading preview"><header class="sr-reading-header"><button type="button" id="sr-replay">Books</button><h2 id="ir-title"></h2><div class="sr-tools"><button id="sr-mode" type="button" hidden>Art</button><button id="sr-focus" type="button" aria-pressed="false" aria-label="Focus reading" title="Focus reading">◫</button><button id="sr-font" type="button" aria-label="Change text size">Aa</button><button id="sr-sound" type="button" aria-label="Sound on">♫</button></div></header>
<nav id="sr-series" class="sr-series" aria-label="Series navigation" hidden><div id="sr-series-label" class="sr-series-label"></div><div class="sr-series-links"><button type="button" id="sr-volume-prev">Previous volume</button><a id="sr-series-all">Entire series</a><button type="button" id="sr-volume-next">Next volume</button></div></nav>
<div id="sr-book" class="sr-book" role="group" aria-label="Swipe left or right to turn pages" tabindex="0"><article id="sr-sheet" class="sr-sheet"></article><canvas id="sr-curl" class="sr-curl" aria-hidden="true" hidden></canvas><div id="sr-measure" class="sr-sheet sr-measure" aria-hidden="true"></div></div>
<nav class="sr-navigation" aria-label="Page navigation"><button id="sr-prev" type="button">Previous</button><div class="sr-page-meter"><span id="sr-counter" role="status" aria-live="polite"></span><div class="sr-progress" aria-hidden="true"><i id="sr-progressBar"></i></div></div><button id="sr-next" type="button">Next</button></nav></section>`;
document.body.append(root);
const $=id=>root.querySelector('#'+id);
const opening=$('sr-opening'),movie=$('sr-movie'),film=$('sr-film'),jacket=$('sr-jacket'),leafL=root.querySelector('.sr-ink-left'),leafR=root.querySelector('.sr-ink-right'),reader=$('sr-reader'),book=$('sr-book'),sheet=$('sr-sheet'),measure=$('sr-measure'),curl=$('sr-curl'),prev=$('sr-prev'),next=$('sr-next'),font=$('sr-font'),counter=$('sr-counter'),bar=$('sr-progressBar'),modeBtn=$('sr-mode'),sound=$('sr-sound'),coverImg=jacket.querySelector('img');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),slow=()=>navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'');
const OPEN_AT=4.5,ctx=curl.getContext('2d',{alpha:true}),base='/published/';
const t=s=>window.V6I18n?.t(s)||s;
const jsonPreview=(u,valid)=>window.BNDPreviewData?window.BNDPreviewData.json(u,valid):fetch(u).then(r=>{if(!r.ok)throw Error('Preview unavailable');return r.json()}).then(v=>{if(!valid(v))throw Error('Invalid preview');return v});
const bookmarkKey='bnd-reading-position-v1';
let bookmarks={};try{const saved=JSON.parse(localStorage.getItem(bookmarkKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))bookmarks=saved}catch{}
const focusBtn=$('sr-focus');let focused=false,textureJob=0;
function refreshBookmarks(){
 for(const link of document.querySelectorAll('.bnd-read-choice[data-reader-slug]')){
  const saved=bookmarks[link.dataset.readerSlug],resume=Number.isInteger(saved?.page)&&saved.page>0;
  link.textContent=t(resume?'Resume reading':'Read sample');
  if(resume)link.setAttribute('aria-label',t('Resume reading')+' · '+t('Page')+' '+(saved.page+1));
  else link.removeAttribute('aria-label');
 }
}
function remember(){
 if(!selected||!reading)return;
 bookmarks[selected.slug]={page,mode};
 try{localStorage.setItem(bookmarkKey,JSON.stringify(bookmarks))}catch{}
 refreshBookmarks();
}
function setFocus(on,relayout=true){
 focused=on;root.toggleAttribute('data-reading-focus',on);
 focusBtn.setAttribute('aria-pressed',String(on));focusBtn.setAttribute('aria-label',t(on?'Exit focus reading':'Focus reading'));focusBtn.title=t(on?'Exit focus reading':'Focus reading');
 if(relayout&&reading){paginate();page=Math.min(page,pages.length);draw();focusBtn.focus({preventScroll:true})}
}
focusBtn.onclick=()=>{if(!busy)setFocus(!focused)};
refreshBookmarks();
let catalogPromise=null,selected=null,chapter=null,paragraphs=[],headings=[],page=0,pages=[],mode='chapter',busy=false,reading=false,started=false,timer,resizeTimer,zoom=false,gesture=null,motion=null,raf=0,cached=null,gen=0,lastFocus=null,handledCloses=0;
function readCatalog(){return catalogPromise||(catalogPromise=jsonPreview(base+'reader-data.json?v=series-nav-20261223',a=>Array.isArray(a)&&a.length>0&&a.every(b=>typeof b.slug==='string'&&Array.isArray(b.illustrations))).catch(e=>{catalogPromise=null;throw e}))}
function updateSeries(list){
 const v=selected?.series,nav=$('sr-series');nav.hidden=!v;if(!v)return;
 $('sr-series-label').textContent=v.name+' · '+(v.number==null?t('Christmas special'):window.V6I18n?.lang==='ja'?t('Volume')+v.number+'巻':window.V6I18n?.lang==='zh'?'第'+v.number+t('Volume'):t('Volume')+' '+v.number);
 $('sr-series-all').href=v.path;$('sr-series-all').textContent=t('Entire series');
 for(const [key,id,label] of [['prev','sr-volume-prev','Previous volume'],['next','sr-volume-next','Next volume']]){
  const button=$(id),neighbor=list.find(b=>b.slug===v[key]);button.disabled=!neighbor;
  button.replaceChildren(el('span','sr-volume-direction',t(label)));if(neighbor){const short=neighbor.title.replace(/^LATITUDE 91° — /,'').replace(/^Moki & Pip — /,'');button.append(el('strong','sr-neighbor-title',short))}button.title=neighbor?.title||'';button.setAttribute('aria-label',neighbor?t(label)+': '+neighbor.title:t(label));
  button.onclick=()=>{if(!neighbor||busy)return;const origin=lastFocus;closeReader();open(neighbor.slug,origin,true)};
 }
}
function readChapter(slug){return window.BNDBookTrailer?.chapter(slug)||jsonPreview(base+'chapters/'+slug+'.json?v='+ (slug==='moki-pip-the-last-christmas-light'?'christmas-art-20261225':'free15-r2'),c=>!!c&&Array.isArray(c.pages)&&c.pages.some(p=>typeof p==='string'&&p.trim()))}
const imagePath=s=>String(s||'').replace(/^\.\//,'/');
function fallbackBook(slug){if(/^[a-z0-9-]+$/.test(slug))location.assign('/books/'+slug+'/#opening-excerpt')}
function el(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
function textParts(){
 const raw=(chapter?.pages||[]).filter(x=>typeof x==='string'&&x.trim()).flatMap(s=>s.split(/\n\s*\n/)).map(s=>s.trim()).filter(Boolean);
 headings=[];
 if(raw.length&&/^(CHAPTER|CHAPITRE|SECTION)\b/i.test(raw[0])&&raw[0].length<100){headings.push(raw.shift());if(raw.length&&raw[0].length<90&&(!/[.!?]$/.test(raw[0])||raw[0]===raw[0].toUpperCase()))headings.push(raw.shift());while(raw.length&&headings.length<3&&raw[0].length<35&&raw[0]===raw[0].toUpperCase()&&!/[.!?]$/.test(raw[0]))headings[1]+=' '+raw.shift()}
 // Some PDF excerpts contain wrapped lines; keep the original words while joining obvious continuations.
 paragraphs=[];
 for(const text of raw){
  const prior=paragraphs.at(-1),continuation=prior&&prior.length>35&&!/[.!?…:;”"’)]$/.test(prior)&&/^[a-zà-ÿ]/.test(text);
  if(continuation)paragraphs[paragraphs.length-1]=prior+' '+text;else paragraphs.push(text);
 }
}
function content(target,index,items){
 target.replaceChildren();const copy=el('div','sr-copy');target.append(copy);
 if(index===0&&headings.length){copy.append(el('p','sr-chapter',headings[0]));if(headings.length>1)copy.append(el('h1',null,headings.slice(1).join(' ')))}
 for(const txt of items)copy.append(el('p',null,txt));
 return copy;
}
const FREE_PAGE_LIMIT=15,ART_PAGE_LIMIT=5;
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
 const queue=paragraphs.slice(),all=[];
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
 const editions=selected.editions?.length?selected.editions:[{url:selected.buy,format:''}];
 for(const [i,e] of editions.entries())add(e.url,t(!selected.editions?.length&&selected.buy_kind==='search'?'Find on Amazon':'Buy on Amazon')+(e.format?' · '+t(e.format):''),i===0?'sr-primary':'');
 if(selected.google_play)add(selected.google_play,t('eBook on Google Play'));
 const domains={us:'com',gb:'co.uk',ca:'ca',au:'com.au',ie:'ie',in:'in',sg:'sg',za:'co.za',be:'com.be',br:'com.br',eg:'eg',fr:'fr',de:'de',it:'it',jp:'co.jp',mx:'com.mx',nl:'nl',pl:'pl',sa:'sa',es:'es',se:'se',tr:'com.tr',ae:'ae'};
 let chosen='auto';try{chosen=sessionStorage.getItem('bnd-amazon-store')||'auto'}catch{}
 const lang=(navigator.language||'en').toLowerCase().split('-'),region=domains[lang[1]]?lang[1]:({fr:'fr',de:'de',es:'es',it:'it',ja:'jp',pt:'br',nl:'nl',pl:'pl',sv:'se',tr:'tr'}[lang[0]]||'us');
 const domain=domains[chosen==='auto'?region:chosen];
 if(domain&&editions.some(e=>e.url)&&!editions.some(e=>e.url?.includes('amazon.'+domain+'/')))add('https://www.amazon.'+domain+'/s?k='+encodeURIComponent(selected.title+' Alin Alex Calugaru'),t('Find on Amazon')+'.'+domain,'sr-local');
 p.append(title,wrap,edition,purchase);target.append(p)
}
function render(target,n){
 if(n>=pages.length){promo(target);return}
 const p=pages[n];if(p.src){target.replaceChildren();const picture=el('div','sr-picture'),img=el('img');img.src=p.src;img.alt=p.text||selected.title+' — '+t('Illustrations')+' '+(n+1);picture.append(img);target.append(picture);img.addEventListener('load',()=>{if(!busy&&target===sheet)cached=null},{once:true});img.addEventListener('error',()=>{if(p.text&&img.isConnected){content(target,n,[p.text]);cached=null}},{once:true});return}
 if(p.exact){target.replaceChildren();const copy=el('div','sr-copy sr-preserved'),para=el('p',null,p.text);copy.append(para);target.append(copy);let fs=parseFloat(getComputedStyle(copy).fontSize);while(copy.scrollHeight>copy.clientHeight+1&&fs>15){fs-=.5;copy.style.fontSize=fs+'px'}if(copy.scrollHeight>copy.clientHeight+1)copy.style.justifyContent='flex-start';return}
 const copy=content(target,n,p.items);if(copy.scrollHeight>copy.clientHeight+1)copy.style.overflowY='auto';
}
function controls(){
 const end=pages.length;prev.disabled=busy||page===0;next.disabled=busy||page>=end;font.disabled=busy;font.hidden=mode==='art'||!!chapter?.facsimile?.length;focusBtn.disabled=busy;modeBtn.disabled=busy;modeBtn.hidden=!selected?.illustrations?.length||!chapter;modeBtn.textContent=mode==='chapter'?t('Art'):t('Read');modeBtn.setAttribute('aria-label',mode==='chapter'?t('Illustrations'):t('Read chapter'));counter.textContent=(page+1)+' / '+(end+1);bar.style.width=((page+1)/(end+1)*100)+'%';
}
function switchMode(which){if(busy)return;mode=which;root.dataset.readerMode=which;page=0;paginate();draw();book.focus({preventScroll:true})}
function soundLabel(){const on=!!window.BNDGardenAudio?.enabled;sound.hidden=!window.BNDGardenAudio;sound.setAttribute('aria-pressed',String(on));sound.setAttribute('aria-label',t(on?'Sound off':'Sound on'));sound.title=t(on?'Sound off':'Sound on')}
sound.onclick=()=>{window.BNDGardenAudio?.toggle();soundLabel()};for(const event of ['playing','pause','volumechange'])document.querySelector('#garden-music')?.addEventListener(event,soundLabel);
  // Physical paper uses exactly the V6 cylindrical mesh and shadow renderer.
  // The face is rasterized from the real typeset DOM, not a generic page image.
  const rect=()=>{const r=book.getBoundingClientRect();return {W:r.width,H:r.height,w:r.width,h:r.height}};
  const density=()=>Math.min((navigator.deviceMemory||4)<=4?1.5:2,window.devicePixelRatio||1);
  function paintPaper(c,w,h){
    c.fillStyle='#f8efd9';c.fillRect(0,0,w,h);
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
  function draw(){
    render(sheet,page);controls();cached=null;remember();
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
    const front=(sheet.querySelector("img")?texture():cached)||texture(),back=texture(true);
    motion={dir,grip,p:0,dy:0,automatic,r,front,back};
    busy=true;curl.hidden=false;book.classList.add('sr-turning');drawCurl();
    sheet.inert=true;render(sheet,page+dir);controls();return true;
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
    }
    if(duration)raf=requestAnimationFrame(tick);else tick(start);
  }
  function turn(dir){if(reduced.matches){if(!busy&&page+dir>=0&&page+dir<=pages.length){page+=dir;draw()}return}if(prepareTurn(dir,.86,true))finishTurn(dir,true,0)}
  book.addEventListener('pointerdown',e=>{if(!reading||busy||e.target.closest('a,button')||e.isPrimary===false||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dir:0,last:0,t:performance.now()};});
  book.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.dir){
      if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
      if(Math.abs(dx)<15||Math.abs(dx)<Math.abs(dy)*1.3)return;
      const dir=dx<0?1:-1;const grip=(gesture.y-book.getBoundingClientRect().top)/book.clientHeight;if(reduced.matches){gesture=null;turn(dir);return}if(!prepareTurn(dir,grip)){gesture=null;return}gesture.dir=dir;
      try{book.setPointerCapture(e.pointerId)}catch{}
    }
    const progress=Math.max(0,Math.min(.999,(-dx*gesture.dir)/(Math.max(1,book.clientWidth)*2)));
    gesture.last=progress;if(motion){motion.p=progress;motion.dy=dy;drawCurl()}
  });
  const endGesture=(e,cancel=false)=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;if(g.dir){const quick=performance.now()-g.t<420&&Math.abs(e.clientX-g.x)>35;finishTurn(g.dir,!cancel&&(g.last>.16||quick),g.last)}};
  book.addEventListener('pointerup',e=>endGesture(e));book.addEventListener('pointercancel',e=>endGesture(e,true));
  book.addEventListener('lostpointercapture',e=>endGesture(e,true));

function setupInk(){
 const raw=chapter?.pages||[],pieces=raw.flatMap(x=>String(x).split(/\n\s*\n/)).filter(Boolean);
 leafL.replaceChildren();leafR.replaceChildren();
 const h=el('strong',null,selected.title);leafL.append(h);
 for(const p of pieces.slice(0,4))leafL.append(el('p',null,p));
 for(const p of pieces.slice(4,9))leafR.append(el('p',null,p));
}
function renderTrack(time){if(!root.open||reading)return;if(started&&time>=OPEN_AT){enterReading();return}window.GardenBookTrack.render(movie,jacket,[leafL,leafR],time)}
function enterReading(){if(!root.open||reading)return;reading=true;clearTimeout(timer);timer=0;film.pause();opening.hidden=true;reader.inert=false;reader.removeAttribute('aria-hidden');root.dataset.readerMode=mode;remember();book.focus({preventScroll:true})}
function armTimeout(){if(!timer&&root.open&&!reading&&!document.hidden)timer=setTimeout(enterReading,6500)}
for(const ev of ['waiting','stalled'])film.addEventListener(ev,armTimeout);
film.addEventListener('playing',()=>{if(!root.open||reading||document.hidden){film.pause();return}movie.classList.add('sr-playing');clearTimeout(timer);timer=0});
window.SurfaceTrack.follow(film,renderTrack);
film.addEventListener('timeupdate',()=>{if(started&&film.currentTime>=OPEN_AT)enterReading()});
film.addEventListener('ended',enterReading);film.addEventListener('error',enterReading);
async function open(slug,trigger,forceDirect=false){
 if(root.open||!(/^[a-z0-9-]+$/.test(slug)))return;const id=++gen;
 const chapterRequest=readChapter(slug).catch(()=>null);
 let list;try{list=await readCatalog()}catch{if(id===gen)fallbackBook(slug);return}if(id!==gen)return;
 selected=list.find(b=>b.slug===slug);if(!selected){fallbackBook(slug);return}updateSeries(list);
 lastFocus=trigger;chapter=await chapterRequest;
 if(id!==gen)return;if(!chapter&&!selected.illustrations?.length){fallbackBook(slug);return}
 coverImg.src=base+'covers/'+slug+'.webp';coverImg.alt="Cover of "+selected.title+" by Alin Alex Călugăru"+(typeof selected.genre==="string"&&selected.genre.includes(" · ")?" — "+selected.genre.split(" · ").slice(1).join(" · "):"");
 const saved=bookmarks[slug],resume=Number.isInteger(saved?.page)&&saved.page>0;
 const direct=forceDirect||resume||trigger?.classList.contains('bnd-read-choice')||new URLSearchParams(location.search).get('skiptrailer')==='1'||reduced.matches||slow();
 const coverReady=direct?false:await Promise.race([coverImg.decode().then(()=>true).catch(()=>false),new Promise(res=>setTimeout(()=>res(false),650))]);
 if(id!==gen)return;
 window.BNDAssets?.hydrate(root);page=0;busy=false;reading=false;started=false;
 mode=saved?.mode==='art'&&selected.illustrations?.length?'art':chapter?'chapter':'art';textParts();zoom=false;setFocus(false,false);font.setAttribute('aria-pressed','false');
 root.style.setProperty('--font-size','clamp(17px,2.4vmin,22px)');root.dataset.readerMode='opening';$('ir-title').textContent=selected.title;$('sr-opening-title').textContent=selected.title;
 sheet.lang=slug==='le-code-de-letincelle'?'fr':'en';$('sr-replay').textContent=t('Books');$('sr-opening-back').textContent=t('Books');$('sr-skip').textContent=t('Skip opening');prev.textContent=t('Previous');next.textContent=t('Next');soundLabel();
 opening.hidden=false;reader.hidden=false;reader.inert=true;reader.setAttribute('aria-hidden','true');movie.classList.remove('sr-playing');film.pause();film.currentTime=0;film.playbackRate=1.28;
 root.showModal();paginate();if(resume)page=Math.min(saved.page,pages.length);draw();if(!direct&&coverReady){setupInk();renderTrack(0)}window.dispatchEvent(new Event('reader-open'));$('sr-opening-back').focus({preventScroll:true});
 if(direct||!coverReady||!chapter){enterReading();return}
 started=true;film.play().catch(enterReading);armTimeout()
}
window.openPhysicalReader=async function(slug,trigger){if(root.open||window.BNDReaderOpening)return;window.BNDReaderOpening=true;readCatalog().catch(()=>{});try{if(!window.BNDBookTrailer||await window.BNDBookTrailer.beforeOpen(slug))await open(slug,trigger)}finally{window.BNDReaderOpening=false}};
function cleanUp(){++gen;clearTimeout(timer);timer=0;cancelAnimationFrame(raf);motion=null;gesture=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning');film.pause();started=false;reading=false;const url=new URL(location.href);if(url.searchParams.has('read')){url.searchParams.delete('read');url.searchParams.delete('skiptrailer');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}window.dispatchEvent(new Event('reader-close'));lastFocus?.focus?.({preventScroll:true})}
function closeReader(){if(root.open){++handledCloses;root.close();cleanUp()}}
root.addEventListener('close',()=>{if(handledCloses){--handledCloses;return}if(!root.open)cleanUp()});
root.addEventListener('cancel',e=>{e.preventDefault();closeReader()});$('sr-replay').onclick=closeReader;$('sr-opening-back').onclick=closeReader;$('sr-skip').onclick=enterReading;
prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);modeBtn.onclick=()=>switchMode(mode==='chapter'?'art':'chapter');
font.onclick=()=>{if(busy)return;zoom=!zoom;root.style.setProperty('--font-size',zoom?'clamp(20px,2.9vmin,25px)':'clamp(17px,2.4vmin,22px)');font.setAttribute('aria-pressed',String(zoom));paginate();draw()};
root.addEventListener('keydown',e=>{if(!reading||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();turn(e.key==='ArrowRight'?1:-1)}});
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!root.open)return;if(busy){cancelAnimationFrame(raf);motion=null;gesture=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning')}paginate();page=Math.min(page,pages.length);draw();if(!reading)renderTrack(film.currentTime)},100)});
document.addEventListener('visibilitychange',()=>{if(!root.open||reading)return;if(document.hidden){clearTimeout(timer);timer=0;film.pause()}else if(started){armTimeout();film.play().catch(enterReading)}});
reduced.addEventListener?.('change',()=>{if(root.open&&!reading&&reduced.matches)enterReading()});
window.addEventListener('v6:language-ready',()=>{refreshBookmarks();if(!root.open||busy)return;setFocus(focused,false);readCatalog().then(updateSeries).catch(()=>{});prev.textContent=t('Previous');next.textContent=t('Next');soundLabel();draw()});
function cancelOnNavigation(){if(root.open)closeReader();else ++gen}
window.addEventListener('hashchange',cancelOnNavigation);window.addEventListener('popstate',cancelOnNavigation);
const requestedBook=new URLSearchParams(location.search).get('read');if(requestedBook&&/^[a-z0-9-]+$/.test(requestedBook))window.openPhysicalReader(requestedBook,null);
window.addEventListener('pagehide',()=>film.pause());
document.addEventListener('click',e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const link=e.target.closest('#published-book-title-link,#books-results a[data-reader-slug],#about a[href*="/books/"]');if(!link||root.open||e.defaultPrevented)return;const slug=link.dataset.readerSlug||new URL(link.href).pathname.split('/').filter(Boolean).pop();if(!slug)return;e.preventDefault();e.stopPropagation();window.openPhysicalReader(slug,link)});
})();
