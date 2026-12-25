(() => {
  'use strict';
  // Native WebVTT is always the source of truth. This small, keyboard-friendly
  // toggle mirrors native text-track selection without touching video playback.
  const entries = new WeakMap();
  const preference = new Map();
  // The universe feature is a different film from the Volume I book trailer.
  const tracks = {...window.BNDTrailerCaptionFiles,
    'latitude-universe-3min':{lang:'en',label:'English subtitles',src:'/published/trailers/captions/latitude-universe-3min.en.vtt'}
  };
  function disconnect(video, removeTrack = false) {
    const state = entries.get(video);
    if (!state) return;
    video.textTracks.removeEventListener('change', state.sync);
    state.track.removeEventListener('error', state.error);
    state.button.remove();
    if (removeTrack) {
      state.track.track.mode = 'disabled';
      state.track.remove();
    }
    entries.delete(video);
  }
  function bind(video, track, container, slug) {
    if (!video || !track?.track || !container) return null;
    disconnect(video);
    const button = document.createElement('button');
    button.className = 'bnd-caption-toggle';
    button.type = 'button';
    button.textContent = 'CC';
    button.setAttribute('aria-label', 'CC — ' + (track.label || 'English narration subtitles'));
    button.title = 'CC — ' + (track.label || 'English narration subtitles');
    let failed = false;
    const sync = () => {
      const showing = track.track.mode === 'showing';
      button.setAttribute('aria-pressed', String(showing));
      if (!failed) preference.set(slug, showing);
    };
    const error = () => {
      failed = true;
      track.track.mode = 'disabled';
      button.disabled = true;
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', 'CC — Narration subtitles unavailable');
      button.title = 'CC — Narration subtitles unavailable';
    };
    button.addEventListener('click', () => {
      if (failed) return;
      track.track.mode = track.track.mode === 'showing' ? 'disabled' : 'showing';
      sync();
    });
    track.addEventListener('error', error);
    video.textTracks.addEventListener('change', sync);
    container.append(button);
    if (preference.get(slug) === true) track.track.mode = 'showing';
    sync();
    entries.set(video, {track, button, sync, error});
    if (track.readyState === 3) error();
    return button;
  }
  function attach(video, slug, container) {
    disconnect(video, true);
    if (!Object.hasOwn(tracks, slug)) return null;
    const entry = tracks[slug];
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.srclang = entry.lang;
    track.label = entry.label;
    track.src = entry.src;
    track.dataset.bndCaptionTrack = slug;
    video.append(track);
    return bind(video, track, container, slug);
  }
  function init() {
    for (const track of document.querySelectorAll('video > track[data-bnd-caption-track]')) {
      const video = track.parentElement;
      const slug = track.dataset.bndCaptionTrack;
      const container = video.nextElementSibling?.matches('.bnd-caption-controls') ? video.nextElementSibling : video.closest('figure')?.querySelector('.bnd-caption-controls');
      if (container && !entries.has(video)) bind(video, track, container, slug);
    }
    // The cinema chapter remains lazy; the VTT is attached only upon entering it.
    const video = document.getElementById('latitude-trailer');
    const container = document.getElementById('latitude-caption-controls');
    if (video && container) {
      const syncCinema = () => {
        if (location.hash === '#latitude-91' && !entries.has(video)) attach(video, video.dataset.captionSlug || 'latitude-91-inside-or-outside', container);
      };
      window.addEventListener('hashchange', syncCinema);
      window.addEventListener('v6:latitude:chapter', syncCinema);
      syncCinema();
    }
  }
  window.BNDTrailerCaptions = Object.freeze({attach, detach: video => disconnect(video, true)});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
