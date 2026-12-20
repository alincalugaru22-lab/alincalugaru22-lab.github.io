(() => {
  const page = document.querySelector('#latitude-trailer-link');
  const video = document.querySelector('#latitude-trailer');
  if (!page || !video) return;
  const route = '#latitude-91';
  function attachTrailer() {
    const source=video.querySelector('source[data-src]');
    if (!source) return;
    source.src=source.dataset.src; delete source.dataset.src; video.controls=true;video.load();
  }
  // Direct links show the poster and a Play button without fetching 13 MB.
  const playButton=document.createElement('button');
  playButton.type='button';playButton.className='latitude-load';playButton.textContent='Play trailer';
  playButton.addEventListener('click',()=>{attachTrailer();video.play().catch(()=>{});playButton.hidden=true;});
  video.parentElement.append(playButton);
  video.addEventListener('playing',()=>{playButton.hidden=true;});
  const cc = document.querySelector('#latitude-cc');
  const getTrack = () => video.textTracks[0];
  const syncCC = () => cc?.setAttribute('aria-pressed', String(getTrack()?.mode === 'showing'));
  cc?.addEventListener('click', () => {
    const track = getTrack();
    if (track) track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
    syncCC();
  });
  video.textTracks.addEventListener('change', syncCC);
  syncCC();
  // Playback is tied to a deliberate tap, not an unexpected page-load sound.
  page.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    const play = () => {
      attachTrailer();playButton.hidden=true;
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => { /* The native Play button remains available. */ });
    };
    if (typeof window.v6Navigate === 'function') window.v6Navigate(route,play);
    else { location.hash = route; play(); }
  });
  const stopOutsideCinema = () => {
    if (location.hash !== route) video.pause();
  };
  window.addEventListener('hashchange', stopOutsideCinema);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
  });
  window.addEventListener('pagehide', () => video.pause());
})();
