/* Optional first-party audience measurement, loaded only after explicit consent.
 * No contact submissions, child-book routes, personal identifiers or query strings.
 */
(() => {
  'use strict';
  const site = 'alinalexcalugaru.com';
  const production = location.hostname === site || location.hostname === 'www.' + site;
  // Explicit local QA only. The preview has no access to live consent or tracking.
  const preview = !production && /^(?:localhost|127\.0\.0\.1|[\w.-]+\.chatgpt\.site)$/.test(location.hostname)
    && new URLSearchParams(location.search).get('preview') === 'audience';
  if (!production && !preview) return;
  const KEY = 'bnd-audience-consent-v1', MAX_AGE = 180 * 86400000;
  const privacy = /^\/privacy\/?$/.test(location.pathname);
  const excluded = p => /^\/(?:contact(?:\/|$)|privacy(?:\/|$)|books\/(?:moki(?:-|\/)|mufilo(?:\/|$))|series\/moki(?:-|\/)|reading\/rabbit-books-for-kids(?:\/|$))/.test(p);
  const signal = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  let memory = null, panel = null, loaded = false, started = false, lastBook = '';
  const pending = [], MAX_PENDING = 8, MAX_DELAY = 30000;
  function choice() {
    try {
      const raw = (preview ? sessionStorage : localStorage).getItem(KEY);
      if (!raw) return memory;
      const x = JSON.parse(raw);
      return (x.value === 'yes' || x.value === 'no') && Date.now() >= x.time && Date.now() - x.time < MAX_AGE ? x.value : null;
    } catch { return memory; }
  }
  const childBook = () => /^(?:moki(?:-|$)|mufilo$)/.test(rawBook());
  const eligible = () => !excluded(location.pathname) && !childBook() && location.hash !== '#contact';
  const enabled = () => production && choice() === 'yes' && !signal() && eligible();
  const bookSlugs = new Set(["atherion", "atlas", "christmas-uninvited", "elyndar", "engaged-by-typo", "eradyn", "fuck-earth", "h2l1-happiness-formula", "herythan", "how-to-break-up-in-public", "karveth", "kryvan", "latitude-91-inside-or-outside", "le-code-de-letincelle", "love-sir", "my-angel-my-problem", "my-genius-partner-is-terror", "nodia", "overpark", "pact-with-ailo", "pact-with-ailo-2", "return-to-the-first-age", "thareon", "the-13th-10-03", "the-death-filter", "the-last-step-the-first-trace", "the-spark-code", "the-universe-that-died-twice", "utcn", "vareth", "veritasis", "zidarun-duat", "zirat"]);
  const cleanSlug = x => bookSlugs.has(x) ? x : "";
  function rawBook() {return new URLSearchParams(location.search).get('read') || history.state?.bndReader || location.pathname.match(/^\/books\/([^/]+)/)?.[1] || ''; }
  function currentBook() { return cleanSlug(rawBook()); }
  function originOnly(x) {
    try {const u = new URL(x); return /^https?:$/.test(u.protocol) ? u.origin : '';} catch {return '';}
  }
  window.bndAudienceBeforeSend = (type,payload) => {
    if (!enabled() || type !== 'event' || !payload || (payload.name && !['preview_open','retailer_click'].includes(payload.name))) return false;
    const clean = {};
    for (const k of ['website','hostname','screen','language','salt']) if (payload[k] !== undefined) clean[k] = payload[k];
    clean.url = location.origin + location.pathname;
    clean.title = document.title.slice(0,200);
    clean.referrer = originOnly(document.referrer);
    if (payload.name) {
      clean.name = payload.name;
      clean.data = {};
      const book = cleanSlug(payload.data?.book);
      if (book) clean.data.book = book;
      const retailer = payload.data?.retailer;
      if (['Amazon','Google Play Books','Kobo','Fnac'].includes(retailer)) clean.data.retailer = retailer;
    }
    return clean;
  };
  function discard() { pending.length=0; }
  function send(name,data) {
    if (!enabled()) {discard();return;}
    if (!started || !window.umami?.track) {
      // Only already-consented, allowlisted events wait in this document's memory.
      if (name && pending.length < MAX_PENDING) {
        const book=cleanSlug(data?.book), retailer=data?.retailer;
        if (name==='preview_open' && book) pending.push({name,data:{book},time:Date.now()});
        else if (name==='retailer_click' && ['Amazon','Google Play Books','Kobo','Fnac'].includes(retailer))
          pending.push({name,data:book?{book,retailer}:{retailer},time:Date.now()});
      }
      return;
    }
    try {const p = name ? window.umami.track(name,data) : window.umami.track(); p?.catch?.(()=>{});} catch {}
  }
  function ready() {
    if (!enabled()) {discard();return;}
    if (!window.umami?.track) {discard();return;}
    if (!started) {started=true;send();}
    const events=pending.splice(0);
    for(const event of events) if(enabled() && Date.now()-event.time<=MAX_DELAY) send(event.name,event.data);
  }
  function start() {
    if (!enabled()) {discard();return;}
    if (loaded) {if (window.umami?.track) ready();return;}
    loaded = true;
    const script = document.createElement('script');
    script.src = 'https://cloud.umami.is/script.js';
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    Object.entries({
      'website-id':'5aa6718e-64e8-425a-a8b1-4f017c53ab19',
      'domains':site+',www.'+site,
      'auto-track':'false','exclude-search':'true','exclude-hash':'true',
      'do-not-track':'true','before-send':'bndAudienceBeforeSend',
      'salt-rotation':'daily'
    }).forEach(([k,v])=>script.setAttribute('data-'+k,v));
    script.onload = ready;
    script.onerror = () => {loaded=false;discard();script.remove();};
    document.head.appendChild(script);
  }
  // Keep the unresolved notice in the scrolling catalogue footer. Filtering
  // down to a single saved title must never put its star behind a fixed panel.
  const catalogue = document.getElementById('library-index');
  const results = catalogue?.querySelector('#books-results');
  function placePanel() {
    if (!panel) return;
    if (results && catalogue.getAttribute('aria-hidden') === 'false') {
      if (panel.previousElementSibling !== results) results.after(panel);
    } else if (panel.parentNode !== document.body) document.body.appendChild(panel);
  }
  if (results) new MutationObserver(placePanel).observe(catalogue, {
    attributes:true, attributeFilter:['aria-hidden']
  });
  let resize;
  function dismiss() {
    resize?.disconnect();
    resize = null;
    panel?.remove();
    panel = null;
  }
  function select(value) {
    memory = value;
    try { (preview ? sessionStorage : localStorage).setItem(KEY,JSON.stringify({value,time:Date.now()})); } catch {}
    dismiss();
    updateSettings();
    if (value==='yes') start(); else {started=false;discard();}
  }
  const copy = {
    en:['Optional audience statistics','Allow optional audience measurement to help improve this website? No advertising or tracking cookies. Only if you are 15 or older.','Accept','Reject','Privacy'],
    fr:['Statistiques facultatives','Autoriser la mesure d’audience pour améliorer ce site ? Sans publicité ni cookies de suivi. Uniquement à partir de 15 ans.','Accepter','Refuser','Confidentialité'],
    ro:['Statistici opționale','Permiți măsurarea audienței pentru îmbunătățirea site-ului? Fără reclame sau cookie-uri de urmărire. Numai de la 15 ani.','Accept','Refuz','Confidențialitate'],
    de:['Optionale Statistik','Besuchsmessung zur Verbesserung der Website erlauben? Keine Werbung oder Tracking-Cookies. Nur ab 15 Jahren.','Akzeptieren','Ablehnen','Datenschutz'],
    es:['Estadísticas opcionales','¿Permitir la medición de audiencia para mejorar este sitio? Sin publicidad ni cookies de seguimiento. Solo a partir de 15 años.','Aceptar','Rechazar','Privacidad'],
    it:['Statistiche facoltative','Consentire la misurazione del pubblico per migliorare il sito? Senza pubblicità né cookie di tracciamento. Solo dai 15 anni.','Accetta','Rifiuta','Privacy'],
    pt:['Estatísticas opcionais','Permitir a medição de audiência para melhorar este site? Sem publicidade ou cookies de rastreio. Apenas a partir dos 15 anos.','Aceitar','Recusar','Privacidade'],
    nl:['Optionele statistieken','Publieksmeting toestaan om deze site te verbeteren? Geen advertenties of trackingcookies. Alleen vanaf 15 jaar.','Accepteren','Weigeren','Privacy'],
    pl:['Opcjonalne statystyki','Zezwolić na pomiar odbiorców w celu ulepszenia strony? Bez reklam i śledzących plików cookie. Tylko od 15. roku życia.','Akceptuję','Odrzucam','Prywatność'],
    sv:['Valfri statistik','Tillåta besöksmätning för att förbättra webbplatsen? Ingen reklam eller spårningscookies. Endast från 15 år.','Godkänn','Avvisa','Integritet'],
    da:['Valgfri statistik','Tillad besøgsmåling for at forbedre webstedet? Ingen reklamer eller sporingscookies. Kun fra 15 år.','Acceptér','Afvis','Privatliv'],
    no:['Valgfri statistikk','Tillat besøkstall for å forbedre nettstedet? Ingen reklame eller sporingskapsler. Kun fra 15 år.','Godta','Avvis','Personvern'],
    fi:['Valinnaiset tilastot','Sallitaanko kävijämittaus sivuston parantamiseksi? Ei mainoksia tai seurantaevästeitä. Vain 15 vuotta täyttäneille.','Hyväksy','Hylkää','Tietosuoja'],
    ja:['任意のアクセス統計','サイト改善のためアクセス統計を許可しますか？広告や追跡クッキーは使用しません。15歳以上の方のみ。','許可','拒否','プライバシー'],
    zh:['可选访问统计','是否允许为改进网站进行访问统计？没有广告或跟踪 Cookie。仅限 15 岁以上。','接受','拒绝','隐私']
  };
  function language() {
    const l=(document.documentElement.dataset.interfaceLanguage || (location.pathname==='/' ? navigator.language : document.documentElement.lang) || 'en').toLowerCase().split('-')[0];
    return l==='nb'||l==='nn'?'no':(copy[l]?l:'en');
  }
  function btn(label,value) {
    const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>select(value));return b;
  }
  function show() {
    if (privacy || !eligible() || signal() || choice() || panel) return;
    const l=language(), [title,body,yes,no,link]=copy[l];
    panel=document.createElement('aside');panel.id='bnd-audience-choice';panel.lang=l;panel.setAttribute('aria-label',title);
    const heading=document.createElement('strong'); heading.textContent=title;
    const p=document.createElement('p');p.textContent=body;
    const controls=document.createElement('div');controls.className='bnd-audience-buttons';
    controls.append(btn(yes,'yes'),btn(no,'no'));
    const a=document.createElement('a');a.href='/privacy/#audience-statistics';a.textContent=link;controls.append(a);
    const text=document.createElement('div');text.className='bnd-audience-copy';text.append(heading,p);
    panel.append(text,controls);placePanel();
    // At large text sizes, keep the full disclosure reachable above both choices.
    if (window.ResizeObserver) {
      resize = new ResizeObserver(() => {
        if (text.scrollHeight > text.clientHeight) text.tabIndex = 0;
        else text.removeAttribute('tabindex');
      });
      resize.observe(text);
      resize.observe(p);
    } else text.tabIndex = 0;
  }
  function updateSettings() {
    const node=document.getElementById('bnd-audience-status');
    if(node) node.textContent=signal()?'Disabled by your browser privacy settings.':choice()==='yes'?'Allowed.':choice()==='no'?'Disabled.':'Not selected (disabled).';
  }
  document.getElementById('bnd-audience-allow')?.addEventListener('click',()=>select('yes'));
  document.getElementById('bnd-audience-deny')?.addEventListener('click',()=>select('no'));
  window.addEventListener('storage',e=>{
    // Another tab (including the Privacy page) can set, revoke or clear consent.
    if ((e.key!==KEY && e.key!==null) || e.storageArea!==(preview ? sessionStorage : localStorage)) return;
    memory=null;
    updateSettings();
    if (choice()) dismiss();
    else if (!document.getElementById('individual-reader')?.open) show();
    if (enabled()) start();
    else {started=false;discard();}
  });
  window.addEventListener('reader-open',()=> {
    const b=currentBook();
    lastBook=b;
    if (!enabled()) {discard();dismiss();return;}
    if (b) send('preview_open',{book:b});
  });
  window.addEventListener('reader-close',()=>{lastBook='';if (enabled()) start();else show();});
  document.addEventListener('click',e=>{
    if (!enabled()) return;
    const a=e.target instanceof Element?e.target.closest('a[href]'):null;
    if (!a) return;
    let u; try {u=new URL(a.href,location.href);} catch {return;}
    if(u.protocol!=='https:')return;
    const host=u.hostname.toLowerCase();
    let retailer='';
    if(/(^|\.)amazon\.(?:com|co\.uk|ca|fr|de|it|es|nl|se|pl|com\.be|com\.mx|com\.br|co\.jp|in|sg|ae|sa|com\.au|com\.tr|co\.za|eg|ie)$/.test(host)||host==='amzn.eu')retailer='Amazon';
    else if(host==='play.google.com'&&u.pathname.startsWith('/store/books'))retailer='Google Play Books';
    else if(/(^|\.)kobo\.com$/.test(host))retailer='Kobo';
    else if(/(^|\.)fnac\.com$/.test(host))retailer='Fnac';
    if(retailer) {const book=currentBook()||lastBook;send('retailer_click',book?{retailer,book}:{retailer});}
  },true);
  window.addEventListener('hashchange',()=> {if(!eligible()) {discard();dismiss();} else if(choice()==='yes')start();else show();});
  window.addEventListener('pagehide',discard);
  updateSettings();
  if (enabled()) start(); else show();
})();
