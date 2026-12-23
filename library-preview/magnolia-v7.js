/* Choose one native film before lazy asset hydration and playback initialize. */
(()=>{
  'use strict';
  const world = document.querySelector('#library-world');
  const scene = world?.querySelector('[data-layout="magnolia-v7"]');
  if (!scene) return;
  const wide = matchMedia('(min-width:800px) and (min-aspect-ratio:6/5)').matches;
  const format = wide ? 'desktop' : 'mobile';
  const path = '/library-preview/library-magnolia-v7-' + format;
  scene.dataset.format = format;
  const island = scene.querySelector('#library-island');
  const conn = navigator.connection;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches ||
    conn?.saveData || /^(slow-)?2g$/.test(conn?.effectiveType || '') ||
    location.hash === '#library-world';
  island.dataset.src = path + (still ? '-poster.webp' : '-start.webp');
  const finalStill = () => {
    if (island.hasAttribute('data-src')) island.dataset.src = path + '-poster.webp';
    else island.src = path + '-poster.webp';
  };
  island.width = wide ? 832 : 480;
  island.height = wide ? 480 : 832;
  for (const [id,kind] of [['library-film','intro'],['library-tail','ambient']]) {
    const video = scene.querySelector('#'+id);
    video.dataset.poster = path + (kind === 'intro' ? '-start.webp' : '-poster.webp');
    const file = path + '-' + kind + '.mp4';
    video.querySelector('source').src = file;
    // Setting src on the video itself restarts any parser-selected candidate.
    video.src = file;
    video.load();
  }
  const intro = scene.querySelector('#library-film');
  intro.addEventListener('error', finalStill);
  // If autoplay is unavailable, the real closed covers remain readable/clickable.
  let fallback;
  new MutationObserver(()=>{
    clearTimeout(fallback);
    if (world.getAttribute('aria-hidden') === 'false' && !intro.hasAttribute('data-ready')) {
      fallback = setTimeout(()=> {
        if (intro.paused && !intro.hasAttribute('data-ready')) finalStill();
      }, 1800);
    }
  }).observe(world,{attributes:true,attributeFilter:['aria-hidden']});
})();
