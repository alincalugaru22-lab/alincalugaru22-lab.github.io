(() => {
  'use strict';
  const stage = document.getElementById('book');
  const button = document.getElementById('world-sound');
  if (!stage || !button) return;
  const audio = document.createElement('audio');
  audio.id = 'garden-music';
  audio.src = './audio/garden-afternoon.mp3';
  audio.preload = 'none';
  audio.loop = true;
  audio.volume = 0;
  stage.append(audio);
  let enabled = window.BNDSoundPreference?.enabled !== false, primed = false, activated = false, frame = 0, ticket = 0;
  const inGarden = () => stage.dataset.phase === 'world' || !!document.getElementById('individual-reader')?.open;
  const trailer = document.getElementById('latitude-trailer');
  const trailerAudible = () => trailer && !trailer.paused && !trailer.ended && !trailer.muted && trailer.volume > 0;
  const wanted = () => activated && enabled && inGarden() && !document.hidden && !document.getElementById("bnd-book-trailer")?.open && !trailerAudible();
  const audible = () => wanted() && !audio.paused && !audio.muted && !audio.error;
  function label() {
    const playing = audible();
    // The reader is created before this audio element. Publish from the owner.
    window.dispatchEvent(new Event('bnd:garden-playback'));
    for (const control of [button, document.getElementById('library-sound')]) {
      if (!control) continue;
      const action = playing ? 'Sound off' : 'Sound on';
      const text = window.V6I18n?.t(action) || action;
      if (control.textContent !== text) control.textContent = text;
      control.setAttribute('aria-pressed', String(audible()));
    }
  }
  function fade(target) {
    cancelAnimationFrame(frame);
    const start = audio.volume, time = performance.now();
    function step(now) {
      const progress = Math.max(0, Math.min(1, (now - time) / (target ? 160 : 400)));
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * progress));
      if (progress < 1) frame = requestAnimationFrame(step);
      else if (!target) { audio.pause(); label(); }
    }
    frame = requestAnimationFrame(step);
  }
  async function sync() {
    const current = ++ticket;
    if (!wanted()) {
      if (document.hidden || document.getElementById('bnd-book-trailer')?.open || trailerAudible()) { cancelAnimationFrame(frame); audio.pause(); audio.volume = 0; }
      else fade(0);
      label();
      return;
    }
    cancelAnimationFrame(frame);
    try {
      await audio.play();
      if (current !== ticket) return;
      if (!wanted()) { audio.pause(); label(); return; }
      fade(document.getElementById('individual-reader')?.open ? .16 : .26);
    } catch {
      if (current === ticket) enabled = false;
    }
    label();
  }
  // Unlock this media element inside the entrance gesture for mobile browsers.
  function prime(event) {
    if (!event.isTrusted) return;
    activated = true;
    // A sound control owns its click. Priming on the same down/key event
    // would start a restored track and immediately switch it off again.
    if (!enabled || window.BNDSoundPreference.isControl(event.target)) return;
    if (inGarden()) { if (!audible()) sync(); return; }
    if (primed || !event.isTrusted || !['intro', 'loading', 'opening'].includes(stage.dataset.phase)) return;
    primed = true;
    audio.volume = 0;
    audio.play().then(() => {
      if (wanted()) sync();
      else { audio.pause(); audio.currentTime = 0; }
    }).catch(() => {});
  }
  document.addEventListener('pointerdown', prime, {capture:true});
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') prime(event);
  }, {capture:true});
  window.BNDGardenAudio = {
    get enabled() { return audible(); },
    // A blocked autoplay leaves the requested state enabled but inaudible.
    // A deliberate Sound on click must start playback on its first gesture.
    toggle() { activated = true; window.BNDSoundPreference.set(!audible()); }
  };
  window.addEventListener('v6:audio-preference',event=>{enabled=event.detail.enabled;sync();});
  new MutationObserver(sync).observe(stage, {attributes:true, attributeFilter:['data-phase', 'data-view']});
  if (trailer) for (const event of ['play', 'pause', 'ended', 'volumechange']) trailer.addEventListener(event, sync);
  window.addEventListener('reader-open', sync);
  window.addEventListener('reader-close', sync);
  window.addEventListener('bnd:book-trailer-open', sync);
  window.addEventListener('bnd:book-trailer-close', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { ++ticket; cancelAnimationFrame(frame); audio.pause(); });
  audio.addEventListener('pause', label);
  for (const type of ['playing','error','ended','emptied']) audio.addEventListener(type, label);
  let wasMuted = audio.muted;
  audio.addEventListener('volumechange', () => {
    if (wasMuted === audio.muted) return;
    wasMuted = audio.muted;
    label();
  });
  window.addEventListener('v6:language-ready',label);
  label();
})();
