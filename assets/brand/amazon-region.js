(() => {
  'use strict';
  const BOOKS = [
    { key:'moki-christmas', title:'Moki & Pip — The Last Christmas Light', aliases:[], editions:[{searchOnly:true,format:'Hardcover'}] },
    { key:'lat-inside', title:'LATITUDE 91° — Inside or Outside?', aliases:['Latitude 91°: Inside or Outside?','Latitude 91° Inside or Outside?'], editions:[{asin:'B0HR9L4CBC',format:'Paperback'},{asin:'B0HQSDLXKF',format:'Hardcover'}] },
    { key:'nodia', title:'NODIA', aliases:['Nodia'], editions:[{asin:'B0HR2Z7FVL',format:'Paperback'},{asin:'B0HR5HL18G',format:'Hardcover'}] },
    { key:'vareth', title:'VARETH', aliases:['Vareth'], editions:[{asin:'B0HRZBKD93',format:'Paperback'},{asin:'B0HR2SBYJW',format:'Hardcover'}] },
    { key:'eradyn', title:'ERADYN', aliases:[], editions:[{asin:'B0HSSB6KTC',format:'Paperback'},{asin:'B0HRWZ9MZM',format:'Hardcover'}] },
    { key:'zirat', title:'ZIRAT', aliases:['Zirat'], editions:[{asin:'B0HSSMD33B',format:'Paperback'},{asin:'B0HSP2C9J1',format:'Hardcover'}] },
    { key:'moki-sneezing-wood', title:'Moki & Pip — The Sneezing Wood', aliases:['Moki & Pip: The Sneezing Wood'], editions:[{asin:'B0HSRKZNMF',format:'Hardcover'}] },
    { key:'moki-carrot-map', title:'Moki & Pip — The Carrot Map', aliases:['Moki & Pip: The Carrot Map'], editions:[{asin:'B0HS1LVW37',format:'Hardcover'}] },
    { key:'moki-flower', title:'Moki and the Flower on the Hill', aliases:['Moki & Pip — The Flower on the Hill','Moki & Pip: The Flower on the Hill'], editions:[{asin:'B0HQ7HPTK5',format:'Hardcover'}] },
    { key:'overpark', title:'Overpark', aliases:['Overpark: Modular Vertical Parking System'], editions:[{asin:'B0HKT8K53Y'}] },
    { key:'spark-code', title:'The Spark Code', aliases:[], editions:[{asin:'B0HKD1M8SS'}] },
    { key:'code-etincelle', title:'Le Code de l’Étincelle', aliases:["Le Code de l'Étincelle",'Le Code de l Etincelle'], editions:[{asin:'B0HLD8STR4'}] },
    { key:'utcn', title:'UTCN', aliases:['UTCN: Universal Container Transit Network'], editions:[{asin:'B0HLSDVQ3Z'}] },
    { key:'h2l1', title:'H2L1 — Happiness Formula', aliases:['H2L1: Happiness Formula','H2L1 Happiness Formula'], editions:[{asin:'B0HLXW4NMT'}] },
    { key:'fuck-earth', title:'Fuck… Earth!', aliases:['Fuck... Earth!','Fuck...Earth!','Fuck Earth!'], editions:[{asin:'B0HM472XFG'}] },
    { key:'last-step', title:'The Last Step. The First Trace.', aliases:['The Last Step The First Trace','The Last Step The First Trace (AHPH)'], editions:[{asin:'B0HMVVT9YL'}] },
    { key:'genius-partner', title:'My Genius Partner Is Terror', aliases:[], editions:[{asin:'B0HMVZNKJV'}] },
    { key:'veritasis', title:'Veritasis', aliases:[], editions:[{asin:'B0HN4NM8WM'}] },
    { key:'mufilo', title:'Mufilo', aliases:[], editions:[{asin:'B0HNN9K884'}] },
    { key:'pact-ailo', title:'Pact with AILO', aliases:['Pact with Ailo'], editions:[{asin:'B0HNQLWDYX',frAsin:'B0HNQLWDYX'}] },
    { key:'pact-ailo-2', title:'Pact with AILO 2', aliases:['Pact with Ailo 2'], editions:[{asin:'B0HTBWPVD6'}] },
    { key:'return-first-age', title:'Return to the First Age', aliases:[], editions:[{asin:'B0HP9SYB4M'}] },
    { key:'13th', title:'The 13th 10.03', aliases:[], editions:[{asin:'B0HPGS249L'}] },
    { key:'zidarun', title:'Zidarun Duat', aliases:[], editions:[{asin:'B0HQ82CD5M'}] },
    { key:'my-angel', title:'My Angel, My Problem', aliases:['My Angel My Problem'], editions:[{asin:'B0HR2WXX3X'}] },
    { key:'atlas', title:'A Thousand Lies About Salvation', aliases:['A.T.L.A.S: A Thousand Lies About Salvation','ATLAS','A Thousand Lies Abaut Salvation'], editions:[{asin:'B0HRXCVZ3D'}] },
    { key:'love-sir', title:'L.O.V.E Sir!', aliases:['LOVE Sir!','L.O.V.E. Sir!'], editions:[{asin:'B0HTBWXY73'}] },
    { key:'christmas-uninvited', title:'Christmas, Uninvited', aliases:['Christmas Uninvited'], editions:[{asin:'B0HTBMNYYG',format:'Hardcover'}] }
  ];
  const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
  const candidates = BOOKS.flatMap(book => [book.title, ...(book.aliases || [])].map(alias => ({ book, alias: norm(alias) })));
  function findBook(label) {
    const n = norm(label);
    if (!n) return null;
    const exact = candidates.find(item => item.alias === n);
    if (exact) return exact.book;
    const matches = candidates.filter(item => n.includes(item.alias) || item.alias.includes(n)).sort((a,b) => b.alias.length - a.alias.length);
    return matches[0]?.book || null;
  }
  function getManualStore() { try { return localStorage.getItem('aac-amazon-store') || 'auto'; } catch (_) { return 'auto'; } }
  let countryCode = '';
  let store = 'us';
  function getStore() {
    const manual = getManualStore();
    if (manual === 'us' || manual === 'fr') return manual;
    return countryCode === 'FR' ? 'fr' : 'us';
  }
  function productUrl(book, edition, selectedStore) {
    if (edition.searchOnly) {
      return 'https://www.amazon.' + (selectedStore === 'fr' ? 'fr' : 'com') + '/s?k=' + encodeURIComponent(book.title + ' Alin Alex Calugaru');
    }
    if (selectedStore === 'fr') {
      if (edition.frAsin) return 'https://www.amazon.fr/dp/' + edition.frAsin;
      const query = book.title + ' Alin Alex Calugaru' + (edition.format ? ' ' + edition.format : '');
      return 'https://www.amazon.fr/s?k=' + encodeURIComponent(query);
    }
    return 'https://www.amazon.com/dp/' + edition.asin;
  }
  function addStyle() {
    if (document.getElementById('aac-amazon-region-style')) return;
    const style = document.createElement('style');
    style.id = 'aac-amazon-region-style';
    style.textContent = "#aac-amazon-store-panel{display:flex;flex-wrap:wrap;align-items:center;gap:9px 13px;margin:0 0 22px;padding:12px 15px;border:1px solid rgba(197,164,93,.42);border-radius:8px;background:linear-gradient(135deg,rgba(10,29,43,.96),rgba(17,24,31,.96));color:#f4e7c9;font:13px/1.5 Arial,sans-serif}#aac-amazon-store-panel label{color:#e2c47f;letter-spacing:.04em}#aac-amazon-store-panel select{max-width:100%;padding:8px 30px 8px 10px;border:1px solid #b89451;border-radius:5px;background:#101b25;color:#fff0cd;font:13px Arial,sans-serif}#aac-amazon-store-status{color:#d5c7aa;font-size:12px}.aac-amazon-links{display:flex;flex-wrap:wrap;gap:9px;margin:13px 0 17px}.aac-amazon-button{display:inline-flex!important;align-items:center;justify-content:center;min-height:38px;padding:9px 14px!important;border:1px solid #c6a45e!important;border-radius:5px!important;background:linear-gradient(135deg,#d9bd7a,#a98038)!important;color:#16130d!important;font:600 12px/1.35 Arial,sans-serif!important;letter-spacing:.02em;text-decoration:none!important;box-shadow:0 2px 8px #0003}.aac-amazon-button:hover{filter:brightness(1.09);transform:translateY(-1px)}.aac-amazon-release-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin:18px 0 26px}.aac-amazon-release{padding:16px;border:1px solid rgba(197,164,93,.35);border-radius:8px;background:linear-gradient(145deg,#102334,#0a1724);color:#f4e7c9}.aac-amazon-release h3{margin:0 0 7px;color:#e7c983;font:600 16px/1.35 Georgia,serif}.aac-amazon-release p{margin:0 0 8px;color:#d9ceb7;font:12px/1.5 Arial,sans-serif}.aac-amazon-release .aac-amazon-links{margin-bottom:0}@media(max-width:520px){#aac-amazon-store-panel{align-items:flex-start}#aac-amazon-store-panel select{width:100%}.aac-amazon-button{flex:1 1 100%}}";
    document.head.appendChild(style);
  }
  function addStorePanel() {
    const existing = document.getElementById('aac-amazon-store-panel');
    const main = document.querySelector('main');
    if (!main) return;
    const panel = existing || document.createElement('div');
    panel.id = 'aac-amazon-store-panel';
    if (!existing) panel.innerHTML = '<label for="aac-amazon-store-select">Amazon store</label><select id="aac-amazon-store-select" aria-label="Choose Amazon store"><option value="auto">Automatic — detect country</option><option value="us">United States — Amazon.com</option><option value="fr">France — Amazon.fr</option></select><span id="aac-amazon-store-status" aria-live="polite">Detecting your country…</span>';
    if (!existing) main.insertBefore(panel, main.firstChild);
    const select = panel.querySelector('select');
    select.value = getManualStore();
    select.addEventListener('change', () => {
      try { if (select.value === 'auto') localStorage.removeItem('aac-amazon-store'); else localStorage.setItem('aac-amazon-store', select.value); } catch (_) {}
      applyStore();
    });
  }
  function makeLink(book, edition, selectedStore) {
    const a = document.createElement('a');
    a.className = 'button aac-amazon-button';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.href = productUrl(book, edition, selectedStore);
    a.dataset.aacAmazonBook = book.key;
    a.dataset.aacAmazonEdition = edition.asin || 'search';
    const label = selectedStore === 'fr' ? (edition.frAsin ? 'Amazon.fr' : 'Find on Amazon.fr') : (edition.searchOnly ? 'Find on Amazon.com' : 'Amazon.com');
    a.textContent = (edition.format ? edition.format + ' · ' : '') + label;
    return a;
  }
  function renderLinks(container, book, selectedStore) {
    if (!container || !book || !book.editions?.length) return;
    let holder = container.querySelector(':scope > .aac-amazon-links');
    if (!holder) {
      holder = document.createElement('div');
      holder.className = 'aac-amazon-links';
      const before = container.querySelector('section');
      if (before) container.insertBefore(holder, before); else container.appendChild(holder);
    }
    holder.textContent = '';
    book.editions.forEach(edition => holder.appendChild(makeLink(book, edition, selectedStore)));
  }
  function applyStore() {
    store = getStore();
    document.documentElement.dataset.amazonStore = store;
    document.querySelectorAll('[data-aac-amazon-book]').forEach(a => {
      const book = BOOKS.find(item => item.key === a.dataset.aacAmazonBook);
      const edition = book?.editions.find(item => (item.asin || 'search') === a.dataset.aacAmazonEdition);
      if (!book || !edition) return;
      a.href = productUrl(book, edition, store);
      const label = store === 'fr' ? (edition.frAsin ? 'Amazon.fr' : 'Find on Amazon.fr') : (edition.searchOnly ? 'Find on Amazon.com' : 'Amazon.com');
      a.textContent = (edition.format ? edition.format + ' · ' : '') + label;
    });
    const panel = document.getElementById('aac-amazon-store-panel');
    if (panel) {
      const select = panel.querySelector('select');
      if (select && select.value !== getManualStore()) select.value = getManualStore();
      const status = panel.querySelector('#aac-amazon-store-status');
      const country = countryCode === 'FR' ? 'France' : countryCode === 'US' ? 'United States' : countryCode ? countryCode : 'location unavailable';
      status.textContent = getManualStore() === 'auto' ? 'Automatic selection: ' + (store === 'fr' ? 'Amazon.fr' : 'Amazon.com') + ' · ' + country : 'Manual selection: ' + (store === 'fr' ? 'Amazon.fr' : 'Amazon.com');
    }
  }
  function enhanceBookPage() {
    const detail = document.querySelector('.detail article');
    if (detail) {
      const heading = document.querySelector('.detail h1, main h1');
      const book = findBook(heading?.textContent || '');
      if (book) {
        detail.querySelectorAll('a[href*="amazon."],a[href*="amzn.eu"]').forEach(a => a.remove());
        renderLinks(detail, book, store);
      }
    }
    document.querySelectorAll('article.card,article.aac-amazon-release').forEach(card => {
      const title = card.dataset.amazonTitle || card.querySelector('h2,h3')?.textContent || '';
      const book = findBook(title);
      if (book) renderLinks(card, book, store);
    });
  }
  async function detectCountry() {
    if (getManualStore() !== 'auto') return;
    try {
      const cached = sessionStorage.getItem('aac-amazon-country');
      if (cached) { countryCode = cached; return; }
    } catch (_) {}
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const response = await fetch('https://get.geojs.io/v1/ip/country.json', {method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:controller.signal,headers:{'Accept':'application/json'}});
      clearTimeout(timer);
      if (!response.ok) throw new Error('Country lookup unavailable');
      const data = await response.json();
      countryCode = String(data.country || data.country_code || '').trim().toUpperCase();
      if (countryCode) { try { sessionStorage.setItem('aac-amazon-country', countryCode); } catch (_) {} return; }
    } catch (_) {}
    countryCode = String(navigator.language || '').toLowerCase().startsWith('fr') ? 'FR' : '';
  }
  async function init() {
    addStyle();
    countryCode = String(navigator.language || '').toLowerCase().startsWith('fr') ? 'FR' : '';
    store = getStore();
    enhanceBookPage();
    addStorePanel();
    applyStore();
    await detectCountry();
    applyStore();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
})();