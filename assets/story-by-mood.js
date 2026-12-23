(()=>{
'use strict';
const trigger=document.getElementById('bnd-mood-inscription'),dialog=document.getElementById('bnd-mood-dialog'),results=document.getElementById('bnd-mood-results'),status=document.getElementById('bnd-mood-status');
if(!trigger||!dialog||!results||!status)return;
const picks={
 calm:[['the-spark-code','The Spark Code'],['the-last-step-the-first-trace','The Last Step. The First Trace.'],['return-to-the-first-age','Return to the First Age']],
 mystery:[['veritasis','Veritasis'],['the-13th-10-03','The 13th 10.03'],['the-death-filter','The Death Filter']],
 laughter:[['engaged-by-typo','Engaged by Typo'],['pact-with-ailo-2','Pact with AILO 2'],['christmas-uninvited','Christmas, Uninvited']],
 children:[['moki-pip-the-carrot-map','Moki & Pip — The Carrot Map'],['moki-pip-the-sneezing-wood','Moki & Pip — The Sneezing Wood'],['moki-and-the-flower-on-the-hill','Moki and the Flower on the Hill']]
};
const choices=[...dialog.querySelectorAll('[data-mood]')];
function select(choice){
 const books=picks[choice.dataset.mood];if(!books)return;
 choices.forEach(button=>button.setAttribute('aria-pressed',String(button===choice)));
 const fragment=document.createDocumentFragment();
 for(const [slug,title] of books){
  const a=document.createElement('a');a.className='bnd-mood-book';a.href='/?read='+encodeURIComponent(slug)+'&skiptrailer=1#library';a.setAttribute('aria-label','Read free preview of '+title);
  const img=document.createElement('img');img.src='/published/covers/'+slug+'-256.webp';img.alt='';img.width=64;img.height=80;img.loading='lazy';img.decoding='async';
  const text=document.createElement('span'),name=document.createElement('strong'),label=document.createElement('small');name.textContent=title;label.textContent='Read free preview';text.append(name,label);a.append(img,text);fragment.append(a);
 }
 results.replaceChildren(fragment);status.textContent=books.length+' stories suggested.';
}
trigger.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(dialog.open)return;dialog.showModal();trigger.setAttribute('aria-expanded','true');choices[0]?.focus({preventScroll:true})});
choices.forEach(choice=>choice.addEventListener('click',()=>select(choice)));
dialog.querySelector('.bnd-mood-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{trigger.setAttribute('aria-expanded','false');if(trigger.getClientRects().length)trigger.focus({preventScroll:true})});
})();
