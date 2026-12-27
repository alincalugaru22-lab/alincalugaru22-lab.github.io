
  const film = document.querySelector('#film');
  const opening = document.querySelector('#opening-film');
  const world = createAmbientTail(document.querySelector('#world-film'), document.querySelector('#world-tail'));
  const worldScene = document.querySelector('#world-scene');
  const worldControls = document.querySelector('#world-controls');
  const worldChoices = document.querySelector('#world-choices');
  const chapters = new Map([...document.querySelectorAll('.chapter')].map(section => ['#' + section.id, section]));
  const worldMotion = document.querySelector('#world-motion');
  const worldSound = document.querySelector('#world-sound');
  const worldReturn = document.querySelector('#world-return');
  const stage = document.querySelector('.stage');
  const portal = document.querySelector('#portal');
  const portalError = document.querySelector('#portal-error');
  const status = document.querySelector('#portal-status');
  const skipIntro = document.querySelector('#skip-intro');
  const libraryChapter = document.querySelector('#library-world');
  const libraryVideo = document.querySelector('#library-film');
  const libraryFilm = createAmbientTail(libraryVideo, document.querySelector('#library-tail'));
  const libraryMotion = document.querySelector('#library-motion');
  const librarySound = document.querySelector('#library-sound');
  let libraryUserPaused = false;
  const libraryIsland = document.querySelector('#library-island');
  const libraryLight = document.querySelector('#library-light');
  const libraryStep = document.querySelector('#library-step');
  let libraryTransfer = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const limitedData = () => connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType || '');
  let mediaActivated = false;
  const allowAmbient = () => mediaActivated && !reduced.matches && !limitedData();
  let phase = 'intro';
  let lastIntroWasPlaying = allowAmbient();
  let openingWarmTimer, openingWatchdog;
  let hiddenPlayback = null;
  let worldPrepared = false;
  let revealTicket = 0;
  let chapter = null;
  let chapterOpener = null;
  let resumeAfterChapter = false;
  let worldUserPaused = false;
  const veil = document.querySelector('#scene-veil');
  const coverLayer = document.querySelector('.cover');
  const papyrus = document.querySelector('.papyrus-note');
  const parents = new Map([
    ['library-world','book'], ['library','library-world'], ['library-index','library'], ['coming-soon','library-world'],
    ['literary-universe','library-world'], ['latitude-91','latitude-atlas'], ['latitude-atlas','literary-universe'],
    ['about','book'], ['contact','book']
  ]);
  const returnTargets = new Map([['latitude-atlas','.literary-page--latitude'],['latitude-91','#latitude-trailer-link'],['literary-universe','.book-choice--universe'],['library','.book-choice--published'],['library-index','#published-index'],['coming-soon','.book-choice--coming'],['library-world','#library-step'],['about','.step--about a'],['contact','.step--contact a']]);
  let sceneTransfer = null;
  function cancelVeil() {
    const active=sceneTransfer; sceneTransfer=null;
    active?.animations.forEach(animation=>animation.cancel());
    delete stage.dataset.sceneTransition;
  }
  function attachVideo(video, mode='auto') {
    window.BNDAssets?.hydrate(video);
    const source=video.querySelector('source[data-src]');
    if (!source) return;
    video.preload=mode; source.src=source.dataset.src; delete source.dataset.src; video.load();
  }
  const wideEntrance=matchMedia('(min-width:1000px) and (min-height:600px) and (min-aspect-ratio:6/5)');
  function selectOpeningFilm(){
    const source=opening.querySelector('source');
    const url=wideEntrance.matches?'./entrance/door-desktop-v6.mp4':'./entrance/door-opening-stable.mp4';
    const poster=wideEntrance.matches?'./entrance/door-desktop-v6.webp':'./entrance/door-opening-stable.jpg';
    if((source.getAttribute('src')||source.dataset.src)!==url){
      opening.pause();source.removeAttribute('src');source.dataset.src=url;
      opening.poster=poster;delete opening.dataset.poster;
    }
  }
  function warmOpening(){
    clearTimeout(openingWarmTimer);
    if(!document.hidden && phase==='intro' && (wideEntrance.matches || allowAmbient()) && !limitedData()){
      selectOpeningFilm();attachVideo(opening,'metadata');
    }
  }
  wideEntrance.addEventListener('change',()=>{
    if(phase!=='intro')return;
    selectOpeningFilm();
    if(wideEntrance.matches)film.pause();
    else if(!reduced.matches&&!limitedData()&&!document.hidden)playIntro();
  });
  const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  // One opaque matte separates two different camera shots. Never dissolve their faces together.
  async function throughVeil(change, {duration=230, reveal=350, tone='warm',ready} = {}) {
    if (reduced.matches || !veil?.animate) { change(); return true; }
    if (sceneTransfer) return false;
    const transfer = {animations:[], changed:false};
    sceneTransfer = transfer;
    stage.dataset.sceneTransition = tone;
    try {
      const fade = veil.animate([{opacity:0},{opacity:1}],{duration,easing:'cubic-bezier(.45,0,.24,1)',fill:'forwards'});
      transfer.animations.push(fade);
      await fade.finished;
      if (sceneTransfer !== transfer) return false;
      change(); transfer.changed = true;
      await ready;
      await nextPaint();
      if (sceneTransfer !== transfer) return false;
      const open = veil.animate([{opacity:1},{opacity:0}],{duration:reveal,easing:'cubic-bezier(.18,.62,.27,1)',fill:'forwards'});
      transfer.animations.push(open); fade.cancel();
      await open.finished;
      return true;
    } catch { if (sceneTransfer === transfer && !transfer.changed) { change(); return true; } return false; }
    finally {
      transfer.animations.forEach(a => a.cancel());
      if(sceneTransfer === transfer) { sceneTransfer=null; delete stage.dataset.sceneTransition; }
    }
  }
  window.v6Navigate = function(route, afterChange) {
    if (phase !== 'world' || sceneTransfer || libraryTransfer || stage.hasAttribute('data-literary-transition')) return Promise.resolve(false);
    if (location.hash === route) return Promise.resolve(false);
    const ready=window.BNDAssets?.ready(document.getElementById(route.slice(1)));
    return throughVeil(() => {
      location.hash = route;
      showChapter();
      if (typeof afterChange === 'function') afterChange();
    }, route === '#library' ? {duration:160,reveal:220,tone:'published',ready} : {duration:230,reveal:390,tone:(route === '#latitude-91'||route === '#latitude-atlas') ? 'cinema':'warm',ready});
  };


  const introSurface=guardVideoSurface(film,{
    active:()=>phase==='intro'||phase==='loading',
    pending:()=>stage.removeAttribute('data-entrance-frame'),
    ready:()=>stage.setAttribute('data-entrance-frame','')
  });
  const worldVideo=document.querySelector('#world-film'),worldTail=document.querySelector('#world-tail');
  const worldSurfaces=[worldVideo,worldTail].map(video=>guardVideoSurface(video,{
    active:()=>phase==='world'&&!chapter&&(video===worldTail?worldTail.hasAttribute('data-tail-active'):!worldTail.hasAttribute('data-tail-active')),
    pending:()=>worldScene.removeAttribute('data-frame-ready'),
    ready:()=>worldScene.setAttribute('data-frame-ready','')
  }));

  function setPhase(next) {
    phase = next;
    stage.dataset.phase = next;
    portal.disabled = next !== 'intro';
    skipIntro.hidden = !['intro','loading','opening'].includes(next);
    if(next !== 'intro') clearTimeout(openingWarmTimer);
    if(next !== 'world') stage.dataset.view = 'entrance';
    worldControls.hidden = worldChoices.hidden = next !== 'world';
    coverLayer.inert = next !== 'intro' && next !== 'loading';
    coverLayer.setAttribute('aria-hidden', String(coverLayer.inert));
    papyrus.setAttribute('aria-hidden', String(next === 'reveal' || next === 'world'));
    if (next === 'loading') portal.setAttribute('aria-busy', 'true');
    else portal.removeAttribute('aria-busy');
  }

  function syncWorld() {
    worldMotion.textContent = world.paused ? 'Play' : 'Pause';
    worldMotion.setAttribute('aria-label', world.paused ? 'Play video' : 'Pause video');
    const soundOn = window.BNDGardenAudio ? window.BNDGardenAudio.enabled : !world.muted;
    worldSound.setAttribute('aria-pressed', String(soundOn));
    worldSound.textContent = soundOn ? 'Sound off' : 'Sound on';
    worldChoices.toggleAttribute('data-static-motto', world.paused || reduced.matches || document.hidden);
  }

  async function playIntro(recover=false) {
    if(wideEntrance.matches){film.pause();return;}
    if(recover){introSurface.hold();stage.removeAttribute('data-entrance-frame');}
    attachVideo(film);
    if(recover)film.load();
    try { await film.play(); } catch { /* The poster remains available. */ }
    if (document.hidden || (phase !== 'intro' && phase !== 'loading')) film.pause();
  }

  async function playWorld() {
    worldSurfaces.forEach(surface=>surface.hold());
    worldScene.removeAttribute('data-frame-ready');
    // Present the original poster/video surface before asking a mobile browser
    // to play it. Opacity must not depend on the first playing event itself.
    if (phase === 'world' && !chapter) worldScene.setAttribute('data-ready', '');
    try {
      await world.play();
      if (phase !== 'world' || chapter) world.pause();
    } catch {
      if (phase === 'world') status.textContent = 'The world is shown as a still. Press Play video to try again.';
    }
    syncWorld();
  }

  function syncLibraryFilm() {
    libraryMotion.textContent = libraryFilm.paused ? 'Play' : 'Pause';
    libraryMotion.setAttribute('aria-label', libraryFilm.paused ? 'Play Library video' : 'Pause Library video');
    const soundOn = window.BNDGardenAudio ? window.BNDGardenAudio.enabled : !libraryFilm.muted;
    librarySound.setAttribute('aria-pressed', String(soundOn));
    librarySound.textContent = soundOn ? 'Sound off' : 'Sound on';
  }

  async function playLibraryFilm() {
    if (chapter !== libraryChapter || phase !== 'world') return;
    try {
      await libraryFilm.play();
      if (chapter !== libraryChapter || phase !== 'world' || libraryUserPaused) libraryFilm.pause();
    } catch { /* The exact first frame stays visible if autoplay is blocked. */ }
    syncLibraryFilm();
  }

  function showChapter() {
    if (phase !== 'world') return;
    const next = chapters.get(location.hash) || null;
    stage.scrollTop = stage.scrollLeft = 0;
    if (next === chapter) return;
    const previous = chapter;
    const wasOpen = !!chapter;
    if (next && !wasOpen) {
      resumeAfterChapter = !worldUserPaused && (!world.paused || allowAmbient());
      world.pause();
    }
    if (next !== libraryChapter) libraryFilm.pause();
    if (chapter?.id === 'latitude-91' && next?.id !== 'latitude-91') document.querySelector('#latitude-trailer')?.pause();
    chapter = next;
    if(next){next.scrollTop=0;next.scrollLeft=0;next.querySelectorAll('.sheet__scroll,.author-story,.aac-contact').forEach(el=>{el.scrollTop=0;el.scrollLeft=0})}
    stage.dataset.view = next?.id === 'coming-soon' ? 'workshop' : next?.id === 'about' ? 'author' : next?.id === 'contact' ? 'contact' : next?.id === 'latitude-atlas' ? 'atlas' : next?.id === 'latitude-91' ? 'cinema' : next?.id === 'library' ? 'published' : next && next !== libraryChapter && next.id !== 'literary-universe' ? 'reading' : 'scene';
    for (const section of chapters.values()) { section.inert = section !== next; section.setAttribute('aria-hidden', String(section !== next)); }
    if(next?.id==='latitude-atlas'||previous?.id==='latitude-atlas')window.dispatchEvent(new CustomEvent('v6:latitude:chapter',{detail:{active:next?.id==='latitude-atlas'}}));
    if (next === libraryChapter && allowAmbient() && !libraryUserPaused) playLibraryFilm();
    worldChoices.inert = worldControls.inert = !!next;
    if (next) {
      const goingBack = previous && parents.get(previous.id) === next.id;
      const target = goingBack ? next.querySelector(returnTargets.get(previous.id) || '.sheet__back') : next.querySelector('.sheet__back');
      target?.focus({preventScroll:true});
    }
    else if (wasOpen) {
      (chapterOpener || worldChoices).focus({preventScroll:true});
      stage.scrollTop = stage.scrollLeft = 0;
      if (resumeAfterChapter && !reduced.matches && !document.hidden) playWorld();
    }
  }

  function prepareWorld() {
    if (worldPrepared) return;
    worldPrepared = true;
    world.preload = 'auto';
    world.load();
  }

  function finishPortal(animate = !reduced.matches) {
    clearTimeout(openingWatchdog);
    film.pause();
    const ticket = ++revealTicket;
    const showWorld = () => {
      if (ticket !== revealTicket) return;
      setPhase('world');
      stage.dataset.view = 'scene';
      if (!limitedData()) libraryIsland.loading = 'eager';
      status.textContent = 'An open book beneath a magnolia, beside a waterfall and three paper steps.';
      worldChoices.focus({preventScroll:true});
      showChapter();
      if (animate && allowAmbient() && !chapter && !document.hidden) playWorld();
      else syncWorld();
    };
    if (animate) {
      setPhase('reveal');
      // Commit one frame of ivory before fading into the new shot.
      requestAnimationFrame(() => requestAnimationFrame(showWorld));
    } else showWorld();
  }

  function armOpeningWatchdog() {
    clearTimeout(openingWatchdog);if(document.hidden)return;
    openingWatchdog=setTimeout(()=>{if(!document.hidden&&['loading','opening'].includes(phase)&&opening.readyState<3)playbackFailed()},12000);
  }
  function playbackFailed() {
    if(!['loading','opening'].includes(phase))return;
    clearTimeout(openingWatchdog);cancelVeil();opening.pause();portalError.hidden=true;finishPortal(false);
    status.textContent='The opening animation could not play. The garden and library are still available.';
    if(allowAmbient()&&!chapter){prepareWorld();playWorld()}
  }

  function openPortal() {
    if (phase !== 'intro') return;
    // Click activation also covers assistive input that sends no pointerdown.
    mediaActivated = true;
    lastIntroWasPlaying = !film.paused;
    portalError.hidden = true;
    if (reduced.matches) { finishPortal(false); return; }
    status.textContent = 'Opening the book door.';
    selectOpeningFilm();
    setPhase('loading');
    attachVideo(opening);
    opening.preload = 'auto';
    if(opening.readyState) opening.currentTime = 0;
    armOpeningWatchdog();opening.play().catch(playbackFailed);
    if(!limitedData()&&connection?.effectiveType!=='3g') prepareWorld();
  }

  function resetPortal() {
    if (phase === 'intro') return;
    ++revealTicket;
    opening.pause();
    if (opening.readyState) opening.currentTime = 0;
    world.reset();
    worldSurfaces.forEach(surface=>surface.hold());
    worldScene.removeAttribute('data-frame-ready');
    worldPrepared=false;
    world.muted = true;
    libraryFilm.reset();
    document.querySelector('#latitude-trailer')?.pause();
    libraryFilm.muted = true;
    libraryVideo.removeAttribute('data-ready');
    libraryUserPaused = false;
    chapter = chapterOpener = null;
    for (const section of chapters.values()) { section.inert = true; section.setAttribute('aria-hidden','true'); }
    resumeAfterChapter = false;
    worldUserPaused = false;
    worldChoices.inert = worldControls.inert = false;
    if (chapters.has(location.hash) || location.hash === '#book') {
      try { const home = new URL(location.href); home.hash=''; home.searchParams.delete('scena'); home.searchParams.delete('deschide'); history.replaceState(null, '', home.pathname + home.search); }
      catch { location.hash = ''; }
    }
    worldScene.removeAttribute('data-ready');
    status.textContent = '';
    portalError.hidden = true;
    introSurface.hold();
    stage.removeAttribute('data-entrance-frame');
    setPhase('intro');
    portal.focus({preventScroll:true});
    stage.scrollTop = stage.scrollLeft = 0;
    if (allowAmbient() && !document.hidden) playIntro(true);
  }

  portal.hidden = false;
  setPhase('intro');
  portal.addEventListener('click', openPortal);
  portal.addEventListener('pointerenter', event=>{if(event.pointerType==='mouse'&&matchMedia('(hover:hover) and (pointer:fine)').matches)warmOpening()}, {passive:true});
  portal.addEventListener('focus', warmOpening);
  skipIntro.addEventListener('click', () => {
    if(!['intro','loading','opening'].includes(phase))return;
    mediaActivated = true;
    cancelVeil(); opening.pause(); portalError.hidden=true;
    finishPortal(false);
    if(allowAmbient() && !chapter) { prepareWorld(); playWorld(); }
  });
  // A tap on the selectable label opens the door; selecting its text does not.
  const invitation = document.querySelector('.invitation');
  invitation.addEventListener('click', () => {
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.containsNode(invitation, true)) return;
    openPortal();
  });
  opening.addEventListener('playing', () => {
    clearTimeout(openingWatchdog);
    if (phase !== 'loading') return;
    // The two clips now share the same registered physical inscriptions.
    // Keep the ambient picture visible until the opening decoder is ready;
    // never obscure the handoff with the unrelated scene-transition veil.
    cancelVeil();
    film.pause();
    setPhase('opening');
  });
  opening.addEventListener('ended', () => {
    if (phase === 'opening' || phase === 'loading') { cancelVeil(); finishPortal(); }
  });
  opening.addEventListener('waiting',()=>{if(['loading','opening'].includes(phase))armOpeningWatchdog()});
  opening.addEventListener('stalled',()=>{if(['loading','opening'].includes(phase))armOpeningWatchdog()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(openingWatchdog);else if(['loading','opening'].includes(phase))armOpeningWatchdog()});
  opening.addEventListener('error', playbackFailed);
  opening.querySelector('source').addEventListener('error', playbackFailed);
  world.addEventListener('playing', () => {
    if (phase !== 'world' || chapter || document.hidden) { world.pause(); return; }
    worldScene.setAttribute('data-ready', '');
    syncWorld();
  });
  function worldFailed() {
    worldScene.removeAttribute('data-ready');
    worldMotion.disabled = true;
    worldSound.disabled = true;
    if (phase === 'world') status.textContent = 'The world is shown as a still. The video is unavailable.';
  }
  world.addEventListener('error', worldFailed);
  world.addEventListener('pause', syncWorld);
  world.addEventListener('volumechange', syncWorld);
  worldMotion.addEventListener('click', () => {
    if (phase !== 'world') return;
    worldUserPaused = !world.paused;
    if (world.paused) { prepareWorld(); playWorld(); }
    else world.pause();
  });
  worldSound.addEventListener('click', () => {
    if (phase !== 'world') return;
    if (window.BNDGardenAudio) { window.BNDGardenAudio.toggle(); return; }
    world.muted = !world.muted;
    syncWorld();
  });
  libraryFilm.addEventListener('playing', () => {
    if (chapter !== libraryChapter || phase !== 'world' || libraryUserPaused || document.hidden) {
      libraryFilm.pause();
      return;
    }
    libraryVideo.setAttribute('data-ready', '');
    syncLibraryFilm();
  });
  libraryFilm.addEventListener('pause', syncLibraryFilm);
  libraryFilm.addEventListener('volumechange', syncLibraryFilm);
  function libraryFilmFailed() {
    libraryVideo.removeAttribute('data-ready');
    libraryMotion.disabled = librarySound.disabled = true;
  }
  libraryFilm.addEventListener('error', libraryFilmFailed);
  libraryMotion.addEventListener('click', () => {
    if (chapter !== libraryChapter) return;
    libraryUserPaused = !libraryFilm.paused;
    if (libraryUserPaused) libraryFilm.pause();
    else playLibraryFilm();
  });
  librarySound.addEventListener('click', () => {
    if (window.BNDGardenAudio) { window.BNDGardenAudio.toggle(); return; }
    if (chapter === libraryChapter) libraryFilm.muted = !libraryFilm.muted;
  });
  worldReturn.addEventListener('click', () => throughVeil(resetPortal,{duration:230,reveal:440}));
  worldChoices.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.containsNode(link, true)) { event.preventDefault(); return; }
    if (link === libraryStep && !reduced.matches && typeof libraryLight.animate === 'function' &&
        !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && event.button === 0) {
      event.preventDefault();
      if (!libraryTransfer) enterLibraryThroughLight();
    } else chapterOpener = link;
  });
  async function enterLibraryThroughLight() {
    const route = '#library-world';
    const transfer = {animations: []};
    libraryTransfer = transfer;
    chapterOpener = libraryStep;
    try {
      libraryIsland.loading = 'eager';
      if (!limitedData() && libraryFilm.preload === 'none') libraryFilm.preload = 'auto';
      // Preload the destination while the garden plays; never hold the user indefinitely.
      if (!libraryIsland.complete && typeof libraryIsland.decode === 'function') {
        await Promise.race([
          libraryIsland.decode().catch(() => {}),
          new Promise(resolve => setTimeout(resolve, 750))
        ]);
      }
      if (phase !== 'world' || chapter || libraryTransfer !== transfer) return;
      if (reduced.matches) { location.hash = route; return; }
      const stageBox = stage.getBoundingClientRect();
      const stepBox = libraryStep.getBoundingClientRect();
      const clamp = value => Math.max(0, Math.min(100, value));
      const x = clamp(100*(stepBox.left + stepBox.width*.5 - stageBox.left)/stageBox.width);
      const y = clamp(100*(stepBox.top + stepBox.height*.5 - stageBox.top)/stageBox.height);
      libraryLight.style.setProperty('--light-x', x+'%');
      libraryLight.style.setProperty('--light-y', y+'%');
      stage.setAttribute('data-library-transition', '');
      const brighten = libraryLight.animate([
        {opacity:0},
        {opacity:.52,offset:.70},
        {opacity:1}
      ], {duration:360,easing:'cubic-bezier(.40,0,.28,1)',fill:'both'});
      transfer.animations.push(brighten);
      await brighten.finished;
      if (phase !== 'world' || chapter || libraryTransfer !== transfer) return;
      location.hash = route;
      showChapter();
      await nextPaint();
      const reveal = libraryLight.animate([{opacity:1},{opacity:0}],
        {duration:540,easing:'cubic-bezier(.18,.62,.27,1)',fill:'both'});
      transfer.animations.push(reveal);
      brighten.cancel();
      await reveal.finished;
    } catch {
      if (phase === 'world' && !chapter && libraryTransfer === transfer) location.hash = route;
    } finally {
      transfer.animations.forEach(animation => animation.cancel());
      if (libraryTransfer === transfer) {
        libraryTransfer = null;
        stage.removeAttribute('data-library-transition');
      }
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || phase !== 'world' || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const route = link.getAttribute('href');
    if (route !== '#book' && !chapters.has(route)) return;
    event.preventDefault();
    window.v6Navigate(route);
  });
  window.addEventListener('hashchange', showChapter);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if(chapter?.id==='latitude-atlas'&&document.querySelector('#individual-reader[open]'))return;
    if (libraryTransfer) {
      libraryTransfer.animations.forEach(animation => animation.cancel());
      libraryTransfer = null;
      stage.removeAttribute('data-library-transition');
      if (!chapter) return;
    }
    if (sceneTransfer || stage.hasAttribute('data-literary-transition')) return;
    if (chapter) window.v6Navigate('#' + (parents.get(chapter.id) || 'book'));
    else if (phase === 'world') throughVeil(resetPortal);
    else if (phase !== 'intro') resetPortal();
  });
  reduced.addEventListener('change', event => {
    if (event.matches) {
      film.pause();
      world.pause();
      libraryFilm.pause();
      if (phase === 'opening' || phase === 'loading' || phase === 'reveal') {
        opening.pause();
        finishPortal(false);
      }
    } else if (phase === 'intro' && allowAmbient()) playIntro();
    syncWorld();
  });
  if(!location.hash&&new URLSearchParams(location.search).has('read'))history.replaceState(null,'',location.pathname+location.search+'#library-world');
  // Keep the intended destination even if a private sign-in redirect drops the fragment.
  if (!location.hash) {
    const entry = new URLSearchParams(location.search).get('scena');
    const directEntries = new Map([
      ['gradina', '#book'], ['catalog', '#library'], ['biblioteca', '#library-world'],
      ['lumi', '#literary-universe'], ['latitude', '#latitude-atlas'], ['atlas','#latitude-atlas'], ['trailer','#latitude-91'], ['viitoare', '#coming-soon'], ['autor','#about'], ['contact','#contact']
    ]);
    if (directEntries.has(entry)) {
      const target = directEntries.get(entry);
      history.replaceState(null, '', location.pathname + location.search + target);
    }
  }
  // A direct preview may start with the book; the normal entry still plays the door.
  if (location.hash === '#book' || chapters.has(location.hash)) {
    finishPortal(false);
    if (allowAmbient() && !chapter) { prepareWorld(); playWorld(); }
  }
  // Start the silent ambient film after the entrance photograph has painted.
  // Music still requires its own explicit gesture.
  const entrancePoster=document.querySelector('#entrance-fallback');
  Promise.resolve(entrancePoster?.decode?.()).catch(()=>{}).then(nextPaint).then(()=>{
    if(phase==='intro'&&!reduced.matches&&!limitedData()&&!document.hidden)playIntro();
  });
  // Unlock subsequent scene media on interaction; the entrance film already loops silently.
  function activateMedia(event) {
    if (!event.isTrusted || mediaActivated) return;
    mediaActivated = true;
    if (phase === 'intro' && !event.target.closest('#portal,#skip-intro,.invitation')) {
      if (allowAmbient()) playIntro();
    } else if (phase === 'world' && allowAmbient()) {
      if (!chapter) { prepareWorld(); playWorld(); }
      else if (chapter === libraryChapter && !libraryUserPaused) playLibraryFilm();
    }
  }
  document.addEventListener('pointerdown', activateMedia, {capture:true});
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') activateMedia(event);
  }, {capture:true});
  film.addEventListener('playing', () => { if(phase==='intro' && !limitedData()) openingWarmTimer=setTimeout(warmOpening,1500); }, {once:true});
  // Do not decode ambient films in another tab or behind the phone lock screen.
  document.addEventListener('visibilitychange', () => {
    if(document.hidden){
      hiddenPlayback={phase,chapter,intro:!film.paused,opening:!opening.paused,world:!world.paused,library:!libraryFilm.paused};
      film.pause(); opening.pause(); world.pause(); libraryFilm.pause();
    } else {
      const old=hiddenPlayback; hiddenPlayback=null;
      if(!old || reduced.matches)return;
      if(phase==='intro' && old.intro)playIntro(true);
      else if(['loading','opening'].includes(phase) && old.opening) opening.play().catch(playbackFailed);
      else if(phase==='world' && chapter===old.chapter){
        if(!chapter && old.world && !worldUserPaused)playWorld();
        if(chapter===libraryChapter && old.library && !libraryUserPaused)playLibraryFilm();
      }
    }
  });
  window.addEventListener('pagehide',()=>{film.pause();opening.pause();world.pause();libraryFilm.pause();});
