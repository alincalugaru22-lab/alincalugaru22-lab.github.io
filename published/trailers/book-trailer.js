(()=>{
 'use strict';
 const titles=window.BNDBookTrailerTitles||{},key='bnd-seen-book-trailers-v1';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const slowConnection=()=>navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'');
 const directReading=slug=>{const query=new URLSearchParams(location.search);return query.get('read')===slug&&query.get('skiptrailer')==='1'};
 // Allow slower connections to buffer without an infinite wait, and never
 // let a timer from a previous trailer affect the next title.
 const clearLoad=a=>{if(a){clearTimeout(a.loadTimer);a.loadTimer=0}};
 function armLoad(a){
   if(active!==a||a.finishing||a.failed||document.hidden||a.loadTimer)return;
   status.textContent='Loading trailer…';
   a.loadTimer=setTimeout(()=>{if(active===a&&!a.finishing&&!document.hidden)finish('error')},slowConnection()?24000:12000);
 }
 function play(a){
   if(active!==a||a.finishing||document.hidden)return;
   armLoad(a);
   video.play().catch(error=>{
     if(active!==a||a.finishing||document.hidden)return;
     if(error?.name==='AbortError'){clearLoad(a);return}
     if(!video.muted){video.muted=true;video.play().catch(()=>{if(active===a&&!a.finishing&&!document.hidden)finish('error')})}
     else finish('error');
   });
 }
 function suspend(){const a=active;if(!a||a.finishing||a.suspended)return;a.suspended=true;clearLoad(a);a.resumeOnVisible=a.resumeOnVisible||!video.paused;video.pause()}
 function resume(){const a=active;if(!a||a.finishing||document.hidden)return;a.suspended=false;if(!a.resumeOnVisible)return;a.resumeOnVisible=false;play(a)}

 const seen=new Set();
 try{const x=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(x))for(const slug of x)if(Object.hasOwn(titles,slug))seen.add(slug)}catch{}
 // Replay each newly approved official trailer once, without affecting other titles.
 const revisions=Object.freeze({'return-to-the-first-age':'official-60s-20270102-firstage',atherion:'official-charon-60s-20270101-atherion',karveth:'official-continuous-v3-60s-20261231-karveth',herythan:'official-charon-60s-20261231-herythan',thareon:'official-fluid-60s-20261231',kryvan:'official-fluid-60s-20261231',zirat:'official-60s-20261230','pact-with-ailo':'official-30s-20261229','veritasis':'official-30s-20261229','my-genius-partner-is-terror':'official-30s-20261229','fuck-earth':'official-30s-20261229','the-spark-code':'original-narrator-20261228','le-code-de-letincelle':'fr-native-20261228','h2l1-happiness-formula':'cinematic-30s-20261228',nodia:'official-charon-60s-20270101-nodia',vareth:'echo-gold-20261222',eradyn:'echo-20261222','latitude-91-inside-or-outside':'official-charon-60s-20270101-latitude1'});
 const revisionSeenKeys=Object.freeze({'return-to-the-first-age':'bnd-seen-return-to-the-first-age-official-60s-20270102-firstage',atherion:'bnd-seen-atherion-official-charon-60s-20270101-atherion',karveth:'bnd-seen-karveth-official-continuous-v3-60s-20261231-karveth',herythan:'bnd-seen-herythan-official-charon-60s-20261231-herythan',thareon:'bnd-seen-thareon-official-fluid-60s-20261231',kryvan:'bnd-seen-kryvan-official-fluid-60s-20261231',zirat:'bnd-seen-zirat-official-60s-20261230','pact-with-ailo':'bnd-seen-pact-with-ailo-official-30s-20261229','veritasis':'bnd-seen-veritasis-official-30s-20261229','my-genius-partner-is-terror':'bnd-seen-my-genius-official-30s-20261229','fuck-earth':'bnd-seen-fuck-earth-official-30s-20261229','the-spark-code':'bnd-seen-the-spark-code-original-narrator-20261228','le-code-de-letincelle':'bnd-seen-le-code-de-letincelle-fr-native-20261228','h2l1-happiness-formula':'bnd-seen-h2l1-cinematic-30s-20261228',nodia:'bnd-seen-nodia-official-charon-60s-20270101-nodia',vareth:'bnd-seen-vareth-echo-gold-20261222',eradyn:'bnd-seen-eradyn-echo-20261222','latitude-91-inside-or-outside':'bnd-seen-latitude-91-official-charon-60s-20270101-latitude1'});
 for(const [slug,seenKey] of Object.entries(revisionSeenKeys)){try{if(localStorage.getItem(seenKey)!=='1')seen.delete(slug)}catch{seen.delete(slug)}}
 const markSeen=slug=>{seen.add(slug);try{localStorage.setItem(key,JSON.stringify([...seen]));if(Object.hasOwn(revisionSeenKeys,slug))localStorage.setItem(revisionSeenKeys[slug],'1')}catch{}};
 let dialog,video,cover,title,status,skip,retry,read,active=null;
 let preparedChapter=null;
 function getChapter(slug){const url='/published/chapters/'+slug+'.json?v='+ (slug==='moki-pip-the-last-christmas-light'?'christmas-art-20261225':'free15-r2'),valid=c=>!!c&&Array.isArray(c.pages)&&c.pages.some(p=>typeof p==="string"&&p.trim());return window.BNDPreviewData?window.BNDPreviewData.json(url,valid):fetch(url).then(r=>{if(!r.ok)throw Error('Preview unavailable');return r.json()}).then(c=>{if(!valid(c))throw Error('Invalid preview response');return c})}
 function prepareReader(slug){
   const reader=document.getElementById('individual-reader');
   if(reader)window.BNDAssets?.hydrate(reader);
   const promise=getChapter(slug);promise.catch(()=>{});preparedChapter={slug,promise};
   const img=new Image();img.src='/published/covers/'+slug+'.webp';img.decode?.().catch(()=>{});
 }
 function createDialog(){
   if(dialog)return;
   dialog=document.createElement('dialog');dialog.id='bnd-book-trailer';dialog.setAttribute('aria-labelledby','bnd-trailer-title');
   dialog.innerHTML='<div class="trailer-stage"><header><h2 id="bnd-trailer-title"></h2><button class="trailer-skip" type="button">Skip trailer</button></header><div class="trailer-screen"><video controls playsinline preload="none" aria-label="Cinematic book trailer"></video><img class="trailer-ending-cover" alt=""></div><footer><p class="trailer-status" role="status">Cinematic trailer</p><div class="bnd-caption-controls"></div><button class="trailer-retry" type="button" hidden>Retry trailer</button><button class="trailer-read" type="button">Read free preview</button></footer></div>';
   document.body.append(dialog);video=dialog.querySelector('video');cover=dialog.querySelector('img');title=dialog.querySelector('h2');status=dialog.querySelector('.trailer-status');skip=dialog.querySelector('button');retry=dialog.querySelector('.trailer-retry');read=dialog.querySelector('.trailer-read');read.onclick=()=>{const a=active;if(!a)return;const slug=a.slug;const reader=document.getElementById('individual-reader');markSeen(slug);releaseTrailer(a);a.resolve(true);if(reader?.open)return;const trigger=[...document.querySelectorAll('.bnd-read-choice[data-reader-slug]')].find(x=>x.dataset.readerSlug===slug);if(window.openPhysicalReader)window.openPhysicalReader(slug,trigger);else location.href='/books/'+slug+'/';};retry.onclick=()=>{const a=active;if(!a||a.finishing)return;retry.hidden=true;a.failed=false;video.load();play(a)};
   skip.onclick=()=>finish('skip');dialog.addEventListener('cancel',e=>{e.preventDefault();finish('skip')});
   video.addEventListener('playing',()=>{if(!active||active.finishing)return;if(document.hidden){suspend();return}active.started=true;dialog.classList.remove('is-ending');clearLoad(active);status.textContent=''});
   video.addEventListener('play',()=>{if(active&&video.readyState<3)armLoad(active)});
   video.addEventListener('pause',()=>{if(active){clearLoad(active);if(!document.hidden&&!active.finishing&&!active.failed)status.textContent=''}});

   video.addEventListener('ended',()=>{const a=active;if(!a)return;if(!a.replay||a.inReader){finish('ended');return}clearLoad(a);markSeen(a.slug);dialog.classList.add('is-ending');status.textContent=window.BNDRefinement?.t('Preview ready')||'Your free preview is ready';read.focus({preventScroll:true});});
   video.addEventListener('error',()=>{if(active&&!active.finishing&&video.error)finish('error')});
   for(const event of ['waiting','stalled'])video.addEventListener(event,()=>{if(active&&!video.paused)armLoad(active)});
   video.addEventListener('canplay',()=>{if(active&&!active.finishing&&video.paused&&active.started){clearLoad(active);status.textContent=''}});

   window.addEventListener('hashchange',()=>{if(active)finish('navigation')});window.addEventListener('popstate',()=>{if(active)finish('navigation')});
   document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()});
   window.addEventListener('pagehide',suspend);
   window.addEventListener('pageshow',resume);
 }
 function releaseTrailer(a){
   if(active!==a)return;
   clearLoad(a);clearTimeout(a.handoffTimer);
   // Reader is already a modal when this is called during a handoff, so
   // no frame of the underlying library (or a black screen) is exposed.
   dialog.close();dialog.classList.remove('is-ending','is-leaving');
   active=null;preparedChapter=null;
   window.BNDTrailerCaptions?.detach(video);video.removeAttribute('src');video.removeAttribute('poster');video.load();cover.removeAttribute('src');
   window.dispatchEvent(new Event('bnd:book-trailer-close'));
   if(a.replay)a.trigger?.focus?.({preventScroll:true});
 }
 function finish(reason){
   if(!active)return;
   const a=active;
   if(a.finishing){if(reason==='navigation')releaseTrailer(a);return}
   if(reason==='error'&&a.replay){a.failed=true;clearLoad(a);video.pause();status.textContent=a.inReader?'Trailer unavailable. Retry or return to reading.':'Trailer unavailable. Retry or return to books.';retry.hidden=false;return}
   a.finishing=true;clearLoad(a);video.pause();status.textContent='';
   if(reason==='ended'||reason==='skip')markSeen(a.slug);
   if(reason==='navigation'||a.replay){releaseTrailer(a);a.resolve(reason!=='navigation');return}
   // Retain the final frame until the original reader is ready behind it.
   // There is no artificial end-of-film pause or fade-to-black.
   if(reason==='error')dialog.classList.add('is-ending');
   a.handoffTimer=setTimeout(()=>releaseTrailer(a),15000);
   a.resolve(true);
 }
 function show(slug,replay=false,trigger=null){
   if(active||!Object.hasOwn(titles,slug))return Promise.resolve(true);
   createDialog();
   return new Promise(resolve=>{
     const inReader=!!document.getElementById('individual-reader')?.open;
     read.hidden=inReader;
     active={slug,replay,trigger,inReader,resolve,finishing:false,loadTimer:0,started:false,resumeOnVisible:false,failed:false};retry.hidden=true;
     const translate=key=>window.BNDRefinement?.t(key)||key;
     read.textContent=translate('Read free preview');
     title.textContent=titles[slug];status.textContent='Loading trailer…';
     skip.textContent=translate(inReader?'Back to reading':replay?'Back to books':'Skip trailer');
     cover.src='/published/covers/'+slug+'.webp';video.poster=slug==='return-to-the-first-age'?'/published/trailers/return-to-the-first-age-poster.jpg?v=official-60s-20270102-firstage':slug==='nodia'?'/published/trailers/nodia-gold-poster.jpg?v=official-charon-60s-20270101-nodia':cover.src;
     if(!replay)prepareReader(slug);
     // Honor the existing sound choice and muted autoplay when a linked page has no user gesture.
     video.muted=window.BNDSoundPreference?.enabled===false||navigator.userActivation?.isActive===false;
     dialog.showModal();skip.focus({preventScroll:true});window.dispatchEvent(new Event('bnd:book-trailer-open'));
     video.src='/published/trailers/'+slug+'.mp4?v='+(revisions[slug]||'2');
     window.BNDTrailerCaptions?.attach(video,slug,dialog.querySelector('.bnd-caption-controls'));
     if(document.hidden)active.resumeOnVisible=true;else play(active);
   });
 }
 window.addEventListener('reader-open',()=>{if(active?.finishing&&!active.replay)releaseTrailer(active)});
 window.BNDBookTrailer={beforeOpen(){return Promise.resolve(true)},watch(slug,trigger){return show(slug,true,trigger)},has(slug){return Object.hasOwn(titles,slug)},chapter(slug){return preparedChapter?.slug===slug?preparedChapter.promise.catch(()=>getChapter(slug)):getChapter(slug)},handoffPending(){return !!(active?.finishing&&!active.replay)}};
// A trailer is launched only by a visible Watch trailer action or its shareable URL.
 document.addEventListener('click',event=>{
   if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.defaultPrevented)return;
   const link=event.target.closest('a[data-trailer-slug]'),slug=link?.dataset.trailerSlug;
   if(!slug||!Object.hasOwn(titles,slug))return;
   event.preventDefault();show(slug,true,link);
 });
 function openSharedTrailer(){
   const url=new URL(location.href),slug=url.searchParams.get('watch');
   if(!slug||!Object.hasOwn(titles,slug)||url.searchParams.has('read'))return;
   url.searchParams.delete('watch');history.replaceState(history.state,'',url.pathname+url.search+url.hash);
   const link=[...document.querySelectorAll('a[data-trailer-slug]')].find(a=>a.dataset.trailerSlug===slug);
   show(slug,true,link);
   // Some browsers move focus to the hash target after the initial paint.
   // Repair only the initial focus loss, never a choice inside the dialog.
   const restore=()=>requestAnimationFrame(()=>{
     if(dialog.open && active?.slug===slug && document.activeElement===document.body)
       skip.focus({preventScroll:true});
   });
   skip.addEventListener('focusout',restore,{once:true});
   if(document.readyState!=='complete')window.addEventListener('load',restore,{once:true});
   restore();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',openSharedTrailer,{once:true});else openSharedTrailer();
})();
