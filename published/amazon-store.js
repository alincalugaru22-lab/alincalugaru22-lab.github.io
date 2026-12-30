(() => {
 'use strict';
 const markets={us:['United States','com'],gb:['United Kingdom','co.uk'],ca:['Canada','ca'],au:['Australia','com.au'],ie:['Ireland','ie'],in:['India','in'],sg:['Singapore','sg'],za:['South Africa','co.za'],be:['Belgium','com.be'],br:['Brazil','com.br'],eg:['Egypt','eg'],fr:['France','fr'],de:['Germany','de'],it:['Italy','it'],jp:['Japan','co.jp'],mx:['Mexico','com.mx'],nl:['Netherlands','nl'],pl:['Poland','pl'],sa:['Saudi Arabia','sa'],es:['Spain','es'],se:['Sweden','se'],tr:['Türkiye','com.tr'],ae:['United Arab Emirates','ae']};
 let selected='auto';try{const saved=sessionStorage.getItem('bnd-amazon-store');if(markets[saved]||saved==='original')selected=saved;}catch{}
 const region=(navigator.language||'').split('-')[1]?.toLowerCase();
 let autoMarket=markets[region]?region:({fr:'fr',de:'de',es:'es',it:'it',ja:'jp',pt:'br',nl:'nl',pl:'pl',sv:'se',tr:'tr'}[(navigator.language||'').split('-')[0]]||'us');
 const original=new WeakMap();let scheduled=false;
 const marketplaceSuffix=url=>url.hostname.replace(/^www\./,'').replace(/^amazon\./,'');
 const isProduct=url=>Object.values(markets).some(([,domain])=>url.hostname==='www.amazon.'+domain||url.hostname==='amazon.'+domain)&&/^\/(?:dp|gp\/product)\//.test(url.pathname);
 const withMarket=(label,url)=>isProduct(url)?label.replace(/\bAmazon(?:\.[a-z.]+)?(?=$|\s)/,'Amazon.'+marketplaceSuffix(url)):label;
 // A regional search is one action per book; actual edition links stay distinct.
 const suppressed=new Map();
 function restore(a){
  const before=suppressed.get(a);if(!before)return;
  if(before.display)a.style.setProperty('display',before.display,before.priority);
  else a.style.removeProperty('display');
  if(!before.hadStyle&&!a.getAttribute('style'))a.removeAttribute('style');
  suppressed.delete(a);
 }
 function deduplicate(links){
  const seen=new Map(),duplicates=new Set();
  for(const a of links){
   // Scope to a book card/reader or, on a standalone book page, its main content.
   const scope=a.closest('.catalog-info,.book-card,.card,#individual-reader')||a.closest('li')||a.closest('main')||a.parentElement;
   const url=new URL(a.getAttribute('href'),location.href);
   if(url.pathname!=='/s'||!url.searchParams.has('k'))continue;
   const key=url.hostname+'|'+url.searchParams.get('k');
   let keys=seen.get(scope);if(!keys){keys=new Set();seen.set(scope,keys);}
   if(keys.has(key)){duplicates.add(a);if(!suppressed.has(a)){
    suppressed.set(a,{display:a.style.getPropertyValue('display'),priority:a.style.getPropertyPriority('display'),hadStyle:a.hasAttribute('style')});
    a.style.setProperty('display','none','important');
   }}else keys.add(key);
  }
  for(const a of suppressed.keys())if(!duplicates.has(a))restore(a);
 }
 function titleFor(a){
  if(a.closest('#individual-reader'))return document.querySelector('#ir-title')?.textContent;
  return a.closest('li')?.querySelector('.catalog-title')?.textContent || a.closest('.book-card,.card')?.querySelector('h2,h3')?.textContent || document.querySelector('main h1')?.textContent || '';
 }
 function apply(){
  scheduled=false;
  const market=selected==='auto'?autoMarket:selected;
  const links=document.querySelectorAll('a[href*="amazon."]:not([data-amazon-original-edition]),a[href*="amzn.eu"]:not([data-amazon-original-edition])');
  links.forEach(a=>{
   const href=a.getAttribute('href');let saved=original.get(a);
   if(!saved || href!==saved.last){
    const url=new URL(href,location.href);
    // Author profiles, contact links and pre-existing shop searches are not product links.
    if(!isProduct(url)&&url.hostname!=='amzn.eu'){original.delete(a);restore(a);return;}
    saved={url:href,label:withMarket(a.textContent,url),last:href};original.set(a,saved);
   }
   let next=saved.url,label=saved.label;
   if(markets[market]){
    const host='www.amazon.'+markets[market][1];const url=new URL(saved.url,location.href);const title=titleFor(a);
    if(url.hostname!==host && url.hostname!==host.slice(4)){
     if(!title)return;
     next='https://'+host+'/s?k='+encodeURIComponent(title+' Alin Alex Calugaru');
     label='Find on Amazon.'+markets[market][1];
    }
   }
   saved.last=next;if(href!==next)a.setAttribute('href',next);
   if(a.textContent!==label)a.textContent=label;
  });
  deduplicate([...links].filter(a=>original.has(a)));
  document.querySelectorAll('[data-amazon-store]').forEach(s=>{
   if(s.value!==selected)s.value=selected;
   const automatic=s.querySelector('option[value="auto"]');
   if(automatic){const label='Auto · Amazon.'+markets[autoMarket][1];if(automatic.textContent!==label)automatic.textContent=label;}
  });
 }
 function selector(){
  const label=document.createElement('label');label.className='amazon-market';
  const caption=document.createElement('span');caption.textContent='Amazon store';caption.title='Suggested from browser settings; choose another store if needed.';
  const select=document.createElement('select');select.dataset.amazonStore='';select.setAttribute('aria-label','Choose Amazon store');
  select.add(new Option('Automatic — your country','auto'));
  select.add(new Option('Original edition link','original'));
  for(const [key,[country,domain]] of Object.entries(markets))select.add(new Option(country+' — Amazon.'+domain,key));
  select.value=selected;select.addEventListener('change',()=>{selected=select.value;try{sessionStorage.setItem('bnd-amazon-store',selected);}catch{}apply();});
  label.append(caption,select);return label;
 }
 const catalogue=document.querySelector('#library-index .book-filters fieldset');
 if(catalogue)catalogue.append(selector());
 const options=document.querySelector('#individual-reader .ir-options');
 if(options)options.append(selector());
 if(!document.querySelector('#book')&&document.querySelector('a[href*="amazon."]:not([data-amazon-original-edition]),a[href*="amzn.eu"]:not([data-amazon-original-edition])'))document.querySelector('main')?.prepend(selector());
 const observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(apply);}});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
 apply();
})();
