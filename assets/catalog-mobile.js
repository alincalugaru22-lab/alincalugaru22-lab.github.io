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
    genre.value = language.value = search.value = '';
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
  window.addEventListener('v6:language-ready', refresh);
  compact.addEventListener('change', () => {
    const focused = document.activeElement;
    if (fields.contains(focused) || shelf.contains(focused)) expanded = true;
    if (!compact.matches && (focused === toggle || focused === reset)) search.focus({preventScroll: true});
    refresh();
  });
  refresh();
})();
