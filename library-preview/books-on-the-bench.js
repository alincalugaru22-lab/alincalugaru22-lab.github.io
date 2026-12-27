/* The bench is a separate way into the same reader. Never copy or filter the catalogue. */
(() => {
  'use strict';
  const world = document.getElementById('library-world');
  const shelf = world?.querySelector('.bench');
  const desktop = matchMedia('(min-width:540px) and (min-aspect-ratio:6/5)');
  if (!shelf) return;
  const row = shelf.querySelector('.bench-row');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reader = document.getElementById('individual-reader');
  const prev = shelf.querySelector('.bench-prev');
  const next = shelf.querySelector('.bench-next');
  const auto = shelf.querySelector('.bench-auto');
  const announce = shelf.querySelector('.bench-announce');
  const count = shelf.querySelector('.bench-count b');
  const t = text => window.V6I18n?.t(text) || text;
  const pad = n => String(n).padStart(2,'0');
  const books = [];
  let center = 0, timer = 0, hovered = false, drag = null, suppress = false;
  let playing = !motion.matches && !navigator.connection?.saveData && !matchMedia("(pointer:coarse)").matches;
  const mounted = () => !shelf.hidden && world.getAttribute('aria-hidden') === 'false';
  const available = () => mounted() && !blooming && !document.hidden && !reader?.open && !window.BNDReaderOpening;
  const index = i => (i % books.length + books.length) % books.length;

  function catalogue() {
    if (books.length) return;
    for (const link of document.querySelectorAll('#books-results .catalog-cover[data-reader-slug]')) {
      const img = link.querySelector('img');
      const slug = link.dataset.readerSlug;
      const title = link.closest('li')?.querySelector('.catalog-title')?.textContent.trim();
      const src = img?.dataset.src || img?.getAttribute('src');
      if (slug && title && src) books.push({slug,title,src,ratio:Number(img.getAttribute("width")) / Number(img.getAttribute("height")) || .667});
    }
    // Start with three different voices. Keep the remaining volumes in editorial order.
    const spark = books.findIndex(b => b.slug === 'the-spark-code');
    if (spark > 1) books.push(...books.splice(spark,1));
    shelf.querySelector('.bench-count span').textContent = pad(books.length);
  }

  // Slot geometry is the physical silhouette in the native 832×480 negative.
  const geometry = [[98,194,278,458],[331,195,506,457],[564,195,742,458]];
  let requested = center, drawEpoch = 0;
  function fitJackets() {
    if (!mounted()) return;
    const plate=world.querySelector('#library-film').getBoundingClientRect();
    const area=shelf.getBoundingClientRect();
    if (!plate.width || !plate.height) return;
    Object.assign(row.style, {left:plate.left-area.left+'px', top:plate.top-area.top+'px', width:plate.width+'px', height:plate.height+'px'});
  }
  function makeSlot(slot) {
    const button=document.createElement('button');
    button.type='button';button.className='bench-book';button.dataset.slot=String(slot-1);
    const [x0,y0,x1,y1]=geometry[slot];
    Object.assign(button.style,{left:(x0/832*100)+'%',top:(y0/480*100)+'%',width:((x1-x0)/832*100)+'%',height:((y1-y0)/480*100)+'%'});
    button.addEventListener('click',event=>{
      if(suppress&&event.detail||!available()||!button.dataset.volume)return;
      pause();window.openPhysicalReader(button.dataset.volume,button);
    });
    return button;
  }
  function jacket(book,slot) {
    const img=new Image();
    img.className='bench-jacket';img.alt='';img.decoding='async';
    img.src='/library-preview/native-jackets-v16/'+book.slug+'-'+slot+'.webp';
    return img;
  }
  function bind(node,book,img) {
    node.dataset.volume=book.slug;
    node.setAttribute('aria-label',t('Read sample')+' — '+book.title);
    node.replaceChildren(img);
  }
  function draw(delta=0,manual=false) {
    const wanted=index(requested+delta);requested=wanted;
    const items=[-1,0,1].map(offset=>books[index(wanted+offset)]);
    let nodes=Array.from(row.children);
    const imgs=items.map((book,slot)=>jacket(book,slot));
    const epoch=++drawEpoch;
    const commit=()=>{
      if(epoch!==drawEpoch)return;
      center=wanted;
      items.forEach((book,slot)=>bind(nodes[slot],book,imgs[slot]));
      count.textContent=pad(center+1);
      if(manual)announce.textContent=books[center].title+' · '+(center+1)+' / '+books.length;
      fitJackets();
    };
    if(nodes.length!==3){
      row.replaceChildren(...geometry.map((_,slot)=>makeSlot(slot)));
      nodes=Array.from(row.children);commit();
    }else{
      // Do not uncover any of the filmed jackets while a new image downloads.
      // All three original covers change atomically on their fixed physical slots.
      Promise.all(imgs.map(img=>img.decode().catch(()=>{throw Error('Jacket unavailable')}))).then(commit).catch(()=>{if(epoch===drawEpoch){requested=center;announce.textContent=t('Try again')}});
    }
    const ahead=index(wanted+(delta<0?-2:2));
    new Image().src='/library-preview/native-jackets-v16/'+books[ahead].slug+'-'+(delta<0?0:2)+'.webp';
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || !available() || hovered || drag) return;
    timer = setTimeout(() => {
      if (!available() || !playing || hovered || drag) return;
      draw(1);
      schedule();
    }, 7500);
  }
  function labels() {
    auto.setAttribute('aria-label', t(playing ? 'Pause' : 'Play') + ' · ' + t('Published Books'));
    auto.dataset.playing = String(playing);
    prev.setAttribute('aria-label', t('Previous'));
    next.setAttribute('aria-label', t('Next'));
  }
  function pause() {
    playing = false;
    labels();
    clearTimeout(timer);
  }
  function move(delta) {
    if (!available()) return;
    pause();
    const onCover = row.contains(document.activeElement);
    if (onCover) shelf.focus({preventScroll:true});
    draw(delta,true);
    if (onCover) row.querySelector('[data-slot="0"]')?.focus({preventScroll:true});
  }
  // The actual jackets are composited into the original flower transformation.
  // The HTML hit regions become live only after the recorded flowers settle.
  const film=world.querySelector('#library-film');
  const folio=shelf.querySelector('.bench-folio');
  let blooming=false,callback=0;
  function follow(_,meta) {
    if(!blooming)return;
    const frame=(meta?.mediaTime??film.currentTime)*24;
    folio.style.setProperty('--appear',String(Math.max(0,Math.min(1,(frame-113)/8))));
    if(frame>=121||film.ended){world.removeAttribute('data-bloom');return;}
    callback=film.requestVideoFrameCallback?film.requestVideoFrameCallback(follow):requestAnimationFrame(follow);
  }
  function syncBlooms() {
    const active=mounted()&&world.hasAttribute('data-bloom');
    if(active===blooming)return;
    blooming=active;
    row.inert=folio.inert=active;
    if(active){
      if(center!==0||requested!==0){requested=center=0;row.replaceChildren();draw();}
      hovered=false;fitJackets();follow();
    }else{
      if(film.cancelVideoFrameCallback)film.cancelVideoFrameCallback(callback);
      else cancelAnimationFrame(callback);
      folio.style.removeProperty('--appear');
      fitJackets();
    }
  }
  const fitObserver=new ResizeObserver(fitJackets);
  fitObserver.observe(film);fitObserver.observe(shelf);
  function refresh() {
    if (mounted() && !row.children.length) draw();
    syncBlooms();fitJackets();
    if (!mounted()) { hovered = false; drag = null; suppress = false; }
    schedule();
  }
  function layout() {
    if (desktop.matches) catalogue();
    const show = desktop.matches && books.length >= 5;
    const hadFocus = world.querySelector('.book-navigation')?.contains(document.activeElement) ||
      shelf.contains(document.activeElement);
    shelf.hidden = !show;
    world.toggleAttribute('data-shelf', show);
    refresh();
    if (hadFocus && !world.inert) (show ? shelf : world.querySelector('.book-choice--universe')).focus({preventScroll:true});
  }
  next.addEventListener('click', () => move(1));
  prev.addEventListener('click', () => move(-1));
  auto.addEventListener('click', () => { playing = !playing; labels(); schedule(); });
  shelf.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const steps = {ArrowLeft:-1, ArrowRight:1, Home:-center, End:books.length-1-center};
    if (!Object.hasOwn(steps,event.key)) return;
    event.preventDefault();
    move(steps[event.key]);
  });
  // Leave the selected book where it is when the reader closes.
  shelf.addEventListener('focusin', e => {
    if (e.target !== shelf && e.target !== auto) pause();
  });
  row.addEventListener('pointerover', e => {
    if (e.pointerType === 'mouse' && e.target.closest('.bench-book')) { hovered = true; schedule(); }
  });
  row.addEventListener('pointerout', e => {
    if (!e.relatedTarget?.closest?.('.bench-book')) { hovered = false; schedule(); }
  });
  row.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !available()) return;
    suppress = false;
    drag = {x:e.clientX, y:e.clientY, id:e.pointerId};
    schedule();
  });
  row.addEventListener('pointermove', e => {
    if (drag?.id === e.pointerId && Math.abs(e.clientX - drag.x) > 9) {
      suppress = true;
      if (!row.hasPointerCapture(e.pointerId)) row.setPointerCapture(e.pointerId);
    }
  });
  function drop(e) {
    if (e.pointerId !== drag?.id) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    drag = null;
    if (e.type === 'pointerup' && Math.abs(x) > Math.max(34,Math.abs(y))) {
      suppress = true;
      move(x < 0 ? 1 : -1);
    } else schedule();
  }
  window.addEventListener('pointerup',drop,true);
  window.addEventListener('pointercancel',drop,true);
  document.addEventListener('visibilitychange',refresh);
  motion.addEventListener('change', () => { if (motion.matches) pause(); });
  desktop.addEventListener('change',layout);
  window.addEventListener('v6:language-ready', () => {
    labels();
    for (const node of row.children) {
      const book = books.find(item => item.slug === node.dataset.volume);
      node.setAttribute('aria-label',t('Read sample') + ' — ' + book.title);
    }
  });
  const visibility = new MutationObserver(refresh);
  visibility.observe(world,{attributes:true,attributeFilter:['aria-hidden','data-bloom']});
  if (reader) visibility.observe(reader,{attributes:true,attributeFilter:['open']});
  layout();
  labels();
})();
