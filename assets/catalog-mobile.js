/* Progressive disclosure only. Filtering, stores, reading history and the
   personal shelf still belong to their original controls and event handlers. */
(() => {
  'use strict';
  const page = document.getElementById('library-index');
  const form = page?.querySelector('.book-filters');
  const fields = form?.querySelector('fieldset');
  const search = form?.querySelector('#book-search');
  const genre = form?.querySelector('#book-genre');
  const language = form?.querySelector('#book-lang');
  const market = form?.querySelector('[data-amazon-store]');
  const result = page?.querySelector('#book-result');
  const shelf = page?.querySelector('.bnd-shelf-tools');
  const saved = shelf?.querySelector('#bnd-only-saved');
  if (!fields || !search || !genre || !language || !saved) return;

  const labels = {
    en: ['Filters', 'Reset'], fr: ['Filtres', 'Réinitialiser'], ro: ['Filtre', 'Resetează'],
    de: ['Filter', 'Zurücksetzen'], es: ['Filtros', 'Restablecer'], it: ['Filtri', 'Azzera'],
    pt: ['Filtros', 'Redefinir'], nl: ['Filters', 'Herstellen'], pl: ['Filtry', 'Wyczyść'],
    sv: ['Filter', 'Återställ'], da: ['Filtre', 'Nulstil'], no: ['Filtre', 'Nullstill'],
    fi: ['Suodata', 'Nollaa'], ja: ['絞り込み', 'リセット'], zh: ['筛选', '重置']
  };
  const locale = window.V6I18n?.lang || 'en';
  const [filtersText, resetText] = labels[locale] || labels.en;
  // Preserve the catalogue's language/genre keys (including implicit option
  // values). Labels are presentation only, including in the closed summary.
  if (locale === 'fr') {
    const french = new Map([
      ['English', 'Anglais'], ['French', 'Français'], ['Science fiction', 'Science-fiction'],
      ['Speculative fiction', 'Fiction spéculative'], ['Mystery', 'Mystère'],
      ['Children', 'Jeunesse'], ['Comedy', 'Comédie'], ['Reflection', 'Réflexion'],
      ['Technology', 'Technologie'], ['original', 'Lien de l’édition originale']
    ]);
    for (const option of fields.querySelectorAll('option')) {
      if (french.has(option.value)) option.label = french.get(option.value);
    }
    form.setAttribute('aria-label', 'Rechercher dans le catalogue');
    fields.setAttribute('aria-label', 'Filtres du catalogue');
    const back = page.querySelector('.sheet__back[href="#library"]');
    if (back) back.textContent = 'Retour aux livres publiés';
    page.querySelector('.sheet__scroll')?.setAttribute('aria-label', 'Contenu du catalogue');
    if (market) {
      const caption = fields.querySelector('.amazon-market span');
      caption.textContent = 'Boutique Amazon';
      caption.title = 'Boutique suggérée selon les paramètres du navigateur.';
      market.setAttribute('aria-label', 'Boutique Amazon');
    }
  }
  const compact = matchMedia('(max-width: 760px), (max-width: 980px) and (max-height: 500px)');
  // A filter removed from the phone layout must not restrict its results.
  // Keep the desktop choice only until Reset or the next desktop layout.
  const phone = matchMedia(document.querySelector('link[href*="/assets/phone-scenes.css"]').media);
  const originalHint = search.placeholder;
  let desktopGenre = '';
  function syncPhone() {
    search.placeholder = phone.matches ? (locale === 'fr' ? 'Rechercher un livre' :
      search.labels[0]?.textContent.trim() || 'Search books') : originalHint;
    if (phone.matches) {
      if (!genre.value) return;
      desktopGenre = genre.value;
      genre.value = '';
    } else {
      if (!desktopGenre) return;
      genre.value = desktopGenre;
      desktopGenre = '';
    }
    genre.dispatchEvent(new Event('change', {bubbles:true}));
  }
  const button = (name, text) => {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = name;
    control.lang = locale;
    control.textContent = text;
    return control;
  };
  const toggle = button('bnd-catalog-toggle', filtersText);
  const reset = button('bnd-catalog-reset', resetText);
  const status = document.createElement('div');
  const summary = document.createElement('span');
  fields.id ||= 'bnd-catalog-fields';
  shelf.id ||= 'bnd-catalog-shelf';
  toggle.setAttribute('aria-controls', fields.id + ' ' + shelf.id);
  status.className = 'bnd-catalog-status';
  summary.id = 'bnd-catalog-summary';
  status.append(summary, reset);
  fields.before(toggle, status);

  let expanded = false;
  function refresh() {
    const mobile = compact.matches;
    form.classList.toggle('bnd-catalog-compact', mobile);
    toggle.hidden = !mobile;
    toggle.setAttribute('aria-expanded', String(expanded));
    fields.hidden = shelf.hidden = mobile && !expanded;
    const selected = [genre, language].filter(el => el.value).map(el => el.selectedOptions[0].label);
    if (saved.checked) selected.push(window.BNDRefinement?.t('Saved') || saved.closest('label').textContent.trim());
    // A regional preference is not a search restriction. Reset keeps it and all saved titles.
    reset.hidden = !search.value && !selected.length;
    if (market?.value && market.value !== 'auto') {
      selected.push(market.selectedOptions[0].label.split(' — ').pop());
    }
    const text = selected.join(' · ');
    if (summary.textContent !== text) summary.textContent = text;
    status.hidden = !mobile || (!selected.length && reset.hidden);
    if (selected.length) toggle.setAttribute('aria-describedby', summary.id);
    else toggle.removeAttribute('aria-describedby');
    if (result) {
      let count = result.textContent;
      // Zero matches within an existing shelf does not mean the shelf is empty.
      if (saved.checked && count === window.BNDRefinement?.t('No saved books yet') &&
          page.querySelector('#books-results li[data-saved="true"]')) {
        count = locale === 'en' || locale === 'fr' ? 'No titles match your filters.' :
          '0 · ' + window.BNDRefinement.t('My saved books');
      }
      if (locale === 'fr') {
        count = count.replace(/^(\d+) title(s?)$/, '$1 titre$2')
          .replace('No titles match your filters.', 'Aucun titre ne correspond à ces filtres.');
      }
      if (count !== result.textContent) result.textContent = count;
    }
  }

  toggle.addEventListener('click', () => {
    expanded = !expanded;
    refresh();
  });
  reset.addEventListener('click', () => {
    desktopGenre = genre.value = language.value = search.value = '';
    saved.checked = false;
    toggle.focus({preventScroll: true});
    search.dispatchEvent(new Event('input'));
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (compact.matches && document.activeElement === search) search.blur();
  });
  search.addEventListener('input', refresh);
  for (const select of [genre, language, ...document.querySelectorAll('[data-amazon-store]')]) {
    select.addEventListener('change', refresh);
  }
  phone.addEventListener('change', syncPhone);
  window.addEventListener('pageshow', syncPhone);
  window.addEventListener('v6:language-ready', () => { syncPhone(); refresh(); });
  syncPhone();
  compact.addEventListener('change', () => {
    const focused = document.activeElement;
    if (fields.contains(focused) || shelf.contains(focused)) expanded = true;
    if (!compact.matches && (focused === toggle || focused === reset)) search.focus({preventScroll: true});
    refresh();
  });
  refresh();
})();

/* Phone gallery. Enhance the existing list without copying its reader, store,
   favourite or sharing controls. Keep the desktop/no-script catalogue usable. */
(() => {
  'use strict';
  const page = document.getElementById('library-index');
  const list = page?.querySelector('#books-results');
  const back = page?.querySelector('.sheet__back');
  const scroll = page?.querySelector('.sheet__scroll');
  const search = page?.querySelector('#book-search');
  const phoneStyle = document.querySelector('link[href*="/assets/phone-scenes.css"]');
  if (!list || !back || !scroll || !search || !phoneStyle || !window.HTMLDialogElement?.prototype.showModal) return;

  const media = matchMedia(phoneStyle.media);
  const titleOf = row => row.querySelector('.catalog-title');
  const entries = new Map(Array.from(list.children, row => [titleOf(row).dataset.readerSlug, row]));
  const t = key => window.V6I18n?.t(key) || key;
  const studioText = {
    en:'Back to studio', fr:'Retour au studio', ro:'Înapoi în studio', de:'Zurück ins Studio',
    es:'Volver al estudio', it:'Torna allo studio', pt:'Voltar ao estúdio', nl:'Terug naar de studio',
    pl:'Wróć do studia', sv:'Tillbaka till studion', da:'Tilbage til studiet', no:'Tilbake til studioet',
    fi:'Takaisin studioon', ja:'書斎に戻る', zh:'返回书房'
  };
  const make = (name, cls) => Object.assign(document.createElement(name), {className:cls});
  const sheet = make('dialog','bnd-book-sheet');
  sheet.setAttribute('aria-labelledby','bnd-detail-heading');
  const dismiss = make('button','bnd-detail-close');
  dismiss.type = 'button';
  dismiss.autofocus = true;
  const summary = make('div','bnd-detail-summary');
  const art = make('img','bnd-detail-cover');
  art.alt = '';
  art.decoding = 'async';
  const copy = make('div','bnd-detail-copy');
  const heading = make('h3','bnd-detail-heading');
  heading.id = 'bnd-detail-heading';
  const genre = make('p','bnd-detail-genre');
  const hook = make('p','bnd-detail-intro');
  copy.append(heading,genre);
  summary.append(art,copy);
  sheet.append(dismiss,summary,hook);
  let current = null, blurbs = null, loading = false, rememberedScroll = 0;
  let previousBack = back.textContent;
  const inCatalog = () => location.hash === '#library-index';
  const fromStudio = () => inCatalog() && history.state?.bndStudioCatalog;
  function refreshBack() {
    const direct = fromStudio();
    const label = direct ? studioText[window.V6I18n?.lang] || studioText.en : previousBack;
    if (back.textContent !== label) back.textContent = label;
    back.setAttribute('href',direct ? '/' : '#library');
  }
  function refreshHook() {
    if (!current) return;
    hook.textContent = blurbs?.[current.slug] || '';
    hook.hidden = !hook.textContent;
  }
  function warmDetails() {
    if (blurbs || loading || !media.matches || !inCatalog()) return;
    loading = true;
    fetch('/assets/phone-blurbs.json?v=catalog42').then(r => r.ok ? r.json() : null)
      .then(data => { blurbs = data; refreshHook(); })
      .catch(() => { /* Keep the actions available if the blurb cannot load. */ })
      .finally(() => { loading = false; });
  }
  function refreshLabels() {
    dismiss.setAttribute('aria-label',t('Close'));
    if (current) {
      const trailer = current.actions.querySelector('.bnd-watch-choice');
      if (trailer) trailer.textContent = t('Watch trailer');
    }
    refreshBack();
  }
  function closeDetails() {
    if (!current) return;
    const {info,actions,extras,origin,row} = current;
    current = null;
    if (sheet.open) sheet.close();
    info.append(actions,extras);
    sheet.remove();
    art.removeAttribute('src');
    if (!inCatalog() || page.inert || document.querySelector('dialog[open]')) return;
    const target = row.hidden ? search : origin;
    if (!target?.isConnected) return;
    target.focus({preventScroll:!row.hidden});
    // A same-document Back can clear focus after popstate has closed the
    // sheet. Recover only a lost focus, never override a new interaction.
    setTimeout(() => {
      if (current || !inCatalog() || page.inert || document.querySelector('dialog[open]')) return;
      if (!target.isConnected || target.closest('[inert],[hidden]') || !target.getClientRects().length) return;
      if (document.activeElement === document.body || document.activeElement === document.documentElement)
        target.focus({preventScroll:true});
    },0);
  }
  function dismissDetails() {
    if (!current) return;
    if (history.state?.bndBookDetail === current.slug && !history.state?.bndReader) {
      history.back();
    } else closeDetails();
  }
  function showDetails(row,origin,push) {
    if (!row || row.hidden || page.inert || !inCatalog()) return;
    const title = titleOf(row);
    const slug = title.dataset.readerSlug;
    if (current?.slug === slug) return;
    const info = row.querySelector('.catalog-info');
    const actions = info.querySelector('.catalog-actions');
    const extras = info.querySelector('.bnd-book-secondary');
    const image = row.querySelector('.catalog-cover img');
    if (!actions || !extras || !image) return;
    closeDetails();
    current = {row,slug,origin,info,actions,extras};
    const lang = row.dataset.lang === 'French' ? 'fr' : 'en';
    heading.lang = hook.lang = lang;
    heading.textContent = title.textContent;
    genre.textContent = info.querySelector('small').textContent;
    art.src = image.currentSrc || image.src || image.dataset.src;
    refreshHook();
    refreshLabels();
    warmDetails();
    // Remain under the original li for delegated reader clicks, retailer
    // de-duplication, translated labels, late editions and resume updates.
    info.append(sheet);
    sheet.append(actions,extras);
    sheet.showModal();
    sheet.scrollTop = 0;
    if (push) {
      try { history.pushState({...history.state,bndBookDetail:slug},''); }
      catch { /* The native close button is also usable without History API. */ }
    }
  }
  function changeLayout() {
    page.classList.toggle('bnd-phone-gallery',media.matches);
    for (const [slug,row] of entries) {
      const cover = row.querySelector('.catalog-cover'), title = titleOf(row);
      const save = row.querySelector('.bnd-save-book');
      if (media.matches) {
        title.id ||= 'bnd-card-' + slug;
        cover.setAttribute('aria-labelledby',title.id);
        cover.setAttribute('aria-haspopup','dialog');
        title.setAttribute('aria-haspopup','dialog');
        title.tabIndex = -1;
        if (save) {
          save.id ||= 'bnd-heart-' + slug;
          save.setAttribute('aria-labelledby',save.id+' '+title.id);
        }
      } else {
        cover.removeAttribute('aria-labelledby');
        cover.removeAttribute('aria-haspopup');
        title.removeAttribute('aria-haspopup');
        title.removeAttribute('tabindex');
        save?.removeAttribute('aria-labelledby');
      }
    }
    warmDetails();
  }
  function sync() {
    refreshBack();
    warmDetails();
    const state = history.state;
    const row = inCatalog() && entries.get(state?.bndBookDetail);
    if (!row || row.hidden) {
      closeDetails();
    } else if (media.matches && !state?.bndReader && !current) {
      showDetails(row,row.querySelector('.catalog-cover'),false);
    }
  }
  const ordinary = e => !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  list.addEventListener('click', event => {
    if (!media.matches || !ordinary(event)) return;
    const target = event.target.closest('a.catalog-cover,a.catalog-title');
    if (!target) return;
    const row = target.closest('li');
    if (!row?.querySelector('.bnd-book-secondary')) return;
    event.preventDefault();
    showDetails(row,row.querySelector('.catalog-cover'),true);
  });
  // Run after the button's own save handler. In a native click a microtask
  // queued in capture can run before that handler has updated the filters.
  list.addEventListener('click', event => {
    const save = event.target.closest('.bnd-save-book');
    const row = save?.closest('li');
    if (!row?.hidden) return;
    if (current?.row === row) return dismissDetails();
    const rows = Array.from(list.children);
    const index = rows.indexOf(row);
    const next = rows.slice(index + 1).find(item => !item.hidden)
      || rows.slice(0, index).reverse().find(item => !item.hidden);
    (next?.querySelector('.bnd-save-book') || search).focus();
  });
  dismiss.addEventListener('click',dismissDetails);
  sheet.addEventListener('cancel',e => { e.preventDefault(); dismissDetails(); });
  sheet.addEventListener('click',e => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismissDetails();
  });
  back.addEventListener('click',event => {
    if (fromStudio() && ordinary(event)) { event.preventDefault(); history.back(); }
  });
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape' || event.defaultPrevented || !inCatalog() ||
        document.querySelector('dialog[open]')) return;
    if (media.matches && event.target === search && search.value) {
      event.preventDefault();
      search.value = '';
      search.dispatchEvent(new Event('input',{bubbles:true}));
    } else if (fromStudio()) {
      event.preventDefault();
      history.back();
    }
  },true);
  scroll.addEventListener('scroll',() => {
    if (fromStudio() && !page.inert) rememberedScroll = scroll.scrollTop;
  },{passive:true});
  window.addEventListener('hashchange',() => {
    sync();
    if (fromStudio() && rememberedScroll) {
      const offset = rememberedScroll;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (fromStudio()) scroll.scrollTop = offset;
      }));
    }
  });
  window.addEventListener('popstate',sync);
  window.addEventListener('v6:language-ready',refreshLabels);
  media.addEventListener('change',changeLayout);
  changeLayout();
  refreshLabels();
  sync();
})();
