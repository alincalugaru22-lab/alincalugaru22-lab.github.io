/* The bench is a separate way into the same reader. Never copy or filter the catalogue. */
(() => {
  'use strict';
  const world = document.getElementById('library-world');
  const shelf = world?.querySelector('.bench');
  const desktop = matchMedia('(min-width:1000px) and (min-height:600px) and (min-aspect-ratio:6/5) and (hover:hover) and (pointer:fine)');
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
  let playing = !motion.matches && !navigator.connection?.saveData;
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

  function makeBook(book) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bench-book';
    button.dataset.volume = book.slug;
    button.style.setProperty('--ratio',book.ratio);
    button.setAttribute('aria-label', t('Read sample') + ' — ' + book.title);
    const volume = document.createElement('span');
    volume.className = 'bench-volume';
    volume.setAttribute('aria-hidden','true');
    const spine = document.createElement('span');
    spine.className = 'bench-spine';
    const name = document.createElement('span');
    name.textContent = book.title;
    spine.append(name);
    const face = document.createElement('span');
    face.className = 'bench-face';
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    image.addEventListener('load', () => {
      button.classList.add('bound');
      // Tint the spine from the actual left edge of the local cover.
      const strip = document.createElement('canvas');
      strip.width = 1; strip.height = 1;
      const ctx = strip.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, image.naturalWidth * .065, image.naturalHeight, 0, 0, 1, 1);
      const rgb = Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3), c => Math.round(c * .59 + 8));
      button.style.setProperty('--binding', 'rgb(' + rgb.join(',') + ')');
    }, {once:true});
    const label = document.createElement('span');
    label.textContent = book.title;
    face.append(label,image);
    image.src = book.src;
    volume.append(spine,face);
    button.append(volume);
    button.addEventListener('click', event => {
      if (suppress && event.detail) return;
      if (!available() || button.inert) return;
      pause();
      window.openPhysicalReader(book.slug, button);
    });
    return button;
  }

  function draw(delta = 0, manual = false) {
    center = index(center + delta);
    const nodes = new Map(Array.from(row.children, node => [node.dataset.volume,node]));
    const retained = [];
    // Only three books participate in hit testing. The other two preload off stage.
    for (let slot = -2; slot <= 2; slot++) {
      const book = books[index(center+slot)];
      const node = nodes.get(book.slug) || makeBook(book);
      nodes.delete(book.slug);
      node.inert = Math.abs(slot) > 1;
      node.setAttribute('aria-hidden',String(node.inert));
      node.dataset.slot = String(slot);
      retained.push(node);
    }
    for (const old of nodes.values()) old.remove();
    for (const [i,node] of retained.entries()) {
      if (row.children[i] !== node) row.insertBefore(node,row.children[i] || null);
    }
    count.textContent = pad(center + 1);
    if (manual) announce.textContent = books[center].title + ' · ' + (center + 1) + ' / ' + books.length;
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
    if (onCover) row.querySelector('[data-slot="0"]').focus({preventScroll:true});
  }
  // Drive the volumes from the decoded film clock, including after a stall.
  // The three flowers reach the wood at frame 72 of the 24 fps negative.
  const film = world.querySelector('#library-film');
  const folio = shelf.querySelector('.bench-folio');
  const smooth = value => {
    const p = Math.min(1,Math.max(0,value));
    return p*p*(3-2*p);
  };
  let blooming = false, callback = 0;
  function fitBlooms() {
    if (!blooming) return;
    const plate = film.getBoundingClientRect();
    const area = shelf.getBoundingClientRect();
    // Image coordinates are relative to the 832 x 480 source, not the viewport.
    for (const book of row.children) {
      if (book.inert) continue;
      const slot = Number(book.dataset.slot);
      const x = plate.left + plate.width * (416 + 233 * slot) / 832;
      const y = plate.top + plate.height * (slot ? 447 : 450) / 480;
      book.style.setProperty('--petal-x', x - (area.left + area.width / 2) + 'px');
      book.style.setProperty('--petal-y', y - (area.top + row.offsetTop + book.offsetTop + book.offsetHeight) + 'px');
    }
  }
  function follow(_, meta) {
    if (!blooming) return;
    const frame = (meta?.mediaTime ?? film.currentTime)*24;
    if (frame >= 74) {
      for (const book of row.children) {
        if (book.inert) continue;
        const age = frame - 75 - 1.6*(1 + Number(book.dataset.slot));
        book.style.setProperty('--appear',smooth(age/17));
        book.style.setProperty('--settle',smooth(age/23));
      }
      folio.style.setProperty('--appear',smooth((frame-94)/11));
    }
    if (frame >= 105 || film.ended) {
      world.removeAttribute('data-bloom');
      return;
    }
    callback = film.requestVideoFrameCallback ? film.requestVideoFrameCallback(follow) : requestAnimationFrame(follow);
  }
  function syncBlooms() {
    const active = mounted() && world.hasAttribute('data-bloom');
    if (active === blooming) return;
    blooming = active;
    row.inert = folio.inert = active;
    if (active) {
      // A new flower sequence opens on the same three jackets. A reader
      // return never enters this block and keeps its book, focus and position.
      if (center !== 0) {
        center = 0;
        row.replaceChildren();
        draw();
      }
      hovered = false;
      fitBlooms();
      follow();
    } else {
      if (film.cancelVideoFrameCallback) film.cancelVideoFrameCallback(callback);
      else cancelAnimationFrame(callback);
      folio.style.removeProperty('--appear');
      for (const book of row.children) {
        for (const key of ['--appear','--settle','--petal-x','--petal-y']) book.style.removeProperty(key);
      }
    }
  }
  new ResizeObserver(fitBlooms).observe(film);

  function refresh() {
    if (mounted() && !row.children.length) draw();
    syncBlooms();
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
