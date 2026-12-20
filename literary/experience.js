(() => {
  const section = document.querySelector('#literary-universe');
  const pages = section?.querySelector('.literary-choices');
  const art = section?.querySelector('.literary-spread');
  const covers = [...(section?.querySelectorAll('.literary-latitude-art img, .literary-moki-art img') || [])];
  const stage = document.querySelector('.stage');
  const leaf = section?.querySelector('.literary-jacket');
  const entry = document.querySelector('.book-choice--universe');
  const wash = document.querySelector('.literary-wash');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const destination = '#literary-universe';
  let openTimer, activeZoom, activeWash;
  let moving = false;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  const openingTextures = ['/literary/cover.webp'].map(file => {
    const img = new Image();
    img.dataset.src = file;
    return img;
  });
  const decode = img => {
    if(img?.dataset.src){img.src=img.dataset.src;delete img.dataset.src;}
    return img?.decode ? img.decode().catch(() => {}) : Promise.resolve();
  };

  function releaseBridge() {
    activeZoom?.cancel();
    activeWash?.cancel();
    activeZoom = activeWash = null;
  }

  function releaseCover() {
    clearTimeout(openTimer);
    section?.removeAttribute('data-opening');
    if (pages) pages.inert = false;
  }

  function openCover() {
    if (!section || media.matches || section.hasAttribute('data-opening')) return;
    if (art) art.loading = 'eager';
    if (pages) pages.inert = true;
    section.setAttribute('data-opening', '');
    openTimer = setTimeout(releaseCover, 3820);
  }

  leaf?.addEventListener('animationend', event => {
    if (event.target === leaf && event.animationName === 'literary-hinge') releaseCover();
  });
  media.addEventListener('change', event => { if (event.matches) { releaseCover(); releaseBridge(); } });
  window.addEventListener('hashchange', () => {
    if (location.hash !== destination) { releaseCover(); releaseBridge(); }
  });

  if (new URLSearchParams(location.search).get('deschide') === '1' && location.hash === destination) openCover();
  if (!entry || !entry.animate) return;
  entry.addEventListener('click', async event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || media.matches) return;
    const scene = entry.closest('.library-scene');
    if (!scene) return;
    event.preventDefault();
    if (moving || stage?.hasAttribute('data-scene-transition') || stage?.hasAttribute('data-library-transition')) return;
    moving = true;
    if(stage) stage.dataset.literaryTransition='';
    const previousHash = location.hash;
    try {
      if (art) art.loading = 'eager';
      const frame = scene.getBoundingClientRect();
      const book = entry.getBoundingClientRect();
      const scale = Math.min(3.12, Math.max(2.66, .72*frame.width/book.width));
      const x = Math.min(0, .51*frame.width - scale*(book.left + book.width*.5 - frame.left));
      const y = .5115*frame.height - scale*(book.top + book.height*.5 - frame.top);
      if (!Number.isFinite(x) || !Number.isFinite(y)) { location.href = entry.href; return; }
      activeZoom = scene.animate([
        {transformOrigin:'0 0',transform:'translate(0,0) scale(1)',filter:'brightness(1)'},
        {transformOrigin:'0 0',transform:`translate(${x}px,${y}px) scale(${scale})`,filter:'brightness(.67)'}
      ],{duration:1250,easing:'cubic-bezier(.28,.04,.22,1)',fill:'forwards'});
      if (section && wash?.animate) activeWash = wash.animate([{opacity:0},{opacity:1}],
        {delay:930,duration:320,easing:'ease-in-out',fill:'both'});
      const ready = Promise.race([Promise.all([decode(art), ...covers.map(decode), ...openingTextures.map(decode)]), wait(1050)]);
      await Promise.all([activeZoom.finished,ready]);
      if (location.hash !== previousHash) return;
      if (section) {
        openCover();
        location.hash = destination;
        // Hold one clean frame beneath an opaque wash before the new shot
        // brightens. The two versions of the cover are never superimposed.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (location.hash !== destination || !activeWash) return;
        activeZoom?.cancel();
        const reveal = wash.animate([{opacity:1},{opacity:0}],{duration:470,easing:'cubic-bezier(.20,.65,.25,1)',fill:'both'});
        activeWash.cancel();
        activeWash = reveal;
        await reveal.finished;
      } else {
        const to = new URL(entry.href);
        to.searchParams.set('deschide','1');
        location.assign(to);
      }
    } catch {
      if (location.hash === previousHash) location.href = entry.href;
    } finally {
      releaseBridge();
      moving = false;
      if(stage) delete stage.dataset.literaryTransition;
    }
  });
})();
