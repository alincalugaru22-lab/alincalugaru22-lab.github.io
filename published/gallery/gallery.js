(()=>{'use strict';
const $=id=>document.getElementById(id),garden=$('garden-film'),dialog=$('book-dialog');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),media='/literary/portals/';
let books=[],selected=null,trigger=null,active=window.parent===window,page=0;
const PAGE_SIZE=5,grid=$('book-grid'),prev=$('gallery-prev'),next=$('gallery-next'),range=$('gallery-range');
let gardenMotion=!reduce.matches&&!navigator.connection?.saveData, motionOverride=false,playTicket=0;
const canMotion=()=>active&&!document.hidden;
garden.muted=true;garden.defaultMuted=true;garden.playsInline=true;garden.loop=true;
function gardenLabel(){const on=gardenMotion;const control=$('garden-motion');const label=on?'Pause animation':'Play animation';control.textContent=label;control.setAttribute('aria-label',label);control.setAttribute('aria-pressed',String(on))}
function playGarden(){
 gardenLabel();const ticket=++playTicket;
 if(!gardenMotion||!canMotion()){garden.pause();return;}
 if(!garden.getAttribute('src')){garden.src=media+'published-waterfall-28.mp4';garden.preload='auto'}
 if(!garden.paused)return;
 garden.play().catch(()=>{if(ticket!==playTicket||!canMotion()||!gardenMotion)return;gardenMotion=false;gardenLabel();garden.removeAttribute('data-ready')});
}
garden.addEventListener('playing',()=>{if(canMotion()&&gardenMotion)garden.setAttribute('data-ready','');else garden.pause()});
garden.addEventListener('error',()=>{garden.removeAttribute('data-ready');gardenMotion=false;gardenLabel()});
$('garden-motion').addEventListener('click',()=>{motionOverride=true;gardenMotion=!gardenMotion;if(gardenMotion&&garden.error){garden.removeAttribute('src');garden.load()}playGarden()});
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='bnd:published-gallery-active')return;active=!!e.data.active;if(!active&&dialog.open)dialog.close();playGarden()});
document.addEventListener('visibilitychange',playGarden);
reduce.addEventListener('change',()=>{if(!motionOverride)gardenMotion=!reduce.matches&&!navigator.connection?.saveData;playGarden()});
window.addEventListener('pagehide',()=>garden.pause());
function orderedBooks(raw){
 const seen=new Set(),result=[];
 for(const book of raw){
  const key=book.series?.path;
  if(!key){result.push(book);continue}
  if(seen.has(key))continue;
  seen.add(key);
  // Keep the catalogue's original order of first appearances, but put the
  // volumes of every series together in canonical numerical order.
  result.push(...raw.filter(b=>b.series?.path===key).sort((a,b)=>(a.series.number??Infinity)-(b.series.number??Infinity)));
 }
 return result;
}
function renderPage(target,button=null){
 const final=Math.max(0,Math.ceil(books.length/PAGE_SIZE)-1);
 page=Math.max(0,Math.min(final,target));
 const first=page*PAGE_SIZE,visible=books.slice(first,first+PAGE_SIZE),fragment=document.createDocumentFragment();
 for(const b of visible)fragment.append(bookButton(b,false));
 grid.replaceChildren(fragment);grid.dataset.count=String(visible.length);
 range.textContent=books.length?(first+1)+'–'+(first+visible.length)+' / '+books.length:'';
 prev.disabled=page===0;next.disabled=page===final;
 if(button?.disabled)(button===prev?next:prev).focus({preventScroll:true});
}
prev.onclick=()=>renderPage(page-1,prev);next.onclick=()=>renderPage(page+1,next);
$('gallery-scroll').addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='Home'||e.key==='End'){
  e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?Math.ceil(books.length/PAGE_SIZE)-1:page+(e.key==='ArrowRight'?1:-1);
  const old=e.target.closest('.book-button');renderPage(n);
  if(old)grid.querySelector('.book-button')?.focus({preventScroll:true});
 }
});
let swipeStart=null,suppressClick=false;
grid.addEventListener('touchstart',e=>{const t=e.touches[0];swipeStart=e.touches.length===1?{x:t.clientX,y:t.clientY}:null;},{passive:true});
grid.addEventListener('touchend',e=>{if(!swipeStart)return;const t=e.changedTouches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>40&&Math.abs(dx)>1.3*Math.abs(dy)){suppressClick=true;renderPage(page+(dx<0?1:-1));setTimeout(()=>suppressClick=false,350)}},{passive:true});
grid.addEventListener('touchcancel',()=>{swipeStart=null},{passive:true});
grid.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation()}},true);
const readURL=b=>'/?read='+encodeURIComponent(b.slug)+'&skiptrailer=1#library';
function cover(b,lazy=true,full=false){const node=document.createElement('span');node.className='book3d';const img=new Image();img.src='/published/covers/'+b.slug+'.webp';img.alt=b.title;img.width=320;img.height=480;img.decoding='async';if(!full){if(lazy)img.loading='lazy';img.srcset='/published/covers/'+b.slug+'-256.webp 256w, /published/covers/'+b.slug+'.webp 680w';img.sizes='(max-width: 650px) 19vw, 128px';}node.append(img);return node}
function bookButton(b,lazy=true){const btn=document.createElement('button');btn.className='book-button';btn.type='button';btn.setAttribute('aria-label','Open '+b.title);const art=cover(b,lazy);art.querySelector('img').alt='';btn.append(art);btn.onclick=()=>openBook(b,btn);return btn}
async function buildCollection(){const response=await fetch('/published/reader-data.json',{cache:'no-cache'});if(!response.ok)throw Error('Catalogue unavailable');books=orderedBooks(await response.json());renderPage(0);$('book-count').textContent=books.length+' published titles';}
const markets={us:['United States','com'],gb:['United Kingdom','co.uk'],fr:['France','fr'],de:['Germany','de'],it:['Italy','it'],es:['Spain','es'],ca:['Canada','ca'],au:['Australia','com.au'],ie:['Ireland','ie'],be:['Belgium','com.be'],nl:['Netherlands','nl'],pl:['Poland','pl'],se:['Sweden','se'],jp:['Japan','co.jp'],in:['India','in'],br:['Brazil','com.br'],mx:['Mexico','com.mx'],sg:['Singapore','sg'],za:['South Africa','co.za'],sa:['Saudi Arabia','sa'],ae:['United Arab Emirates','ae'],eg:['Egypt','eg'],tr:['Türkiye','com.tr']};
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}};
function chooseBuy(){const key=$('amazon-store').value,market=markets[key],link=$('buy-link');if(!selected)return;const real=selected.editions?.length?selected.editions:[{url:selected.buy}];const direct=key==='original'?selected.buy:real.find(e=>host(e.url)==='amazon.'+market?.[1])?.url;if(direct){link.href=direct;link.textContent='Buy on '+host(direct).replace('amazon.','Amazon.');link.title='Published edition in this marketplace'}else if(market){link.href='https://www.amazon.'+market[1]+'/s?k='+encodeURIComponent(selected.title+' Alin Alex Calugaru');link.textContent='Find on Amazon.'+market[1];link.title='Search this marketplace for the exact published book; availability varies'}else{link.href=selected.buy;link.textContent='Buy on Amazon'}}
function openBook(b,btn){selected=b;trigger=btn;$('focus-book').replaceChildren(cover(b,false,true));dialog.setAttribute('aria-label',b.title);const sel=$('amazon-store');sel.replaceChildren(new Option(host(b.buy).replace('amazon.','Amazon.')+' · Published edition','original'));for(const [key,[country]] of Object.entries(markets))sel.append(new Option(country,key));sel.value='original';$('read-link').href=readURL(b);chooseBuy();dialog.showModal();$('close-book').focus({preventScroll:true})}
$('amazon-store').onchange=chooseBuy;$('close-book').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});dialog.addEventListener('close',()=>{trigger?.focus({preventScroll:true});selected=null});

buildCollection().catch(e=>{console.error(e);$('book-count').textContent='Catalogue unavailable — reload to try again';const a=document.createElement('a');a.textContent='Browse all published books';a.href='/books/';a.target='_top';$('book-grid').append(a)});
// Tell the parent when the content and its message listener are ready.
gardenLabel();if(window.parent!==window)window.parent.postMessage({type:'bnd:published-gallery-ready'},location.origin);else playGarden();
})();
