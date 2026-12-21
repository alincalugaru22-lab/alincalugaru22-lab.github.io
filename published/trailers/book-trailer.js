(()=>{
 'use strict';
 const titles=window.BNDBookTrailerTitles||{},key='bnd-seen-book-trailers-v1';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const seen=new Set();
 try{const x=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(x))for(const slug of x)if(Object.hasOwn(titles,slug))seen.add(slug)}catch{}
 const markSeen=slug=>{seen.add(slug);try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}};
 let dialog,video,cover,title,status,skip,currentSlug=null,active=null;
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
 async function finish(reason){
   if(!active||active.finishing)return;
   const a=active;a.finishing=true;clearTimeout(a.loadTimer);video.pause();
   if(reason==='ended'&&!reduce.matches){status.textContent='';dialog.classList.add('is-ending');await sleep(330)}
   if(reason!=='navigation'){dialog.classList.add('is-leaving');if(!reduce.matches)await sleep(reason==='ended'?250:100)}
   if(reason==='ended'||reason==='skip')markSeen(a.slug);
   dialog.close();dialog.classList.remove('is-ending','is-leaving');video.removeAttribute('src');video.removeAttribute('poster');video.load();cover.removeAttribute('src');
   active=null;window.dispatchEvent(new Event('bnd:book-trailer-close'));
   if(a.replay)a.trigger?.focus?.({preventScroll:true});
   a.resolve(reason!=='navigation');
 }
 function show(slug,replay=false,trigger=null){
   if(active||!Object.hasOwn(titles,slug))return Promise.resolve(true);
   createDialog();
   return new Promise(resolve=>{
     active={slug,replay,trigger,resolve,finishing:false,loadTimer:0};
     title.textContent=titles[slug];status.textContent='Loading trailer…';skip.textContent=replay?'Back to reading':'Skip trailer';
     cover.src='/published/covers/'+slug+'.webp';video.poster=cover.src;
     // Honor the existing sound choice and muted autoplay when a linked page has no user gesture.
     video.muted=window.BNDSoundPreference?.enabled===false||navigator.userActivation?.isActive===false;
     dialog.showModal();window.dispatchEvent(new Event('bnd:book-trailer-open'));
     video.src='/published/trailers/'+slug+'.mp4';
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
 window.addEventListener('reader-open',addReplay);
 window.BNDBookTrailer={beforeOpen(slug){currentSlug=slug;if(!Object.hasOwn(titles,slug)||seen.has(slug)||reduce.matches)return Promise.resolve(true);return show(slug)},has(slug){return Object.hasOwn(titles,slug)}};
})();
