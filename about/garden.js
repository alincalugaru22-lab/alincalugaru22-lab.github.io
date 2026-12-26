/* One background layer shared by the standalone profiles and the #about chapter. */
(() => {
  'use strict';
  const bg = document.querySelector('.writer-garden');
  if (!bg) return;
  const movie = bg.querySelector('video');
  const controls = document.querySelector('.garden-switches');
  const play = controls.querySelector('.garden-play');
  const audio = controls.querySelector('.garden-sound');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const chapter = document.querySelector('#about');
  const profile = chapter || document.body;
  const story = profile.querySelector('.author-profile .reading');
  const viewport = chapter || window;
  const active = () => !chapter || chapter.getAttribute('aria-hidden') === 'false';
  const sharedAudio = chapter && window.BNDGardenAudio;
  const t = key => window.V6I18n?.t(key) || key;
  // The main site owns the garden score. Its preference, priming and fade stay intact.
  // On the independent pages the recording supplies its own optional sound.
  let wantsPlay = !reduced.matches && !navigator.connection?.saveData;
  let revision = 0, broken = false, pending = false;
  function refresh() {
    const running = !movie.paused && !movie.ended;
    play.dataset.playing = String(running);
    const title = chapter ? t(running ? 'Pause' : 'Play') + ' · ' + t('About the Author') :
      (running ? play.dataset.pause : play.dataset.play);
    if (play.title !== title) {
      play.title = title;
      play.setAttribute('aria-label',title);
    }
    audio.setAttribute('aria-pressed',String(sharedAudio ? sharedAudio.enabled :
      running && !movie.muted && movie.volume > 0));
  }
  function fallback() {
    broken = true;
    movie.hidden = play.hidden = true;
    controls.hidden = !active() || !sharedAudio;
  }
  async function playback() {
    const request = ++revision;
    if (broken) return;
    if (document.hidden || !active() || !wantsPlay) {
      movie.pause();
      refresh();
      return;
    }
    if (!movie.hasAttribute('src')) movie.src = movie.dataset.video;
    try {
      await movie.play();
    } catch (error) {
      if (request !== revision) return;
      if (movie.error || error.name === 'NotSupportedError') return fallback();
      if (!movie.muted) { movie.muted = true; return playback() }
      wantsPlay = false;
    }
    refresh();
  }
  play.addEventListener('click', () => {
    wantsPlay = movie.paused;
    playback();
  });
  audio.addEventListener('click', () => {
    if (sharedAudio) { sharedAudio.toggle(); refresh(); return }
    const enable = movie.paused || movie.muted || movie.volume === 0;
    if (enable && movie.volume === 0) movie.volume = 1;
    movie.muted = !enable;
    if (enable && movie.paused) { wantsPlay = true; playback() }
    refresh();
  });
  movie.addEventListener('error',fallback);
  for (const event of ['play','playing','pause','volumechange','ended']) movie.addEventListener(event,refresh);
  if (chapter) {
    window.addEventListener('bnd:garden-playback', refresh);
    window.addEventListener('v6:language-ready',refresh);
    // Keep the SPA's #about history entry while jumping from portrait to prose.
    chapter.querySelector('.read-story').addEventListener('click', () => {
      story.focus({preventScroll:true});
      chapter.scrollTo({top:chapter.scrollTop + story.getBoundingClientRect().top -
        chapter.getBoundingClientRect().top, behavior:reduced.matches ? 'instant' : 'smooth'});
    });
  }
  function shade() {
    pending = false;
    if (!active() || !story) return;
    const room = chapter ? chapter.clientHeight : window.innerHeight;
    const offset = story.getBoundingClientRect().top - (chapter ? chapter.getBoundingClientRect().top : 0);
    const ratio = Math.min(1, Math.max(0, (room - offset) / Math.max(1, room * .29)));
    bg.style.setProperty('--reading', ratio.toFixed(3));
  }
  function queue() {
    if (pending || !active()) return;
    pending = true;
    requestAnimationFrame(shade);
  }
  const header = !chapter && document.querySelector('body > header');
  let panel;
  function measure() {
    if (!active()) return;
    const reserve = panel ? Math.ceil(innerHeight - panel.getBoundingClientRect().top + 8) : 0;
    profile.style.setProperty('--author-reserve',reserve+'px');
    if (header) profile.style.setProperty('--author-header',header.offsetHeight+'px');
    queue();
  }
  const resize = window.ResizeObserver && new ResizeObserver(measure);
  const notices = new MutationObserver(locatePanel);
  function locatePanel() {
    const choice = document.getElementById('bnd-audience-choice');
    if (choice === panel) return;
    if (panel) resize?.unobserve(panel);
    panel = choice;
    if (panel) resize?.observe(panel);
    measure();
  }
  function enterOrLeave() {
    const shown = active();
    bg.hidden = !shown;
    controls.hidden = !shown || (broken && !sharedAudio);
    if (shown) {
      notices.observe(document.body,{childList:true});
      if (header) resize?.observe(header);
      if (story) resize?.observe(profile.querySelector('.hero'));
      locatePanel();
      measure();
      shade();
      if (chapter && (document.activeElement === document.body || document.activeElement === chapter)) {
        const title = chapter.querySelector("#about-title");
        title.tabIndex = -1;
        title.focus({preventScroll:true});
      }
    } else {
      notices.disconnect();
      resize?.disconnect();
      panel = null;
    }
    playback();
  }
  viewport.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',measure);
  document.fonts?.ready.then(queue);
  document.addEventListener('visibilitychange',playback);
  window.addEventListener('pagehide', () => { ++revision; movie.pause() });
  window.addEventListener('pageshow', event => { if (event.persisted) enterOrLeave() });
  if (chapter) new MutationObserver(enterOrLeave).observe(chapter,{attributes:true,attributeFilter:['aria-hidden']});
  reduced.addEventListener?.('change', () => {
    if (reduced.matches) { wantsPlay = false; playback() }
  });
  movie.muted = true;
  if (movie.error) fallback();
  refresh();
  enterOrLeave();
})();
