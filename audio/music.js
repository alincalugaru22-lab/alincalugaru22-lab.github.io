(() => {
  'use strict';
  const stage = document.getElementById('book');
  const music = document.createElement('audio');
  music.id = 'entrance-track';
  music.src = './audio/books-never-die-remix.m4a';
  music.loop = true;
  music.preload = 'none';
  music.volume = .22;
  stage.append(music);
  const button = document.createElement('button');
  button.id = 'entrance-music';
  button.type = 'button';
  (document.getElementById('entrance-controls') || stage).append(button);
  // On phones the same toggle is a speaker icon. Its accessible name is
  // stable and aria-pressed announces the state. Keep text for wider layouts.
  const iconOnly = matchMedia(document.querySelector('link[href*="/assets/phone-scenes.css"]')?.media || 'not all');
  iconOnly.addEventListener('change', label);
  let enabled = false, userMuted = window.BNDSoundPreference?.enabled === false, activated = false, frame = 0, ticket = 0;
  const entrance = () => ['intro', 'loading', 'opening'].includes(stage.dataset.phase) && !document.getElementById('individual-reader')?.open && !document.getElementById('bnd-book-trailer')?.open;
  // The dialog is modal, so move a single accessible toggle to the active header.
  const moods = document.getElementById('bnd-mood-dialog');
  const moodSound = document.createElement('button');
  moodSound.type = 'button';
  moodSound.id = 'bnd-mood-sound';
  moodSound.innerHTML = '<svg aria-hidden="true" focusable="false" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M15.5 8a6 6 0 010 8M18 5a10 10 0 010 14"/><path class="silent" d="M16 10l5 5m0-5-5 5"/></svg>';
  function placeControl() {
    const header = moods.dataset.screen === 'choose' ? '.bnd-mood-heading' : '.bnd-mood-scene-nav';
    moods.querySelector(header+' .bnd-mood-close')?.before(moodSound);
  }
  if(moods) {
    placeControl();
    new MutationObserver(placeControl).observe(moods,{attributes:true,attributeFilter:['data-screen']});
  }
  function label() {
    const on = enabled && entrance() && !music.paused && !music.muted && !music.error;
    const action = window.V6I18n?.t(on ? 'Sound off' : 'Sound on') || (on ? 'Sound off' : 'Sound on');
    const caption = iconOnly.matches ? '' : action;
    if(button.textContent!==caption)button.textContent=caption;
    button.setAttribute('aria-label',window.BNDSoundPreference.name);
    if(iconOnly.matches)button.title = action;
    else button.removeAttribute('title');
    button.setAttribute('aria-pressed',String(on));
    moodSound.setAttribute('aria-pressed',String(on));
    moodSound.setAttribute('aria-label',window.BNDSoundPreference.name);
    moodSound.title = window.V6I18n?.t(on?'Sound off':'Sound on') || action;
  }
  for(const name of ['playing','pause','error','ended']) music.addEventListener(name,label);
  window.addEventListener('v6:language-ready',label);
  function stop(fadeOut = false) {
    ++ticket;
    cancelAnimationFrame(frame);
    if (!fadeOut || music.paused) { music.pause(); return; }
    const from = music.volume, start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / 400);
      music.volume = Math.max(0, Math.min(1, from * (1 - p)));
      if (p < 1) frame = requestAnimationFrame(step);
      else music.pause();
    }
    frame = requestAnimationFrame(step);
  }
  async function play() {
    if (!activated || !entrance() || document.hidden || userMuted) return;
    const current = ++ticket;
    cancelAnimationFrame(frame);
    music.volume = .22;
    try {
      await music.play();
      if (current !== ticket) return;
      if (!entrance() || document.hidden || userMuted) { music.pause(); return; }
      enabled = true;
    } catch {
      if (current !== ticket) return;
      enabled = false;
    }
    label();
  }
  button.onclick = moodSound.onclick = event => {
    event.stopPropagation();
    activated = true;
    window.BNDSoundPreference.set(!(enabled && !music.paused));
  };
  window.addEventListener('v6:audio-preference',event=>{
    userMuted=!event.detail.enabled;
    if(userMuted){enabled=false;stop();label();}
    else play();
  });
  function first(event) {
    if (!event.isTrusted) return;
    activated = true;
    if (enabled || userMuted || !entrance() || window.BNDSoundPreference.isControl(event.target)) return;
    play();
  }
  document.addEventListener('pointerdown', first, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') first(event);
  }, true);
  new MutationObserver(() => {
    if (!entrance()) stop(true);
    else if (!document.hidden && !userMuted) play();
  }).observe(stage, {attributes:true, attributeFilter:['data-phase']});
  for (const event of ['reader-open','bnd:book-trailer-open']) window.addEventListener(event,()=>stop());
  for (const event of ['reader-close','bnd:book-trailer-close']) window.addEventListener(event,()=>{if(entrance())play()});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (enabled && entrance()) play();
  });
  window.addEventListener('pagehide', () => stop());
  label();
  // The first deliberate gesture starts playback; loading the page downloads no audio.
})();
