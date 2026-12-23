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
  stage.append(button);
  let enabled = false, userMuted = window.BNDSoundPreference?.enabled === false, activated = false, frame = 0, ticket = 0;
  const entrance = () => ['intro', 'loading', 'opening'].includes(stage.dataset.phase) && !document.getElementById('individual-reader')?.open && !document.getElementById('bnd-book-trailer')?.open;
  function label() {
    // The label describes the action: Music on starts, Music off stops.
    button.textContent = enabled ? 'Music off' : 'Music on';
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Mute music' : 'Enable music');
  }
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
  button.onclick = event => {
    event.stopPropagation();
    activated = true;
    if (enabled) { window.BNDSoundPreference.set(false); }
    else { window.BNDSoundPreference.set(true); }
  };
  window.addEventListener('v6:audio-preference',event=>{
    userMuted=!event.detail.enabled;
    if(userMuted){enabled=false;stop();label();}
    else play();
  });
  function first(event) {
    if (!event.isTrusted) return;
    activated = true;
    if (enabled || userMuted || !entrance() || event.target.closest('#entrance-music')) return;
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
  for (const event of ['reader-open','bnd:book-trailer-open']) window.addEventListener(event,()=>stop(true));
  for (const event of ['reader-close','bnd:book-trailer-close']) window.addEventListener(event,()=>{if(entrance())play()});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (enabled && entrance()) play();
  });
  window.addEventListener('pagehide', () => stop());
  label();
  // The first deliberate gesture starts playback; loading the page downloads no audio.
})();
