(()=>{
 'use strict';
 const titles=window.BNDBookTrailerTitles||{},key='bnd-seen-book-trailers-v1';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const seen=new Set();
 try{const x=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(x))for(const slug of x)if(Object.hasOwn(titles,slug))seen.add(slug)}catch{}
 // Replay each newly approved official trailer once, without affecting other titles.
 const revisions=Object.freeze({nodia:'gold-20261222',vareth:'echo-gold-20261222',eradyn:'echo-20261222','latitude-91-inside-or-outside':'official-20261222'});
 const revisionSeenKeys=Object.freeze({nodia:'bnd-seen-nodia-gold-20261222',vareth:'bnd-seen-vareth-echo-gold-20261222',eradyn:'bnd-seen-eradyn-echo-20261222','latitude-91-inside-or-outside':'bnd-seen-latitude-91-official-20261222'});
 for(const [slug,seenKey] of Object.entries(revisionSeenKeys)){try{if(localStorage.getItem(seenKey)!=='1')seen.delete(slug)}catch{seen.delete(slug)}}
 const markSeen=slug=>{seen.add(slug);try{localStorage.setItem(key,JSON.stringify([...seen]));if(Object.hasOwn(revisionSeenKeys,slug))localStorage.setItem(revisionSeenKeys[slug],'1')}catch{}};
 let dialog,video,cover,title,status,skip,currentSlug=null,active=null;
 let preparedChapter=null;
 function getChapter(slug){const url='/published/chapters/'+slug+'.json',valid=c=>!!c&&Array.isArray(c.pages)&&c.pages.some(p=>typeof p==="string"&&p.trim());return window.BNDPreviewData?window.BNDPreviewData.json(url,valid):fetch(url).then(r=>{if(!r.ok)throw Error('Preview unavailable');return r.json()}).then(c=>{if(!valid(c))throw Error('Invalid preview response');return c})}
 function prepareReader(slug){
   const reader=document.getElementById('individual-reader');
   if(reader)window.BNDAssets?.hydrate(reader);
   const promise=getChapter(slug);promise.catch(()=>{});preparedChapter={slug,promise};
   const img=new Image();img.src='/published/covers/'+slug+'.webp';img.decode?.().catch(()=>{});
 }
 function createDialog(){
   if(dialog)return;
   dialog=document.createElement('dialog');dialog.id='bnd-book-trailer';dialog.setAttribute('aria-labelledby','bnd-trailer-title');
   dialog.innerHTML='<div class="trailer-stage"><header><h2 id="bnd-trailer-title"></h2><button class="trailer-skip" type="button">Skip trailer</button></header><div class="trailer-screen"><video controls playsinline preload="none" aria-label="Cinematic book trailer"></video><img class="trailer-ending-cover" alt=""></div><footer><p class="trailer-status" role="status">Cinematic trailer</p></footer></div>';
   document.body.append(dialog);video=dialog.querySelector('video');cover=dialog.querySelector('img');title=dialog.querySelector('h2');status=dialog.querySelector('.trailer-status');skip=dialog.querySelector('button');
   skip.onclick=()=>finish('skip');dialog.addEventListener('cancel',e=>{e.preventDefault();finish('skip')});
   video.addEventListener('playing',()=>{if(!active)return;clearTimeout(active.loadTimer);status.textContent=''});
   video.addEventListener('ended',()=>finish('ended'));
   video.addEventListener('error',()=>{if(active&&!active.finishing)finish('error')});
   video.addEventListener('waiting',()=>{if(active&&!active.finishing){status.textContent='Loading trailer…';clearTimeout(active.loadTimer);active.loadTimer=setTimeout(()=>finish('error'),4500)}});
   video.addEventListener('canplay',()=>{if(active&&!active.finishing){clearTimeout(active.loadTimer);status.textContent=''}});
   window.addEventListener('hashchange',()=>{if(active&&!active.replay)finish('navigation')});window.addEventListener('popstate',()=>{if(active&&!active.replay)finish('navigation')});
   document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)video.pause();else if(active&&!active.finishing)video.play().catch(()=>finish('error'))});
   window.addEventListener('pagehide',()=>{if(active)video.pause()});
 }
 function releaseTrailer(a){
   if(active!==a)return;
   clearTimeout(a.loadTimer);clearTimeout(a.handoffTimer);
   // Reader is already a modal when this is called during a handoff, so
   // no frame of the underlying library (or a black screen) is exposed.
   dialog.close();dialog.classList.remove('is-ending','is-leaving');
   video.removeAttribute('src');video.removeAttribute('poster');video.load();cover.removeAttribute('src');
   active=null;preparedChapter=null;
   window.dispatchEvent(new Event('bnd:book-trailer-close'));
   if(a.replay)a.trigger?.focus?.({preventScroll:true});
 }
 function finish(reason){
   if(!active)return;
   const a=active;
   if(a.finishing){if(reason==='navigation')releaseTrailer(a);return}
   a.finishing=true;clearTimeout(a.loadTimer);video.pause();status.textContent='';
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
     active={slug,replay,trigger,resolve,finishing:false,loadTimer:0};
     title.textContent=titles[slug];status.textContent='Loading trailer…';skip.textContent=replay?'Back to reading':'Skip trailer';
     cover.src='/published/covers/'+slug+'.webp';video.poster=cover.src;
     if(!replay)prepareReader(slug);
     // Honor the existing sound choice and muted autoplay when a linked page has no user gesture.
     video.muted=window.BNDSoundPreference?.enabled===false||navigator.userActivation?.isActive===false;
     dialog.showModal();window.dispatchEvent(new Event('bnd:book-trailer-open'));
     video.src='/published/trailers/'+slug+'.mp4?v='+(revisions[slug]||'2');
     active.loadTimer=setTimeout(()=>finish('error'),4500);
     video.play().catch(()=>{if(active&&!video.muted){video.muted=true;video.play().catch(()=>finish('error'))}else finish('error')});
   });
 }
 function addReplay(){
   const reader=document.getElementById('individual-reader'),options=reader?.querySelector('.ir-options');if(!options)return;
   let b=options.querySelector('.bnd-trailer-trigger');
   if(!b){b=document.createElement('button');b.type='button';b.className='bnd-trailer-trigger';b.textContent='▶ Watch trailer';b.addEventListener('click',()=>show(currentSlug,true,b));options.append(b)}
   b.hidden=!Object.hasOwn(titles,currentSlug||'');
 }
 window.addEventListener('reader-open',()=>{if(active?.finishing&&!active.replay)releaseTrailer(active);addReplay()});
 window.BNDBookTrailer={beforeOpen(slug){currentSlug=slug;if(!Object.hasOwn(titles,slug)||seen.has(slug)||reduce.matches||navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||""))return Promise.resolve(true);return show(slug)},has(slug){return Object.hasOwn(titles,slug)},chapter(slug){return preparedChapter?.slug===slug?preparedChapter.promise.catch(()=>getChapter(slug)):getChapter(slug)},handoffPending(){return !!(active?.finishing&&!active.replay)}};
})();
