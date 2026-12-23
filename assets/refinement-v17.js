/* V17: local reading shelf, editorial discovery, and explicit trailer-to-preview navigation.
   No personal data leaves this browser; no new external scripts or trackers. */
(()=>{
'use strict';
const words=['Read free preview','Back to reading','Back to books','Skip trailer','Preview ready','Save book','Saved','My saved books','Share book','Link copied','Original edition','New releases (RSS)','Discover next','No saved books yet','Copy this link'];
const translations={
fr:['Lire un extrait gratuit','Reprendre la lecture','Retour aux livres','Passer la bande-annonce','Votre extrait gratuit est prêt','Enregistrer le livre','Enregistré','Mes livres enregistrés','Partager le livre','Lien copié','Édition originale','Nouveautés (RSS)','À découvrir ensuite','Aucun livre enregistré','Copier ce lien'],
ro:['Citește fragmentul gratuit','Înapoi la lectură','Înapoi la cărți','Sari peste trailer','Fragmentul gratuit este pregătit','Salvează cartea','Salvată','Cărțile mele salvate','Distribuie cartea','Link copiat','Ediția originală','Noutăți (RSS)','Descoperă în continuare','Nicio carte salvată','Copiază acest link'],
de:['Kostenlose Leseprobe','Zurück zum Lesen','Zurück zu den Büchern','Trailer überspringen','Ihre Leseprobe ist bereit','Buch speichern','Gespeichert','Meine gespeicherten Bücher','Buch teilen','Link kopiert','Originalausgabe','Neuerscheinungen (RSS)','Als Nächstes entdecken','Keine gespeicherten Bücher','Link kopieren'],
es:['Leer muestra gratuita','Volver a la lectura','Volver a los libros','Omitir tráiler','Tu muestra gratuita está lista','Guardar libro','Guardado','Mis libros guardados','Compartir libro','Enlace copiado','Edición original','Novedades (RSS)','Descubre más','No hay libros guardados','Copia este enlace'],
it:['Leggi un estratto gratuito','Torna alla lettura','Torna ai libri','Salta il trailer','Il tuo estratto gratuito è pronto','Salva libro','Salvato','I miei libri salvati','Condividi libro','Link copiato','Edizione originale','Novità (RSS)','Scopri altro','Nessun libro salvato','Copia questo link'],
pt:['Ler amostra gratuita','Voltar à leitura','Voltar aos livros','Saltar trailer','A sua amostra gratuita está pronta','Guardar livro','Guardado','Os meus livros guardados','Partilhar livro','Ligação copiada','Edição original','Novidades (RSS)','Descobrir a seguir','Nenhum livro guardado','Copiar esta ligação'],
nl:['Lees gratis fragment','Terug naar lezen','Terug naar boeken','Trailer overslaan','Je gratis fragment is klaar','Boek opslaan','Opgeslagen','Mijn opgeslagen boeken','Boek delen','Link gekopieerd','Originele editie','Nieuwe boeken (RSS)','Ontdek meer','Nog geen opgeslagen boeken','Kopieer deze link'],
pl:['Czytaj bezpłatny fragment','Wróć do czytania','Wróć do książek','Pomiń zwiastun','Bezpłatny fragment jest gotowy','Zapisz książkę','Zapisana','Moje zapisane książki','Udostępnij książkę','Skopiowano link','Wydanie oryginalne','Nowości (RSS)','Odkryj kolejne','Brak zapisanych książek','Skopiuj ten link'],
sv:['Läs gratis utdrag','Tillbaka till läsning','Tillbaka till böckerna','Hoppa över trailern','Ditt gratis utdrag är klart','Spara bok','Sparad','Mina sparade böcker','Dela bok','Länk kopierad','Originalutgåva','Nyheter (RSS)','Upptäck mer','Inga sparade böcker','Kopiera länken'],
da:['Læs gratis uddrag','Tilbage til læsning','Tilbage til bøger','Spring trailer over','Dit gratis uddrag er klar','Gem bog','Gemt','Mine gemte bøger','Del bog','Link kopieret','Originaludgave','Nyheder (RSS)','Opdag mere','Ingen gemte bøger','Kopiér linket'],
no:['Les gratis utdrag','Tilbake til lesing','Tilbake til bøkene','Hopp over traileren','Ditt gratis utdrag er klart','Lagre bok','Lagret','Mine lagrede bøker','Del bok','Lenke kopiert','Originalutgave','Nyheter (RSS)','Oppdag mer','Ingen lagrede bøker','Kopier lenken'],
fi:['Lue ilmainen näyte','Takaisin lukemiseen','Takaisin kirjoihin','Ohita traileri','Ilmainen näyte on valmis','Tallenna kirja','Tallennettu','Tallennetut kirjani','Jaa kirja','Linkki kopioitu','Alkuperäinen painos','Uutuudet (RSS)','Löydä lisää','Ei tallennettuja kirjoja','Kopioi linkki'],
ja:['無料試し読み','読書に戻る','本に戻る','予告編をスキップ','無料試し読みができます','本を保存','保存済み','保存した本','本を共有','リンクをコピーしました','原版','新刊情報 (RSS)','次の本を探す','保存された本はありません','リンクをコピー'],
zh:['免费试读','返回阅读','返回书库','跳过预告片','免费试读已就绪','收藏图书','已收藏','我的收藏','分享图书','已复制链接','原版','新书动态 (RSS)','发现更多','暂无收藏','复制此链接']
};
function t(s){const i=words.indexOf(s);return (i>=0&&translations[window.V6I18n?.lang]?.[i])||s}
const list=document.querySelector('#books-results'),rows=[...list?.querySelectorAll('li')||[]],catalog=rows.map(row=>({row,slug:row.querySelector('[data-reader-slug]')?.dataset.readerSlug,title:row.querySelector('.catalog-title')?.textContent.trim(),genre:row.dataset.genre,lang:row.dataset.lang})).filter(x=>x.slug&&x.title);
const key='bnd-personal-shelf-v1';let saved=new Set();try{const arr=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(arr))saved=new Set(arr.filter(s=>catalog.some(x=>x.slug===s)))}catch{}
const make=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label)el.textContent=label;return el};
const action=(cls,label,fn)=>{const b=make('button',cls,t(label));b.type='button';b.addEventListener('click',fn);return b};
const status=make('p','bnd-shelf-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
function refresh(){
 catalog.forEach(({row,slug})=>{row.dataset.saved=String(saved.has(slug));row.querySelectorAll('.bnd-save-book').forEach(b=>{b.textContent=t(saved.has(slug)?'Saved':'Save book');b.setAttribute('aria-pressed',String(saved.has(slug)))})});
 document.querySelectorAll('button[data-bnd-save-slug]').forEach(b=>{const s=saved.has(b.dataset.bndSaveSlug);b.textContent=t(s?'Saved':'Save book');b.setAttribute('aria-pressed',String(s))});
 document.querySelector('#book-search')?.dispatchEvent(new Event('input'));
}
function save(slug){if(saved.has(slug))saved.delete(slug);else saved.add(slug);try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}refresh()}
function saveButton(slug){const b=action('bnd-save-book',saved.has(slug)?'Saved':'Save book',()=>save(slug));b.dataset.bndSaveSlug=slug;b.setAttribute('aria-pressed',String(saved.has(slug)));return b}
async function share(book,where=status){
 const url=new URL('/books/'+book.slug+'/',location.origin).href;
 try{if(navigator.share){await navigator.share({title:book.title,url});return}}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(url);where.textContent=t('Link copied')}catch{const field=make('input','bnd-share-fallback');field.type='url';field.readOnly=true;field.value=url;field.setAttribute('aria-label',t('Copy this link'));where.replaceChildren(field);field.focus();field.select()}
}
const filters=document.querySelector('.book-filters');if(filters){
 const tools=make('div','bnd-shelf-tools'),label=make('label','bnd-shelf-toggle'),check=make('input');check.type='checkbox';check.id='bnd-only-saved';label.append(check,document.createTextNode(t('My saved books')));check.addEventListener('change',()=>document.querySelector('#book-search')?.dispatchEvent(new Event('input')));
 const feed=make('a','bnd-feed',t('New releases (RSS)'));feed.href='/feed.xml';feed.type='application/rss+xml';tools.append(label,feed);filters.after(tools,status);
}
for(const book of catalog){
 const actions=book.row.querySelector('.catalog-actions');if(!actions)continue;
 const more=make('div','bnd-book-secondary'),feedback=make('span','bnd-card-feedback');feedback.setAttribute('role','status');more.append(saveButton(book.slug),action('bnd-share-book','Share book',()=>share(book,feedback)),feedback);actions.after(more);
}
// Only known ASINs from the actual author catalogue: original editions remain available
// without implying that an ASIN is stocked in every regional marketplace.
let loaded=false;async function originalEditions(){if(loaded)return;loaded=true;try{
 const r=await fetch('/published/reader-data.json?v=series-nav-20261223');if(!r.ok)throw Error();const data=await r.json();
 for(const b of data){const row=catalog.find(x=>x.slug===b.slug)?.row,more=row?.querySelector('.bnd-book-secondary');if(!more)continue;const url=b.editions?.[0]?.url||b.buy;if(!/^https:\/\/www\.amazon\.[a-z.]+\/dp\/[A-Z0-9]{10}(?:[/?#]|$)/i.test(url||''))continue;
 const a=make('a','bnd-original-edition',t('Original edition'));a.href=url;a.target='_blank';a.rel='noopener noreferrer sponsored';a.dataset.amazonOriginalEdition='';more.append(a);
 }
 }catch{loaded=false}}
const section=document.getElementById('library-index');if(section){const activate=()=>{if(section.getAttribute('aria-hidden')==='false')originalEditions()};new MutationObserver(activate).observe(section,{attributes:true,attributeFilter:['aria-hidden']});activate()}
function renderRelated(container,selected,close){
 const current=catalog.find(b=>b.slug===selected.slug);if(!current)return;
 const candidates=catalog.filter(b=>b.slug!==current.slug).sort((a,b)=>{const score=x=>Number(x.lang===current.lang)*2+Number(x.genre.split('|').some(g=>current.genre.split('|').includes(g)))*4+Number(x.slug===selected.series?.next)*20+Number(x.slug===selected.series?.prev)*10;return score(b)-score(a)});
 const box=make('div','bnd-related'),heading=make('h2','',t('Discover next')),nav=make('div','bnd-related-links');box.append(heading);
 for(const b of candidates.slice(0,2)){const a=make('a','',b.title);a.href='/books/'+b.slug+'/';a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!window.openPhysicalReader)return;e.preventDefault();close();setTimeout(()=>{const trigger=catalog.find(x=>x.slug===b.slug)?.row.querySelector('.bnd-read-choice');window.openPhysicalReader(b.slug,trigger)},80)});nav.append(a)}
 const controls=make('div','bnd-related-links'),feedback=make('p','bnd-related-feedback');feedback.setAttribute('role','status');controls.append(saveButton(selected.slug),action('bnd-share-book','Share book',()=>share(current,feedback)));box.append(nav,controls,feedback);container.append(box);
}
window.BNDRefinement={t,renderRelated};refresh();
window.addEventListener('storage',e=>{if(e.key!==key)return;try{const arr=JSON.parse(e.newValue||'[]');saved=new Set(Array.isArray(arr)?arr:[]);refresh()}catch{}});
})();
