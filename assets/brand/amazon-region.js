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
  const markets = {"us": ["United States", "com"], "gb": ["United Kingdom", "co.uk"], "ca": ["Canada", "ca"], "au": ["Australia", "com.au"], "ie": ["Ireland", "ie"], "in": ["India", "in"], "sg": ["Singapore", "sg"], "za": ["South Africa", "co.za"], "be": ["Belgium", "com.be"], "br": ["Brazil", "com.br"], "eg": ["Egypt", "eg"], "fr": ["France", "fr"], "de": ["Germany", "de"], "it": ["Italy", "it"], "jp": ["Japan", "co.jp"], "mx": ["Mexico", "com.mx"], "nl": ["Netherlands", "nl"], "pl": ["Poland", "pl"], "sa": ["Saudi Arabia", "sa"], "es": ["Spain", "es"], "se": ["Sweden", "se"], "tr": ["Türkiye", "com.tr"], "ae": ["United Arab Emirates", "ae"]};
  const hasStore = key => Object.prototype.hasOwnProperty.call(markets, key);
  // Suggested marketplaces only. No assumption of shipping or stock.
  const neighbors = {
    NZ:'au', AT:'de', LU:'de', CH:'de', LI:'de', PT:'es', MT:'gb',
    GG:'gb', JE:'gb', IM:'gb', GI:'gb', FK:'gb', CY:'gb'
  };
  function browserCountry(locale) {
    const parts = String(locale || '').replace(/_/g,'-').split('-');
    const region = parts.slice(1).find(p => /^[a-z]{2}$/i.test(p));
    if (region) return region.toUpperCase();
    return ({fr:'FR',de:'DE',es:'ES',it:'IT',nl:'NL',pl:'PL',ja:'JP',sv:'SE',tr:'TR'})[parts[0]] || '';
  }
  let memoryStore = '';
  function getManualStore() {
    if (memoryStore) return memoryStore;
    try {
      const key = localStorage.getItem('aac-amazon-store');
      return hasStore(key) ? key : 'auto';
    } catch (_) { return 'auto'; }
  }
  let countryCode = '';
  let store = 'us';
  function getStore() {
    const manual = getManualStore();
    if (hasStore(manual)) return manual;
    const cc = countryCode.toLowerCase();
    if (hasStore(cc)) return cc;
    return neighbors[countryCode] || 'us';
  }
  function directId(edition,market) {
    if (edition.searchOnly) return '';
    if (market === 'us') return edition.asin;
    return market === 'fr' ? edition.frAsin : '';
  }
  function labelFor(edition,market) {
    return (directId(edition,market) ? '' : 'Find on ') + 'Amazon.' + markets[market][1];
  }
  function productUrl(book,edition,market) {
    const prefix = 'https://www.amazon.' + markets[market][1];
    const id = directId(edition,market);
    if (id) return prefix + '/dp/' + encodeURIComponent(id);
    const format = ['us','gb','ca','ie','au','sg','za','in'].includes(market) && edition.format ? ' ' + edition.format : '';
    return prefix + '/s?k=' + encodeURIComponent(book.title + ' Alin Alex Calugaru' + format);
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
    if (!existing) panel.innerHTML = '<label for="aac-amazon-store-select">Amazon store</label><select id="aac-amazon-store-select" aria-label="Choose Amazon store"><option value="auto">Automatic — detect country</option><option value="us">United States — Amazon.com</option><option value="gb">United Kingdom — Amazon.co.uk</option><option value="ca">Canada — Amazon.ca</option><option value="au">Australia — Amazon.com.au</option><option value="ie">Ireland — Amazon.ie</option><option value="in">India — Amazon.in</option><option value="sg">Singapore — Amazon.sg</option><option value="za">South Africa — Amazon.co.za</option><option value="be">Belgium — Amazon.com.be</option><option value="br">Brazil — Amazon.com.br</option><option value="eg">Egypt — Amazon.eg</option><option value="fr">France — Amazon.fr</option><option value="de">Germany — Amazon.de</option><option value="it">Italy — Amazon.it</option><option value="jp">Japan — Amazon.co.jp</option><option value="mx">Mexico — Amazon.com.mx</option><option value="nl">Netherlands — Amazon.nl</option><option value="pl">Poland — Amazon.pl</option><option value="sa">Saudi Arabia — Amazon.sa</option><option value="es">Spain — Amazon.es</option><option value="se">Sweden — Amazon.se</option><option value="tr">Türkiye — Amazon.com.tr</option><option value="ae">United Arab Emirates — Amazon.ae</option></select><span id="aac-amazon-store-status" aria-live="polite">Detecting your country…</span>';
    if (!existing) main.insertBefore(panel, main.firstChild);
    const select = panel.querySelector('select');
    select.value = getManualStore();
    select.addEventListener('change', () => {
      memoryStore = hasStore(select.value) ? select.value : 'auto';
      try { if (select.value === 'auto') localStorage.removeItem('aac-amazon-store'); else localStorage.setItem('aac-amazon-store', select.value); } catch (_) {}
      applyStore();
      if (memoryStore === 'auto') detectCountry().then(applyStore);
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
    const label = labelFor(edition, selectedStore);
    a.textContent = (edition.format ? edition.format + ' · ' : '') + label;
    return a;
  }
  function renderLinks(container, book, selectedStore) {
    if (!container || !book || !book.editions?.length) return;
    let holder = container.querySelector(':scope > .aac-amazon-links');
    if (!holder) {
      holder = document.createElement('div');
      holder.className = 'aac-amazon-links';
      const before = container.querySelector('section,details,button');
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
      const label = labelFor(edition, store);
      a.textContent = (edition.format ? edition.format + ' · ' : '') + label;
    });
    const panel = document.getElementById('aac-amazon-store-panel');
    if (panel) {
      const select = panel.querySelector('select');
      if (select && select.value !== getManualStore()) select.value = getManualStore();
      const status = panel.querySelector('#aac-amazon-store-status');
      const country = countryCode || 'default';
      status.textContent = getManualStore() === 'auto' ? 'Automatic selection: ' + ('Amazon.' + markets[store][1]) + ' · ' + country : 'Manual selection: ' + ('Amazon.' + markets[store][1]);
    }
  }
  function enhanceBookPage() {
    const detail = document.querySelector('.detail article');
    if (detail) {
      const heading = document.querySelector('.detail h1, main h1');
      const book = findBook(heading?.textContent || '');
      if (book) {
        detail.querySelectorAll('a[href*="amazon."],a[href*="amzn.eu"]').forEach(a => a.remove());
        renderLinks(document.querySelector('.reader-shop') || detail, book, store);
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
      if (/^[A-Z]{2}$/.test(cached || '')) { countryCode = cached; return; }
    } catch (_) {}
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const response = await fetch('https://get.geojs.io/v1/ip/country.json', {method:'GET',mode:'cors',credentials:'omit',cache:'no-store',signal:controller.signal,headers:{'Accept':'application/json'}});
      clearTimeout(timer);
      if (!response.ok) throw new Error('Country lookup unavailable');
      const data = await response.json();
      countryCode = String(data.country || data.country_code || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(countryCode)) { try { sessionStorage.setItem('aac-amazon-country', countryCode); } catch (_) {} return; }
    } catch (_) {}
    countryCode = browserCountry(navigator.language);
  }
  async function init() {
    addStyle();
    countryCode = browserCountry(navigator.language);
    store = getStore();
    enhanceBookPage();
    addStorePanel();
    applyStore();
    await detectCountry();
    applyStore();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
})();