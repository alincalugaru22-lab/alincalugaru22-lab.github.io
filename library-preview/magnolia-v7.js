/* Choose one native film before lazy asset hydration and playback initialize. */
(()=>{
  'use strict';
  const world = document.querySelector('#library-world');
  const scene = world?.querySelector('[data-layout="magnolia-v7"]');
  if (!scene) return;
  const media = matchMedia('(min-aspect-ratio:6/5)');
  let wide = media.matches;
  const pocketMedia=matchMedia('(pointer:coarse) and (max-height:599px)');
  let pocket=pocketMedia.matches;
  const format = wide ? 'desktop' : 'mobile';
  let path = '/library-preview/library-magnolia-v7-' + format;
  scene.dataset.format = format;
  world.style.setProperty('--library-backdrop', 'url("' + path + '-start.webp?v=clearpond27d")');
  // Keep the accepted geometry from the source clips; for an unusually wide
  // or tall display allow natural scenery at the margins, not black bars.
  let sourceW = wide ? 832 : 480, sourceH = wide ? 480 : 832;
  let woodBelowBooks = wide ? 25 : 88;
  function fitFrame() {
    const w=world.clientWidth, h=world.clientHeight;
    if(!w||!h) return;
    const controlsHeight=Math.max(48,world.querySelector('.library-controls').offsetHeight);
    const scale=Math.min(w/sourceW, h*1.24/sourceH);
    const frameW=sourceW*scale,frameH=sourceH*scale;
    const lift=Math.max(0,controlsHeight-woodBelowBooks*scale);
    world.style.setProperty('--library-frame-w',frameW+'px');
    world.style.setProperty('--library-foot-gap',lift+'px');
    scene.toggleAttribute('data-edge-top',frameH+lift<h-1);
    scene.toggleAttribute('data-edge-side',frameW<w-1);
  }
  const resize = new ResizeObserver(fitFrame);
  resize.observe(world);
  resize.observe(world.querySelector('.library-controls'));
  fitFrame();

  const island = scene.querySelector('#library-island');
  const conn = navigator.connection;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches ||
    conn?.saveData || /^(slow-)?2g$/.test(conn?.effectiveType || '') ||
    location.hash === '#library-world';
  // The wide, interactive shelf uses the empty bench underneath the covers.
  const plateFor = settled => world.hasAttribute('data-shelf') ? '/library-preview/' + (settled ? 'bench-native-v16.webp' : 'magnolia-native-v16-start.webp') : path + (settled ? '-poster.webp' : '-start.webp');
  // These two plates meet at consecutive frames of the very same waterfall.
  const filmFor = kind => world.hasAttribute('data-shelf')
    ? '/library-preview/' + (kind === 'intro' ? 'magnolia-native-v16' : 'bench-native-v16') + (pocket ? '-pocket' : '') + '.mp4'
    : path + '-' + kind + '.mp4';
  island.dataset.src = plateFor(still);
  const finalStill = () => {
    if (island.hasAttribute('data-src')) island.dataset.src = plateFor(true);
    else island.src = plateFor(true);
  };
  island.width = wide ? 832 : 480;
  island.height = wide ? 480 : 832;
  for (const [id,kind] of [['library-film','intro'],['library-tail','ambient']]) {
    const video = scene.querySelector('#'+id);
    video.dataset.poster = plateFor(kind !== 'intro');
    const file = filmFor(kind);
    video.querySelector('source').dataset.src = file;
    video.querySelector('source').removeAttribute('src');
    video.preload = 'none';
  }
  const intro = scene.querySelector('#library-film');
  intro.addEventListener('error', finalStill);
  // The cover positions and native source must change in the same frame.
  let withShelf=world.hasAttribute('data-shelf');
  function selectFormat() {
    if(wide===media.matches && pocket===pocketMedia.matches && withShelf===world.hasAttribute('data-shelf')) return;
    pocket=pocketMedia.matches;
    wide=media.matches;
    withShelf=world.hasAttribute('data-shelf');
    const variant=wide?'desktop':'mobile';
    path='/library-preview/library-magnolia-v7-'+variant;
    sourceW=wide?832:480;sourceH=wide?480:832;woodBelowBooks=wide?25:88;
    island.width=sourceW;island.height=sourceH;
    scene.dataset.format=variant;
    const visible=world.getAttribute('aria-hidden')==='false';
    const plate=plateFor(visible||still);
    world.style.setProperty('--library-backdrop','url("'+plate+'")');
    if(island.hasAttribute('data-src'))island.dataset.src=plate;
    else island.src=plate;
    for(const [id,kind] of [['library-film','intro'],['library-tail','ambient']]){
      const clip=scene.querySelector('#'+id),source=clip.querySelector('source');
      clip.pause();clip.preload='none';
      if(clip.hasAttribute('data-poster'))clip.dataset.poster=plate;
      else clip.poster=plate;
      // A load() on an empty <source> sends a false media error on resize.
      // Keep dormant clips lazy and replace attached sources atomically.
      const file=filmFor(kind);
      if(source.hasAttribute('src')){
        if(source.getAttribute('src')!==file){source.src=file;clip.load()}
      }else source.dataset.src=file;
    }
    fitFrame();world.dispatchEvent(new Event('bnd:library-format'));
  }
  media.addEventListener('change',selectFormat);
  pocketMedia.addEventListener('change',selectFormat);
  new MutationObserver(selectFormat).observe(world,{attributes:true,attributeFilter:['data-shelf']});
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
