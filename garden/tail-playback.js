/* Each scene has one introduction and one native loop. Keep the last intro frame
   visible until the preloaded loop presents a frame; never seek back to the petals. */
window.createAmbientTail = (intro, tail) => {
  const events = new EventTarget();
  let active = intro;
  let muted = intro.muted;
  let wanted = false;
  let visibleTail = false;
  let ticket = 0;
  let starting = false;
  let tailFailed = false;
  const fire = type => events.dispatchEvent(new Event(type));

  function showTail() {
    visibleTail = true;
    tail.dataset.tailActive = '';
    if (!intro.paused) intro.pause();
  }
  function hideTail() {
    visibleTail = false;
    delete tail.dataset.tailActive;
  }
  function showWhenReady() {
    const current = ticket;
    const show = () => {
      if (current === ticket && active === tail && wanted && tail.readyState >= 2 && !tail.paused) showTail();
    };
    if (typeof tail.requestVideoFrameCallback === 'function') tail.requestVideoFrameCallback(show);
    else requestAnimationFrame(show);
    // Some mobile implementations don't send a callback for the first hidden frame.
    setTimeout(show, 150);
  }
  const warm = () => { if (tail.preload !== 'auto') tail.preload = 'auto'; };
  async function play() {
    wanted = true;
    warm();
    const clip = active;
    const current = ++ticket;
    clip.muted = muted;
    starting = true;
    // The predecoded loop must be visible when play() is requested on mobile.
    // Keep the intro underneath until the first loop frame is presented.
    if (clip === tail && tail.readyState >= 2) tail.dataset.tailActive = '';
    try {
      try {
        await clip.play();
      } catch (error) {
        // If the platform only permits a muted start, keep the waterfall moving
        // and leave Sound available as an explicit gesture.
        if (clip !== tail || muted || error.name !== 'NotAllowedError' || current !== ticket) throw error;
        muted = intro.muted = tail.muted = true;
        fire('volumechange');
        await clip.play();
      }
    } finally {
      if (current === ticket) starting = false;
    }
    if (current !== ticket) {
      if (!wanted || clip !== active) clip.pause();
      return;
    }
    if (clip === tail && !visibleTail) showWhenReady();
  }
  function pause() {
    wanted = false;
    starting = false;
    ++ticket;
    intro.pause();
    tail.pause();
  }
  function reset() {
    pause();
    active = intro;
    hideTail();
    if (intro.readyState) intro.currentTime = 0;
    if (tail.readyState) tail.currentTime = 0;
  }
  async function handoff() {
    if (active !== intro || tailFailed) return;
    active = tail;
    // The full intro has ended. If paused during the handoff the next Play
    // resumes on the tail, not on the first frame of the scene.
    if (!wanted) return;
    try { await play(); }
    catch (error) {
      if (!wanted || error.name === 'AbortError') return;
      wanted = false;
      fire('pause');
    }
  }

  tail.addEventListener('loadeddata', () => {
    if (active === tail && wanted && starting) tail.dataset.tailActive = '';
  });
  intro.addEventListener('ended', handoff);
  if (typeof intro.requestVideoFrameCallback === 'function') {
    // At the last source frame there is no need to wait for the media 'ended'
    // task. Starting the tail here also covers small decoder startup costs.
    const advance = (_now, meta) => {
      if (active !== intro || intro.paused || !wanted) return;
      if (Number.isFinite(intro.duration) && meta.mediaTime >= intro.duration - 1.15 / 24) handoff();
      else intro.requestVideoFrameCallback(advance);
    };
    let frameId;
    intro.addEventListener('playing', () => {
      if (frameId !== undefined) intro.cancelVideoFrameCallback(frameId);
      frameId = intro.requestVideoFrameCallback(advance);
    });
  }
  for (const clip of [intro, tail]) {
    clip.addEventListener('playing', () => { if (clip === active) fire('playing'); });
    clip.addEventListener('pause', () => { if (clip === active) fire('pause'); });
  }
  const primaryError = () => fire('error');
  intro.addEventListener('error', primaryError);
  intro.querySelector('source')?.addEventListener('error', primaryError);
  const onTailError = () => {
    tailFailed = true;
    if (active === tail) { wanted = false; fire('pause'); }
  };
  tail.addEventListener('error', onTailError);
  tail.querySelector('source')?.addEventListener('error', onTailError);

  return {
    addEventListener: events.addEventListener.bind(events),
    get paused() { return !wanted || (active.paused && !starting); },
    get muted() { return muted; },
    set muted(value) {
      muted = !!value;
      intro.muted = tail.muted = muted;
      fire('volumechange');
    },
    get preload() { return intro.preload; },
    set preload(value) { intro.preload = value; if (value === 'auto') warm(); },
    load: () => intro.load(),
    play, pause, reset,
  };
};
