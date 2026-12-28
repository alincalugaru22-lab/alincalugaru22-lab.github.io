(()=>{
  const books = [{"title":"The Spark Code","slug":"the-spark-code","url":"./books/the-spark-code/","genre":"English · Romance, speculative fiction"},{"title":"H2L1 — Happiness Formula","slug":"h2l1-happiness-formula","url":"./books/h2l1-happiness-formula/","genre":"English · Romance"},{"title":"Fuck… Earth!","slug":"fuck-earth","url":"./books/fuck-earth/","genre":"English · Speculative fiction"},{"title":"My Genius Partner Is Terror","slug":"my-genius-partner-is-terror","url":"./books/my-genius-partner-is-terror/","genre":"English · Speculative fiction"},{"title":"Veritasis","slug":"veritasis","url":"./books/veritasis/","genre":"English · Mystery, speculative fiction"},{"title":"Pact with AILO","slug":"pact-with-ailo","url":"./books/pact-with-ailo/","genre":"English · Speculative fiction"},{"title":"Zidarun Duat","slug":"zidarun-duat","url":"./books/zidarun-duat/","genre":"English · Mystery, speculative fiction"},{"title":"The Last Step. The First Trace.","slug":"the-last-step-the-first-trace","url":"./books/the-last-step-the-first-trace/","genre":"English · Reflection"},{"title":"Overpark","slug":"overpark","url":"./books/overpark/","genre":"English · Technology"},{"title":"UTCN","slug":"utcn","url":"./books/utcn/","genre":"English · Technology"},{"title":"Le Code de l’Étincelle","slug":"le-code-de-letincelle","url":"./books/le-code-de-letincelle/","genre":"Français · Romance, speculative fiction"},{"title":"Moki and the Flower on the Hill","slug":"moki-and-the-flower-on-the-hill","url":"./books/moki-and-the-flower-on-the-hill/","genre":"English · Children’s books"},{"title":"The 13th 10.03","slug":"the-13th-10-03","url":"./books/the-13th-10-03/","genre":"English · Mystery, speculative fiction"},{"title":"Return to the First Age","slug":"return-to-the-first-age","url":"./books/return-to-the-first-age/","genre":"English · Reflection"},{"title":"Mufilo","slug":"mufilo","url":"./books/mufilo/","genre":"English · Children’s books"},{"title":"LATITUDE 91° — Inside or Outside?","slug":"latitude-91-inside-or-outside","url":"./books/latitude-91-inside-or-outside/","genre":"English · Speculative fiction"},{"title":"NODIA","slug":"nodia","url":"./books/nodia/","genre":"English · Speculative fiction"},{"title":"VARETH","slug":"vareth","url":"./books/vareth/","genre":"English · Speculative fiction"},{"title":"My Angel, My Problem","slug":"my-angel-my-problem","url":"./books/my-angel-my-problem/","genre":"English · Romance, speculative fiction"},{"title":"ERADYN","slug":"eradyn","url":"./books/eradyn/","genre":"English · Science fiction"},{"title":"ZIRAT","slug":"zirat","url":"./books/zirat/","genre":"English · Science fiction"},{"title":"Moki & Pip — The Carrot Map","slug":"moki-pip-the-carrot-map","url":"./books/moki-pip-the-carrot-map/","genre":"English · Children’s fiction"},{"title":"Moki & Pip — The Sneezing Wood","slug":"moki-pip-the-sneezing-wood","url":"./books/moki-pip-the-sneezing-wood/","genre":"English · Children’s fiction"},{"title":"Pact with AILO 2","slug":"pact-with-ailo-2","url":"./books/pact-with-ailo-2/","genre":"English · Comedy"},{"title":"A Thousand Lies About Salvation","slug":"atlas","url":"./books/atlas/","genre":"English · Science fiction thriller"},{"title":"L.O.V.E Sir!","slug":"love-sir","url":"./books/love-sir/","genre":"English · Military comedy"},{"title":"Christmas, Uninvited","slug":"christmas-uninvited","url":"./books/christmas-uninvited/","genre":"English · Romantic comedy"},{"title":"Moki & Pip — The Last Christmas Light","slug":"moki-pip-the-last-christmas-light","url":"./books/moki-pip-the-last-christmas-light/","genre":"English · Children’s fiction"},{"title":"KRYVAN","slug":"kryvan","url":"./books/kryvan/","genre":"English · Science fiction"},{"title":"THAREON","slug":"thareon","url":"./books/thareon/","genre":"English · Science fiction"},{"title":"HERYTHAN","slug":"herythan","url":"./books/herythan/","genre":"English · Science fiction"},{"title":"KARVETH","slug":"karveth","url":"./books/karveth/","genre":"English · Science fiction"},{"title":"The Universe That Died Twice","slug":"the-universe-that-died-twice","url":"./books/the-universe-that-died-twice/","genre":"English · Science fiction"},{"title":"How to Break Up in Public","slug":"how-to-break-up-in-public","url":"./books/how-to-break-up-in-public/","genre":"English · Romantic comedy"},{"title":"ENGAGED BY TYPO","slug":"engaged-by-typo","url":"./books/engaged-by-typo/","genre":"English · Romantic comedy"},{"title":"THE DEATH FILTER","slug":"the-death-filter","url":"./books/the-death-filter/","genre":"English · Science fiction thriller"},{"title":"ATHERION","slug":"atherion","url":"./books/atherion/","genre":"English · Science fiction"},{"title":"ELYNDAR","slug":"elyndar","url":"./books/elyndar/","genre":"English · Science fiction"},{"title":"DEBRIS HORIZON","slug":"debris-horizon","url":"./books/debris-horizon/","genre":"English · Science fiction thriller"},{"title":"VOID WARRANT","slug":"void-warrant","url":"./books/void-warrant/","genre":"English · Science fiction thriller"},{"title":"LYRANTH","slug":"lyranth","url":"./books/lyranth/","genre":"English · Science fiction"},{"title":"ORYNDAL","slug":"oryndal","url":"./books/oryndal/","genre":"English · Science fiction"}];
 const section=document.querySelector('#library');if(!section||section.hasAttribute('data-gallery'))return;
 const q=s=>section.querySelector(s),scene=q('#published-scene'),film=q('#published-film'),ambient=q('#published-ambient'),inscription=q('.published-inscription'),skip=q('#published-skip'),prev=q('#published-prev'),next=q('#published-next'),count=q('#published-count'),title=q('#published-book-title-link'),status=q('#published-status'),controls=q('.published-reading-actions');
 const host=document.createElement('div');host.id='published-spread';host.className='physical-spread';host.tabIndex=0;host.setAttribute('role','group');host.setAttribute('aria-label','Open book catalogue. Swipe or use Next and Previous.');
 host.innerHTML='<div class="photo-pages" aria-hidden="true"><div class="photo-leaf"></div><div class="photo-leaf"></div></div><canvas aria-hidden="true"></canvas>';scene.append(host);
 const leaves=host.querySelectorAll('.photo-leaf'),art=new Map(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const geometry={x:24/720,y:445/1280,w:336/720,h:531/1280};
 let active=false,state='closed',index=0,serial=0,timeout=0,preserve=false,openedOnce=false;
 function source(i){return './published/covers/'+books[i].slug+'.webp'}
 function preload(i){for(const j of [i-2,i-1,i,i+1,i+2])if(j>=0&&j<books.length&&!art.has(j))PhysicalBook.image(source(j)).then(im=>{art.set(j,im);if(!engine.busy&&state==='open')engine.refresh()}).catch(()=>{})}
 function coverPage(w,h,i,side,ink=false){const paint=(c,W,H)=>{
    if(i<0){c.textAlign='center';c.fillStyle='#77522c';c.font='bold '+Math.max(11,W*.075)+'px Georgia';c.fillText('ALIN ALEX',W/2,H*.35,W*.88);c.fillText('CALUGARU',W/2,H*.42,W*.88);c.font='bold '+Math.max(15,W*.10)+'px Georgia';c.fillText('Published',W/2,H*.59);c.fillText('Books',W/2,H*.66);return}
    const im=art.get(i);if(im){c.save();c.shadowColor='#39230d66';c.shadowBlur=3;c.shadowOffsetY=2;PhysicalBook.contain(c,im,W*.075,H*.045,W*.85,H*.91);c.restore()}
    else {c.font='bold '+Math.max(10,W*.065)+'px Georgia';c.textAlign='center';c.fillStyle='#644521';c.fillText(books[i].title,W/2,H*.5,W*.88)}
 };return ink?PhysicalBook.ink(w,h,paint):PhysicalBook.page(w,h,side,paint)}
 function getSpread(w,h,d,ink=false){const i=index+d;return [coverPage(w,h,i-1,'left',ink),coverPage(w,h,i,'right',ink)]}
 function showLeaf(el,i){
   if(el.dataset.page===String(i))return;el.dataset.page=String(i);el.replaceChildren();
   if(i<0){const div=document.createElement('div');div.className='photo-frontmatter';div.innerHTML='<span>ALIN ALEX<br>CALUGARU</span><strong>Published<br>Books</strong>';el.append(div);return}
   const im=new Image();im.src=source(i);im.alt="Cover of "+books[i].title+" by Alin Alex Călugăru"+(typeof books[i].genre==="string"&&books[i].genre.includes(" · ")?" — "+books[i].genre.split(" · ").slice(1).join(" · "):"");im.draggable=false;el.append(im);
 }
 
 // The curl engine already ignores input while locked. Native disabled
 // during each turn drops keyboard focus, so reserve it for the two ends.
 function syncNavigation(){
  controls.setAttribute("aria-busy", String(engine.busy));
  if(engine.busy)return;
  const first=index===0,last=index===books.length-1;
  if(!first)prev.disabled=false;
  if(!last)next.disabled=false;
  if(first&&document.activeElement===prev)next.focus({preventScroll:true});
  if(last&&document.activeElement===next)prev.focus({preventScroll:true});
  if(first)prev.disabled=true;
  if(last)next.disabled=true;
 }
 function sync(){
  if(!active)return;
  const b=books[index];showLeaf(leaves[0],index-1);showLeaf(leaves[1],index);title.textContent=b.title;title.href=b.url;title.dataset.readerSlug=b.slug;count.textContent=(index+1)+' / '+books.length;syncNavigation();status.textContent=b.title+', '+(index+1)+' of '+books.length;preload(index)
 }
 const engine=PhysicalBook.make(host,{photo:geometry,getSpread,getInkSpread:(w,h,d)=>getSpread(w,h,d,true),canTurn:d=>active&&state==='open'&&index+d>=0&&index+d<books.length,onTurn:d=>{index+=d;sync()},onBusy:b=>{host.toggleAttribute('data-turning',b);sync()},onClick:side=>{const i=side==='left'?index-1:index;if(i>=0)window.openPhysicalReader?.(books[i].slug,host)}});
 function setState(v){if(v==='open'){openedOnce=true;GardenBookTrack.clear(inscription,leaves);}state=v;section.dataset.bookState=v;controls.inert=v!=='open';host.inert=v!=='open';skip.textContent=v==='closed'?'Open book':'Skip opening';if(v==='open'){sync();requestAnimationFrame(()=>engine.refresh())}else if(v==='closed')requestAnimationFrame(()=>{if(state==='closed')GardenBookTrack.render(scene,inscription,leaves,0)})}
 function finish(){if(!active||state==='open')return;++serial;clearTimeout(timeout);film.pause();setState('open');engine.refresh();
   if(!reduce.matches&&!document.hidden)ambient.play().catch(()=>{});
 }
 async function open(){if(!active||state!=='closed')return;const entry=serial;setState('opening');film.removeAttribute('data-ready');inscription.removeAttribute('data-moving');film.currentTime=0;film.playbackRate=1;GardenBookTrack.render(scene,inscription,leaves,0);
   const portrait=q('.published-author-cover__portrait');if(portrait?.decode){try{await portrait.decode()}catch{}}if(!active||state!=='opening'||entry!==serial)return;
   if(reduce.matches){finish();return}film.play().catch(()=>finish());timeout=setTimeout(()=>{if(!film.hasAttribute('data-ready'))finish()},3200)
 }
 film.addEventListener('playing',()=>{if(!active||state!=='opening'){film.pause();return;}film.setAttribute('data-ready','');GardenBookTrack.render(scene,inscription,leaves,film.currentTime);clearTimeout(timeout)});
 SurfaceTrack.follow(film,t=>{if(active&&state==='opening')GardenBookTrack.render(scene,inscription,leaves,t)});
 window.addEventListener('resize',()=>{if(active&&state!=='open')GardenBookTrack.render(scene,inscription,leaves,state==='closed'?0:film.currentTime)});
 film.addEventListener('ended',finish);film.addEventListener('error',finish);
 ambient.addEventListener('playing',()=>{if(!active||state!=='open'||reduce.matches){ambient.pause();return;}ambient.setAttribute('data-ready','')});
 q('#published-open-hit').addEventListener('click',open);skip.onclick=()=>state==='opening'?finish():open();
 prev.onclick=()=>engine.flip(-1);next.onclick=()=>engine.flip(1);
 q('#published-index').addEventListener('click',()=>{preserve=state==='open'});
 function check(){const visible=section.getAttribute('aria-hidden')==='false'&&location.hash==='#library';
   if(visible&&!active){active=true;sync();
    if(preserve||openedOnce){preserve=false;setState('open');if(!reduce.matches)ambient.play().catch(()=>{});return}
    setState('closed');inscription.removeAttribute('data-moving');const id=++serial;setTimeout(()=>{if(id===serial&&active)open()},120)
   }else if(!visible&&active){active=false;++serial;clearTimeout(timeout);film.pause();ambient.pause();engine.reset();if(!preserve&&!openedOnce){index=0;setState('closed');film.removeAttribute('data-ready');ambient.removeAttribute('data-ready');film.currentTime=0;ambient.currentTime=0;inscription.removeAttribute('data-moving')}}
 }
 new MutationObserver(check).observe(section,{attributes:true,attributeFilter:['aria-hidden']});window.addEventListener('hashchange',check);
 document.addEventListener('visibilitychange',()=>{if(!active)return;if(document.hidden){film.pause();ambient.pause()}else if(state==='opening')film.play().catch(finish);else if(state==='open'&&!reduce.matches)ambient.play().catch(()=>{})});
 reduce.addEventListener?.('change',()=>{if(!active)return;if(reduce.matches){ambient.pause();if(state==='opening')finish()}else if(state==='open')ambient.play().catch(()=>{})});
 document.addEventListener('keydown',e=>{if(!active||state!=='open'||document.querySelector('#individual-reader')?.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();engine.flip(e.key==='ArrowRight'?1:-1)}});
 window.addEventListener('pagehide',()=>{film.pause();ambient.pause()});check();
})();
