/* Accessible names for the existing mobile buttons. No new player or gesture handlers. */
(() => {
  const view = matchMedia(document.querySelector('link[href*="/assets/phone-scenes.css"]').media);
  const book = document.getElementById('book');
  const labelBefore = new Map();
  function label(control, value) {
    if (!control) return;
    if (!labelBefore.has(control)) labelBefore.set(control,control.getAttribute('aria-label'));
    if (control.getAttribute('aria-label') !== value) control.setAttribute('aria-label',value);
  }
  function update() {
    const t = text => window.V6I18n?.t(text) || text;
    if (view.matches) {
      label(document.getElementById('portal'),'Enter the garden');
      label(document.getElementById('bnd-mood-inscription'),'Choose your mood');
      const music = window.BNDSoundPreference?.name || 'Music';
      label(document.getElementById('scene-motion'),t(book.hasAttribute('data-background-paused') ? 'Play' : 'Pause'));
      label(document.getElementById('entrance-music'),music);
      label(document.getElementById('world-sound'),t('Garden music'));
      label(document.getElementById('library-sound'),t('Garden music'));
      label(document.getElementById('library-home'),t('Door'));
      label(document.getElementById('world-return'),t('Door'));
      if (book.querySelector('#literary-universe[aria-hidden=false], #library-index[aria-hidden=false], #latitude-atlas[aria-hidden=false]')) {
        label(book.querySelector('.chapter-sound'),t('Garden music'));
        return;
      }
    }
    for (const [el, original] of labelBefore) {
      if (view.matches && !el.classList.contains('chapter-sound')) continue;
      if (original === null) el.removeAttribute('aria-label');
      else el.setAttribute('aria-label',original);
      labelBefore.delete(el);
    }
  }
  view.addEventListener('change',update);
  window.addEventListener('v6:language-ready',update);
  book.addEventListener('bnd:motion',update);
  const scenes = new MutationObserver(update);
  for (const scene of book.querySelectorAll('#literary-universe, #library-index, #latitude-atlas')) {
    scenes.observe(scene,{attributes:true,attributeFilter:['aria-hidden']});
  }
  update();
})();
