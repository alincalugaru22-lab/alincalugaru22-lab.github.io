/* Retriable, bounded JSON loading. No failed request is cached. */
window.BNDPreviewData={async json(url,valid=()=>true){let last;for(const ms of [5000,8000]){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);try{const response=await fetch(url,{signal:controller.signal,cache:"default"});if(!response.ok)throw Error("HTTP "+response.status);const data=await response.json();if(!valid(data))throw Error("Invalid preview response");return data}catch(error){last=error}finally{clearTimeout(timer)}}throw last}};
/* Hidden cinematic scenes load only when requested. Original media stay intact. */
(() => {
 'use strict';
 const stage=document.querySelector('#book');
 if(!stage)return;
 function hydrate(root){
  if(!root)return;
  const nodes=[root,...root.querySelectorAll('img[data-src],source[data-srcset],[data-poster]')];
  for(const node of nodes){
   if(node.matches('img[data-src]')){
    if(!node.closest('.catalog-cover,.memory-photo'))node.loading='eager';
    node.src=node.dataset.src;delete node.dataset.src;
   }
   if(node.matches('source[data-srcset]')){node.srcset=node.dataset.srcset;delete node.dataset.srcset;}
   if(node.hasAttribute('data-poster')){node.poster=node.dataset.poster;delete node.dataset.poster;}
  }
 }
 function warm(id){hydrate(document.getElementById(id));}
 function current(){
  const hash=location.hash.slice(1);
  if(hash&&hash!=='book')warm(hash);
  for(const section of document.querySelectorAll('.chapter[aria-hidden="false"]'))hydrate(section);
  if(['loading','opening','reveal','world'].includes(stage.dataset.phase))warm('world-scene');
 }
 function intent(event){
  const link=event.target.closest('a,button');if(!link)return;
  if(link.matches('#portal,#skip-intro')){warm('opening-film');warm('world-scene');}
  const hash=link.getAttribute('href');
  if(hash?.startsWith('#'))warm(hash.slice(1));
 }
 async function ready(root,budget=1500){
  hydrate(root);
  const image=root?.matches('img')?root:root?.querySelector('img[src]');
  if(!image||image.complete&&image.naturalWidth)return;
  await Promise.race([image.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,budget))]);
 }
 const overview=document.querySelectorAll('.site-overview img[data-src]');
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){hydrate(entry.target);observer.unobserve(entry.target);}});
  overview.forEach(image=>observer.observe(image));
 }else overview.forEach(hydrate);
 window.BNDAssets={hydrate,warm,ready};
 new MutationObserver(current).observe(stage,{subtree:true,attributes:true,attributeFilter:['data-phase','aria-hidden']});
 window.addEventListener('hashchange',current);
 for(const event of ['pointerdown','pointerover','focusin'])stage.addEventListener(event,intent,{capture:true});
 current();
})();
