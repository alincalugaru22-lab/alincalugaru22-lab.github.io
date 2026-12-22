(()=>{
 const root=document.createElement('dialog');root.id='individual-reader';root.setAttribute('aria-labelledby','ir-title');
 root.innerHTML=`<header class="ir-top"><button type="button" class="ir-back">Back to books</button><h2 id="ir-title"></h2></header>
 <div class="ir-reading-area">
   <div class="ir-opening-scene"><div class="ir-surround"></div><div class="ir-movie-viewport"><img class="ir-plate" data-src="./published/garden-closed-v51.webp" alt=""><video muted playsinline preload="none" data-poster="./published/garden-closed-v51.webp" aria-hidden="true"><source src="./published/garden-opening-v51.mp4" type="video/mp4"></video><div class="ir-jacket"><img alt=""></div><div class="opening-ink"><div class="opening-ink-left"></div><div class="opening-ink-right"></div></div></div></div>
   <div class="physical-spread" tabindex="0" role="group" aria-label="Two-page book. Drag a page corner or use Previous and Next."><video class="ir-ambient" muted loop playsinline preload="none" aria-hidden="true" data-poster="./published/garden-open-v51.webp"><source src="./published/garden-ambient-v51.mp4" type="video/mp4"></video><canvas aria-hidden="true"></canvas><a class="ir-page-buy" href="/books/" target="_blank" rel="noopener noreferrer" hidden>Buy on Amazon</a><a class="ir-page-buy ir-page-google" href="/books/" target="_blank" rel="noopener noreferrer" hidden>eBook on Google Play</a></div>
   <p class="ir-unavailable" hidden>The interactive preview could not load. <a class="ir-preview-fallback" href="/books/">Read the opening excerpt on the book page.</a></p>
 </div>
 <nav class="ir-nav" aria-label="Reading controls"><button class="ir-skip" type="button">Skip opening</button>
 <div class="ir-turn-controls"><button class="ir-prev" type="button">Previous</button><span class="ir-count" role="status"></span><button class="ir-next" type="button">Next</button></div>
 <div class="ir-options"><a class="ir-preview-fallback" href="/books/" hidden>Read opening excerpt</a><button class="ir-chapter" type="button">Read chapter</button><button class="ir-art-button" type="button">5 illustrated pages</button><button class="ir-resume" type="button" hidden>Resume reading</button><button class="ir-font" type="button" aria-label="Change text size">Text size</button><a class="ir-buy" href="/books/" target="_blank" rel="noopener noreferrer">Buy book</a></div></nav>
 <div class="book-light" aria-hidden="true"></div><div class="sr-only" aria-live="polite" id="ir-accessible"></div>`;
 document.body.append(root);
 const q=s=>root.querySelector(s),host=q('.physical-spread'),scene=q('.ir-opening-scene'),video=q('.ir-opening-scene video'),ambient=q('.ir-ambient'),jacket=q('.ir-jacket'),jacketImg=q('.ir-jacket img'),light=q('.book-light'),prev=q('.ir-prev'),next=q('.ir-next'),count=q('.ir-count'),chapterBtn=q('.ir-chapter'),artBtn=q('.ir-art-button'),fontBtn=q('.ir-font'),acc=q('#ir-accessible'),pageBuy=q('.ir-page-buy'),pageGoogle=q('.ir-page-google'),resumeBtn=q('.ir-resume');
 const base='./published/',reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const slowConnection=()=>navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'');
let catalogPromise=null;
function jsonPreview(url,valid){return window.BNDPreviewData?window.BNDPreviewData.json(url,valid):fetch(url).then(r=>{if(!r.ok)throw Error("Preview unavailable");return r.json()}).then(v=>{if(!valid(v))throw Error("Invalid preview");return v})}
function readCatalog(){if(!catalogPromise)catalogPromise=jsonPreview(base+"reader-data.json?v=20261222-stability",a=>Array.isArray(a)&&a.length>0&&a.every(b=>typeof b.slug==="string"&&Array.isArray(b.illustrations))).catch(e=>{catalogPromise=null;throw e});return catalogPromise}
function readChapter(slug){return window.BNDBookTrailer?.chapter(slug)||jsonPreview(base+"chapters/"+slug+".json",c=>!!c&&Array.isArray(c.pages)&&c.pages.some(p=>typeof p==="string"&&p.trim()))}
function safeBookPage(slug){if(!/^[a-z0-9-]+$/.test(slug))return "/books/";const path="/books/"+slug+"/";for(const node of document.querySelectorAll('script[type="application/ld+json"]')){try{const graph=JSON.parse(node.textContent)["@graph"]||[];if(graph.some(x=>x["@type"]==="Book"&&x.url===location.origin+path))return path+"#opening-excerpt"}catch{}}const a=[...document.querySelectorAll('a[href]')].find(x=>x.getAttribute("href")?.split(/[?#]/)[0].replace(/^\.\//,"/").endsWith(path));return a?path+"#opening-excerpt":"/books/"}
function fallbackBook(slug){location.assign(safeBookPage(slug))}

 const measure=document.createElement('canvas').getContext('2d'),printedLayer=q('.opening-ink'),printedLeaves=[q('.opening-ink-left'),q('.opening-ink-right')],gardenGeometry={x:24/720,y:445/1280,w:336/720,h:531/1280};
 let selected=null,chapter=null,mode='opening',idx=0,pages=[],fontStep=0,gen=0,timer=0,lastFocus=null,isOpening=false,layoutReady=false,images=new Map(),pendingPages=new Set(),resizeAnchor=0,promoCover=null;
 const FREE_PAGE_LIMIT=15;let sampleTrimmed=false,savedPlace=null;
 // Functional preferences stay in this tab, never sent to a server.
 const readSession=key=>{try{return JSON.parse(sessionStorage.getItem('v6-reader-'+key))}catch{return null}};
 const writeSession=(key,value)=>{try{sessionStorage.setItem('v6-reader-'+key,JSON.stringify(value))}catch{}};
 function savePlace(){if(mode!=='chapter'||!selected||!pages.length)return;const place={index:idx,anchor:pages[idx]?.anchor||0,promo:isPromoSpread(),font:fontStep};writeSession(selected.slug,place)}
 function resumeReading(){
  if(!savedPlace||mode!=='chapter'||engine.busy)return;
  engine.reset();
  if(savedPlace.promo)idx=lastSpread();
  else if(chapter.facsimile?.length||chapter.preserve_page_breaks)idx=Math.min(savedPlace.index,lastSpread());
  else {let i=0;while(i+1<pages.length&&pages[i+1].anchor<=savedPlace.anchor)i++;idx=Math.floor(i/2)*2}
  savedPlace=null;nav();engine.refresh();host.focus({preventScroll:true});
 }

 const t=s=>window.V6I18n?.t(s)||s;
 const chapterLabel=()=>chapter?.label||'Chapter One';
 function paginate(w,h){
  if(!chapter||w<20||h<40)return;
  if(chapter.facsimile?.length){
   const old=idx;pages=chapter.facsimile.slice(0,FREE_PAGE_LIMIT).map((src,i)=>({src,text:chapter.pages[i]||'',anchor:i}));
   sampleTrimmed=!!chapter.excerpt_truncated;idx=Math.min(old,Math.floor(pages.length/2)*2);return;
  }
  if(chapter.preserve_page_breaks){
   const original=chapter.pages;const old=idx;let result=[];
   chapter.preserve_page_breaks=false;
   for(const text of original.slice(0,FREE_PAGE_LIMIT)){
    chapter.pages=[text];paginate(w,h);result.push(...pages);
   }
   chapter.pages=original;chapter.preserve_page_breaks=true;
   pages=result.slice(0,FREE_PAGE_LIMIT);sampleTrimmed=!!chapter.excerpt_truncated||result.length>FREE_PAGE_LIMIT;idx=Math.min(old,Math.floor(pages.length/2)*2);return;
  }
  // Measure the exact same Georgia lines later drawn on both paper faces.
  const font=Math.max(14.5,Math.min(21,w*.065))+fontStep*2,margin=Math.max(12,w*.082),bodyW=w-2*margin,line=font*1.35,top=Math.max(13,h*.072),bottom=h-Math.max(25,h*.09);
  const old=pages[idx]?.anchor||0,wasPromo=pages.length>0&&idx===Math.floor(pages.length/2)*2;let current=[],y=top,anchor=0,pageAnchor=0,result=[];
  function flush(){if(current.length)result.push({lines:current,anchor:pageAnchor,text:current.map(a=>a.text).join(' ')});current=[];y=top;pageAnchor=anchor}
  function add(text,heading=false){
    const fs=heading?font*1.09:font,height=heading?line*1.13:line;
    if(y+height>bottom&&current.length)flush();if(!current.length)pageAnchor=anchor;
    current.push({text,y,heading,fs,x:heading?w/2:margin});y+=height;anchor+=text.length+1;
  }
  const paragraphs=chapter.pages.join('\n\n').split(/\n\n+/).map(s=>s.trim()).filter(Boolean);
  for(const para of paragraphs){
   const heading=/^(CHAPTER|CHAPITRE|SECTION)\b/i.test(para)&&para.length<95;
   const fs=heading?font*1.09:font;measure.font=(heading?'bold ':'')+fs+'px Georgia';
   let text='';for(const word of para.split(/\s+/)){const trial=text?text+' '+word:word;if(text&&measure.measureText(trial).width>bodyW){add(text,heading);text=word}else text=trial}if(text)add(text,heading);
   y+=heading?line*.55:line*.34;
   }flush();
  sampleTrimmed=!!chapter.excerpt_truncated||result.length>FREE_PAGE_LIMIT;
  pages=result.slice(0,FREE_PAGE_LIMIT);
  // Finish a teaser at the last complete sentence on page 15 when possible.
  if(result.length>FREE_PAGE_LIMIT&&pages.length){
    const last=pages.at(-1),lines=last.lines;
    for(let i=lines.length-1;i>=0;i--){
      const row=lines[i],m=row.text.match(/^(.*[.!?…][”"'’)]*)/);
      if(m&&m[1]){
        row.text=m[1];last.lines=lines.slice(0,i+1);last.text=last.lines.map(a=>a.text).join(' ');break;
      }
    }
  }
  let i=0;while(i+1<pages.length&&pages[i+1].anchor<=old)i++;idx=wasPromo?Math.floor(pages.length/2)*2:Math.floor(i/2)*2;
 }
 function preloadArt(){if(!selected)return;for(let i=0;i<selected.illustrations.length;i++){const id=gen,src=selected.illustrations[i];PhysicalBook.image(src).then(im=>{if(id!==gen)return;images.set(i,im);if(!engine.busy&&mode==='art')engine.refresh()}).catch(()=>{if(id===gen){images.set(i,null);if(mode==='art'&&!engine.busy)engine.refresh()}})}}
 const total=(kind=mode)=>kind==='chapter'?pages.length:kind==='art'?selected?.illustrations.length||0:0;
 // The promo is additional to the free reading pages, including when a short
 // preview has an even number of pages. Never replace or truncate a text page.
 const lastSpread=()=>Math.floor(total()/2)*2;
 const isPromoSpread=()=>total()>0&&idx===lastSpread()&&mode!=='opening';
 const buyLabel=()=>selected?.buy_kind==='search'?t('Find on Amazon'):t('Buy on Amazon');
 const promoButton=(w,h)=>{const bh=Math.min(48,Math.max(44,h*.13),h*.26);return {x:w*.085,y:h-Math.max(13,h*.067)-bh-(selected?.google_play?bh+6:0),w:w*.83,h:bh}};
 function fit(c,text,fs,maxW,min=11,weight=''){
   let n=fs;c.font=weight+n+'px Georgia';while(c.measureText(text).width>maxW&&n>min){n-=.5;c.font=weight+n+'px Georgia'}return n;
 }
 function drawCover(c,w,h,x,y,ww,hh){
   if(!promoCover){c.fillStyle='#75532d';c.font=Math.max(11,w*.075)+'px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(selected.title,x+ww/2,y+hh/2,ww);return}
   const r=Math.min(ww/promoCover.naturalWidth,hh/promoCover.naturalHeight),cw=promoCover.naturalWidth*r,ch=promoCover.naturalHeight*r;
   c.save();c.shadowColor='#36241655';c.shadowBlur=6;c.shadowOffsetY=3;c.fillStyle='#694824';c.fillRect(x+(ww-cw)/2-1,y+(hh-ch)/2-1,cw+2,ch+2);c.shadowColor='transparent';
   c.drawImage(promoCover,x+(ww-cw)/2,y+(hh-ch)/2,cw,ch);c.restore();
 }
 function drawPromo(c,w,h,n,kind,side){
   const count=total(kind),even=count%2===0,split=even&&n===count&&side==='left';
   c.textAlign='center';c.textBaseline='middle';
   if(split){drawCover(c,w,h,w*.075,h*.11,w*.85,h*.76);return}
   const isDouble=even&&n===count+1;
   const title=kind==='art'?t('Discover the full book'):t('Continue reading');
   const headY=isDouble?h*.24:h*.105;
   c.fillStyle='#4b321b';fit(c,title,Math.min(24,w*.11),w*.87,12,'bold ');c.fillText(title,w/2,headY,w*.87);
   // A narrow brass rule visually separates the heading from the original cover.
   c.strokeStyle='#b79860';c.lineWidth=.85;c.beginPath();c.moveTo(w*.29,headY+h*.057);c.lineTo(w*.71,headY+h*.057);c.stroke();
   const b=promoButton(w,h);
   if(!isDouble){
     const top=headY+h*.085,bottom=b.y-Math.max(25,h*.09);
     drawCover(c,w,h,w*.085,top,w*.83,Math.max(18,bottom-top));
   }
   c.fillStyle='#765535';const note=t('Get the complete edition.');
   fit(c,note,Math.min(16,w*.077),w*.9,10,'italic ');c.fillText(note,w/2,isDouble?Math.min(h*.45,b.y-Math.max(11,h*.04)):b.y-Math.max(11,h*.04),w*.9);
   drawStoreButton(c,w,h,b,buyLabel());
   if(selected?.google_play)drawStoreButton(c,w,h,{...b,y:b.y+b.h+6},t('eBook on Google Play'));
 }
 function drawStoreButton(c,w,h,b,label){
   c.fillStyle='#75501d';fit(c,label,Math.min(18,w*.092),b.w*.91,12,'bold ');c.fillText(label,w/2,b.y+b.h*.35,b.w*.91);
   c.save();c.translate(b.x,b.y+b.h*.63);c.scale(b.w/220,b.h*.28/22);c.strokeStyle='#9b783d';c.lineWidth=1.2;c.lineCap='round';c.beginPath();
   c.moveTo(2,11);c.lineTo(67,11);c.moveTo(153,11);c.lineTo(218,11);
   c.moveTo(110,11);c.bezierCurveTo(90,-5,73,4,87,13);c.bezierCurveTo(101,22,121,7,131,5);c.bezierCurveTo(141,3,153,12,137,16);c.bezierCurveTo(121,20,110,11,110,11);
   c.moveTo(103,10);c.quadraticCurveTo(111,27,118,13);c.stroke();c.restore();
 }
 function syncPromo(){
   const show=root.open&&isPromoSpread()&&!engine.busy&&!!selected?.buy;
   pageBuy.hidden=!show;pageGoogle.hidden=!(show&&selected?.google_play);
   if(pageGoogle.hidden)pageGoogle.href=selected?.google_play||'/books/';
   if(!show)return;
   const r=engine.size(),height=host.clientHeight,width=host.clientWidth;
   if(r.w<10||r.h<10){pageBuy.hidden=pageGoogle.hidden=true;return}
   const b=promoButton(r.w,r.h),x=width*(gardenGeometry.x+gardenGeometry.w),y=height*gardenGeometry.y;
   Object.assign(pageBuy.style,{left:(x+b.x)+'px',top:(y+b.y)+'px',width:b.w+'px',height:b.h+'px'});
   pageBuy.href=selected.buy;pageBuy.textContent=buyLabel();pageBuy.setAttribute('aria-label',buyLabel()+' — '+selected.title);
   if(selected.google_play){
    Object.assign(pageGoogle.style,{left:(x+b.x)+'px',top:(y+b.y+b.h+6)+'px',width:b.w+'px',height:b.h+'px'});
    pageGoogle.href=selected.google_play;pageGoogle.textContent=t('eBook on Google Play');pageGoogle.setAttribute('aria-label',t('eBook on Google Play')+' — '+selected.title);
   }
 }
 function page(w,h,n,side,kind=mode,ink=false){const paint=(c,W,H)=>{
    if(kind==='chapter'&&pages[n]){
      const p=pages[n];
      if(p.src){const im=images.get(p.src);if(im)PhysicalBook.contain(c,im,0,0,W,H);else if(images.has(p.src))drawFallbackText(c,W,H,p,n);else{c.fillStyle='#75532d';c.font='14px Georgia';c.textAlign='center';c.fillText(t('Loading page…'),W/2,H/2,W*.85)}return}
      c.fillStyle='#33271a';c.textBaseline='top';
      for(const row of p.lines){c.font=(row.heading?'bold ':'')+row.fs+'px Georgia';c.textAlign=row.heading?'center':'left';c.fillText(row.text,row.x,row.y)}
      c.font='11px Georgia';c.fillStyle='#8c6b41';c.textAlign='center';c.fillText(String(n+1),W/2,H-Math.max(16,H*.05));
    }else if(kind==='art'&&n<selected.illustrations.length){
      const im=images.get(n);if(im)PhysicalBook.contain(c,im,W*.052,H*.038,W*.896,H*.924);else{c.fillStyle='#78583a';c.textAlign='center';c.font='14px Georgia';c.fillText(images.has(n)?'Image unavailable':'Loading illustration…',W/2,H/2,W*.84)}
     }else if(total(kind)>0&&n>=total(kind)&&n<=Math.floor(total(kind)/2)*2+1){
      drawPromo(c,W,H,n,kind,side);
    }
 };return ink?PhysicalBook.ink(w,h,paint):PhysicalBook.page(w,h,side,paint)}
 function preloadPages(){if(!root.open||!chapter?.facsimile?.length||mode==="art")return;const first=Math.max(0,idx-2),last=Math.min(chapter.facsimile.length,idx+4);for(const src of chapter.facsimile.slice(first,last)){if(images.has(src)||pendingPages.has(src))continue;const id=gen,waiting=pendingPages;waiting.add(src);PhysicalBook.image(src).then(im=>{if(id!==gen)return;images.set(src,im);if(!engine.busy){if(mode==="opening")prepareInk();else engine.refresh()}}).catch(()=>{if(id===gen){images.set(src,null);if(!engine.busy){if(mode==="opening")prepareInk();else engine.refresh()}}}).finally(()=>waiting.delete(src))}}
function drawFallbackText(c,W,H,p,n){const words=String(p.text||"").split(/\s+/).filter(Boolean);if(!words.length){c.fillStyle="#75532d";c.font="14px Georgia";c.textAlign="center";c.fillText("Page image could not load",W/2,H/2,W*.85);return}let fs=Math.max(9,Math.min(16,W*.07)),lines=[];const inset=W*.10;for(let attempt=0;attempt<15;attempt++){c.font=fs+"px Georgia";lines=[];let line="";for(const word of words){if(line&&c.measureText(line+" "+word).width>W-2*inset){lines.push(line);line=word}else line+=(line?" ":"")+word}if(line)lines.push(line);if(lines.length*fs*1.35<H*.78||fs<=9)break;fs-=.5}c.fillStyle="#33271a";c.textBaseline="top";c.textAlign="left";c.font=fs+"px Georgia";lines.forEach((line,i)=>c.fillText(line,inset,H*.08+i*fs*1.35,W-2*inset));c.fillStyle="#8c6b41";c.font="11px Georgia";c.textAlign="center";c.fillText(String(n+1),W/2,H-Math.max(16,H*.05))}
 function prepareInk(){
   if(!chapter)return;
   // Measure the exact reading layout synchronously before the first film frame.
   const r=engine.size();paginate(r.w,r.h);
   printedLeaves[0].replaceChildren(page(r.w,r.h,0,'left','chapter',true));printedLeaves[1].replaceChildren(page(r.w,r.h,1,'right','chapter',true));
 }
 function getSpread(w,h,d){const i=idx+d*2;return [page(w,h,i,'left'),page(w,h,i+1,'right')]}
 function nav(){
  resumeBtn.hidden=mode!=='chapter'||!savedPlace||(savedPlace.index===0&&!savedPlace.promo);resumeBtn.disabled=engine.busy;
  fontBtn.setAttribute('aria-label',t('Change text size')+' ('+(fontStep+1)+'/3)');
  const n=total();preloadPages();root.querySelectorAll(".ir-preview-fallback").forEach(a=>{a.href=selected?.url?selected.url+"#opening-excerpt":"/books/";if(a.closest(".ir-options"))a.hidden=!!chapter});prev.disabled=!layoutReady||engine.busy||idx<=0||!n;next.disabled=!layoutReady||engine.busy||idx>=lastSpread()||!n;count.textContent=n?(idx>=n?'End of preview':(idx+1)+(idx+1<n?'–'+Math.min(n,idx+2):'')+' / '+n):'';
  chapterBtn.disabled=!chapter;chapterBtn.hidden=!chapter;chapterBtn.textContent=chapter?chapterLabel()+(sampleTrimmed?' — Free preview':' — Free'):'Read preview';chapterBtn.setAttribute('aria-pressed',String(mode==='chapter'));
  artBtn.disabled=!selected?.illustrations.length;artBtn.hidden=!selected?.illustrations.length;artBtn.textContent=selected?.illustrations.length?selected.illustrations.length+' illustrated pages':'Illustrations';artBtn.setAttribute('aria-pressed',String(mode==='art'));fontBtn.hidden=mode!=='chapter'||!!chapter?.facsimile?.length;
  acc.textContent=mode==='chapter'?[pages[idx]?.text,pages[idx+1]?.text,isPromoSpread()?(selected.google_play?'End of free preview. Continue reading on Amazon or Google Play.':'End of free preview. Continue reading the complete book on Amazon.'):null].filter(Boolean).join('\n\n'):mode==='art'?'Illustrations '+count.textContent+(isPromoSpread()?(selected.google_play?'. Discover the full book on Amazon or Google Play.':'. Discover the full book on Amazon.'):''):'Opening '+(selected?.title||'');syncPromo();
 }
 const engine=PhysicalBook.make(host,{photo:gardenGeometry,getSpread,getInkSpread:(w,h,d)=>{const i=idx+d*2;return [page(w,h,i,'left',mode,true),page(w,h,i+1,'right',mode,true)]},canTurn:d=>layoutReady&&root.open&&mode!=='opening'&&(idx+d*2)>=0&&total()>0&&(idx+d*2)<=lastSpread(),onTurn:d=>{idx+=d*2;savedPlace=null;savePlace();nav()},onBusy:()=>nav(),onResize:({w,h})=>{if(mode==='chapter')paginate(w,h);else if(mode==='opening')prepareInk();nav()}});
 // The moving garden is separate from the stationary printed pages.
 function syncAmbient(){
  if(!root.open||mode==='opening'||mode==='empty'||document.hidden||reduce.matches||navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||'')){ambient.pause();ambient.removeAttribute('data-ready');return}
  ambient.play().catch(()=>{ambient.removeAttribute('data-ready')});
 }
 ambient.addEventListener('playing',()=>{if(root.open&&mode!=='opening'&&!document.hidden&&!reduce.matches)ambient.setAttribute('data-ready','');else ambient.pause()});
 function switchMode(which){
  if(which==='chapter'&&!chapter||which==='art'&&!selected?.illustrations.length)return;
  layoutReady=false;engine.reset();mode=which;idx=0;pages=[];root.dataset.readerMode=which;q('.ir-unavailable').hidden=true;host.hidden=false;
  if(which==='chapter'){const r=engine.size();paginate(r.w,r.h)}else preloadArt();nav();engine.refresh();syncAmbient();host.focus({preventScroll:true});
  // A desktop reading frame is larger than the opening film. Redraw after
  // layout settles, rather than leaving the first ink texture at the old size.
  const entry=gen,expected=mode;
  requestAnimationFrame(()=>{
   if(entry!==gen||!root.open||mode!==expected)return;
   if(mode==='chapter'){const r=engine.size();paginate(r.w,r.h)}
   engine.refresh();nav();
   requestAnimationFrame(()=>{if(entry===gen&&root.open&&mode===expected&&!engine.busy){engine.refresh();layoutReady=true;nav()}});
  });
 }
 function finish(animate=true){
  if(!root.open||mode!=='opening'||isOpening)return;isOpening=true;clearTimeout(timer);timer=0;const id=gen;
  const show=()=>{if(id!==gen||!root.open)return;video.pause();isOpening=false;
   if(chapter)switchMode('chapter');else if(selected.illustrations.length)switchMode('art');else{mode='empty';root.dataset.readerMode='empty';host.hidden=true;q('.ir-unavailable').hidden=false;nav()}
  };
  // The final garden frame and interactive ink share the same coordinates.
  show();
 }
 function armOpeningTimeout(){if(!timer&&root.open&&mode==='opening'&&!document.hidden)timer=setTimeout(()=>finish(false),7500)}
 for(const name of ['waiting','stalled'])video.addEventListener(name,armOpeningTimeout);
 video.addEventListener('playing',()=>{if(!root.open||mode!=='opening'||document.hidden){video.pause();return;}video.setAttribute('data-ready','');GardenBookTrack.render(scene,jacket,printedLeaves,video.currentTime);clearTimeout(timer);timer=0});
 SurfaceTrack.follow(video,t=>{if(root.open&&mode==='opening'){GardenBookTrack.render(scene,jacket,printedLeaves,t)}});
 video.addEventListener('ended',()=>finish());video.addEventListener('error',()=>finish());
 async function open(slug,trigger){
  if(root.open)return;window.BNDAssets?.hydrate(root);const id=++gen;let list;try{list=await readCatalog()}catch{if(id===gen)fallbackBook(slug);return}if(id!==gen)return;selected=list.find(b=>b.slug===slug);if(!selected){fallbackBook(slug);return}
  promoCover=null;PhysicalBook.image(base+'covers/'+slug+'.webp').then(im=>{if(id===gen){promoCover=im;if(root.open&&!engine.busy&&isPromoSpread())engine.refresh()}}).catch(()=>{});
  lastFocus=trigger;chapter=null;sampleTrimmed=false;pages=[];idx=0;fontStep=Math.max(0,Math.min(2,Number(readSession('font'))||0));savedPlace=readSession(slug);if(!savedPlace||!Number.isInteger(savedPlace.index)||savedPlace.index<0||!Number.isFinite(savedPlace.anchor))savedPlace=null;images=new Map();pendingPages=new Set();isOpening=false;mode='opening';try{chapter=await readChapter(slug)}catch{}
  if(id!==gen)return;
  acc.lang=slug==='le-code-de-letincelle'?'fr':'en';q('#ir-title').textContent=selected.title;jacketImg.src=base+'covers/'+slug+'.webp';jacketImg.alt=selected.title+' — original cover';const coverReady=await Promise.race([jacketImg.decode().then(()=>true).catch(()=>false),new Promise(resolve=>setTimeout(()=>resolve(false),2500))]);if(id!==gen)return;jacket.style.visibility='visible';
  const buy=q('.ir-buy');buy.href=selected.buy||selected.url;buy.textContent=selected.buy?buyLabel():'Book details';pageBuy.hidden=true;root.dataset.readerMode='opening';q('.ir-unavailable').hidden=true;host.hidden=false;
  ambient.pause();ambient.removeAttribute('data-ready');ambient.currentTime=0;video.removeAttribute('data-ready');video.currentTime=0;video.playbackRate=1;const fromTrailer=window.BNDBookTrailer?.handoffPending();root.showModal();prepareInk();nav();window.dispatchEvent(new Event('reader-open'));q('.ir-back').focus();preloadPages();
  GardenBookTrack.render(scene,jacket,printedLeaves,0);
  if(reduce.matches||slowConnection()||!chapter||!coverReady){finish(false);return}
  // The same supplied opening shot plays for EVERY original cover, with the
  // individual jacket registered directly onto its moving front surface.
  setTimeout(()=>{if(id!==gen||!root.open||mode!=='opening')return;video.play().catch(()=>finish());armOpeningTimeout()},fromTrailer?0:120)
 }
 let trailerOpening=false;window.openPhysicalReader=async(slug,trigger)=>{if(root.open||trailerOpening)return;trailerOpening=true;readCatalog().catch(()=>{});try{if(!window.BNDBookTrailer||await window.BNDBookTrailer.beforeOpen(slug))await open(slug,trigger)}finally{trailerOpening=false}};
 window.addEventListener('v6:language-ready',()=>{if(root.open&&!engine.busy)engine.refresh()});
 let handledCloses=0;
 function cleanUp(){const url=new URL(location.href);if(url.searchParams.has('read')){url.searchParams.delete('read');url.searchParams.delete('skiptrailer');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}++gen;clearTimeout(timer);timer=0;engine.reset();video.pause();syncAmbient();root.querySelectorAll('.paper-transition-snapshot').forEach(el=>el.remove());light.removeAttribute('data-on');window.dispatchEvent(new Event('reader-close'));lastFocus?.focus?.({preventScroll:true})}
 function closeReader(){if(!root.open)return;++handledCloses;root.close();cleanUp()}
 // A queued close event from the previous book must not cancel a new opening.
 root.addEventListener('close',()=>{if(handledCloses){--handledCloses;return}if(!root.open)cleanUp()});
 root.addEventListener('cancel',e=>{e.preventDefault();closeReader()});
 q('.ir-back').onclick=closeReader;q('.ir-skip').onclick=()=>finish();prev.onclick=()=>engine.flip(-1);next.onclick=()=>engine.flip(1);chapterBtn.onclick=()=>{if(mode!=='chapter')switchMode('chapter')};artBtn.onclick=()=>{if(mode!=='art')switchMode('art')};
 fontBtn.onclick=()=>{fontStep=(fontStep+1)%3;writeSession('font',fontStep);const r=engine.size();engine.reset();paginate(r.w,r.h);nav();engine.refresh()};
 root.addEventListener('keydown',e=>{if(mode==='opening'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();engine.flip(e.key==='ArrowRight'?1:-1)}});
 window.addEventListener('resize',()=>{if(root.open&&mode==='opening'){prepareInk();GardenBookTrack.render(scene,jacket,printedLeaves,video.currentTime)}});
 document.addEventListener('visibilitychange',()=>{if(!root.open)return;if(mode==='opening'){if(document.hidden){clearTimeout(timer);timer=0;video.pause()}else{armOpeningTimeout();video.play().catch(()=>finish())}}else syncAmbient()});
 reduce.addEventListener?.('change',()=>{if(root.open&&mode==='opening'&&reduce.matches)finish(false);else syncAmbient()});
 resumeBtn.onclick=resumeReading;
 function cancelOnNavigation(){if(root.open)closeReader();else ++gen}
 window.addEventListener('hashchange',cancelOnNavigation);
 window.addEventListener('popstate',cancelOnNavigation);
 const requestedBook=new URLSearchParams(location.search).get('read');
 if(requestedBook&&/^[a-z0-9-]+$/.test(requestedBook))window.openPhysicalReader(requestedBook,null);
 window.addEventListener('pagehide',()=>{video.pause();ambient.pause()});
 document.addEventListener('click',e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const link=e.target.closest('#published-book-title-link,#books-results a[data-reader-slug],#about a[href*="/books/"]');if(!link||root.open||e.defaultPrevented)return;const slug=link.dataset.readerSlug||new URL(link.href).pathname.split('/').filter(Boolean).pop();if(!slug)return;e.preventDefault();e.stopPropagation();window.openPhysicalReader(slug,link)});
})();
