'use strict';
(() => {
 const panel=document.querySelector('[data-reader-reviews]');if(!panel)return;
 const endpoint='https://books-never-die-reader-reviews.alincalugaru22.chatgpt.site/api/reviews';
 const slug=panel.dataset.book;
 const $=(s,root=document)=>root.querySelector(s);
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
 const word=n=>['','Not for me','Fair','Good','Very good','Excellent'][n]||'Choose your rating';
 const status=$('#rv-status'),summary=$('#rv-summary'),list=$('#rv-reviews'),empty=$('#rv-empty'),more=$('#rv-more'),write=$('#rv-write'),dialog=$('#rv-write-dialog'),form=$('#rv-form'),rating=$('#rv-rating'),text=$('#rv-text'),message=$('#rv-form-message'),submit=$('#rv-submit');
 let page=0,loading=false,submitting=false,trigger=null;
 const notify=(msg,error=false)=>{status.textContent=msg;status.className=error?'rv-error':'rv-notice';status.hidden=false};
 const safeFetch=async(url,options={})=>{
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);
  try{const response=await fetch(url,{...options,signal:c.signal,credentials:'omit',cache:'no-store'});let data;try{data=await response.json()}catch{throw Error('The review service is temporarily unavailable. Please try again.')}
   if(!response.ok)throw Error(typeof data.error==='string'?data.error:'The review service is temporarily unavailable. Please try again.');
   return data;
  }catch(e){if(e.name==='AbortError')throw Error('The request timed out. Please try again.');if(e instanceof TypeError)throw Error('Could not connect to the review service. Please try again.');throw e}
  finally{clearTimeout(timer)}
 };
 function renderReview(r){
  if(!r||!Number.isInteger(r.rating)||r.rating<1||r.rating>5||typeof r.text!=='string'||typeof r.name!=='string')return;
  const item=el('div','rv-review'),ratingEl=el('div','rv-stars',stars(r.rating));ratingEl.setAttribute('aria-label',r.rating+' out of 5');
  item.append(ratingEl,el('h3','',r.name),el('div','rv-meta',(r.scope==='full'?'Full book':'Opening preview')+(typeof r.date==='string'?' · '+r.date:'')));
  const body=el('p','',r.text);
  if(r.spoiler){const detail=el('details');detail.append(el('summary','','Show spoiler'),body);item.append(detail)}else item.append(body);
  list.append(item);
 }
 async function loadReviews(reset=false){
  if(loading)return;loading=true;more.disabled=true;if(reset){page=0;summary.textContent='Loading reader reviews…';list.replaceChildren();empty.hidden=true}
  try{
   const url=new URL(endpoint);url.searchParams.set('book',slug);url.searchParams.set('page',String(page));
   const data=await safeFetch(url);if(data.book!==slug||!Number.isFinite(data.count)||!Array.isArray(data.reviews))throw Error('Unable to load reviews. Please try again.');
   summary.replaceChildren();
   if(data.count>0){const st=el('span','rv-stars',stars(Math.max(0,Math.min(5,Math.round(Number(data.average)||0)))));st.setAttribute('aria-hidden','true');summary.append(st,el('span','',Number(data.average).toFixed(1)+' / 5 · '+data.count+' '+(data.count===1?'review':'reviews')))}
   else summary.append(el('span','','No reader reviews yet'));
   empty.hidden=data.count!==0;
   write.textContent=data.count>0?'Write a review':'Write the first review';
   data.reviews.forEach(renderReview);
   more.hidden=!data.hasMore;more.textContent='Load more reviews';page++;
  }catch(e){if(reset){summary.textContent='Reviews are temporarily unavailable.';write.textContent='Write a review'}more.textContent='Retry loading reviews';more.hidden=false}
  finally{loading=false;more.disabled=false}
 }
 more.addEventListener('click',()=>loadReviews(page===0));
 const updateStars=()=>{
  const selected=Number(form.elements.rating.value||0);
  rating.querySelectorAll('label').forEach(l=>{const fill=Number(l.querySelector('input').value)<=selected;l.dataset.filled=String(fill);l.querySelector('span').textContent=fill?'★':'☆'});
  $('#rv-rating-value').textContent=selected?selected+' / 5 — '+word(selected):word(0);
 };
 write.hidden=false;
 write.addEventListener('click',e=>{trigger=e.currentTarget;dialog.showModal();document.documentElement.style.overflow='hidden';$('#rv-name').focus()});
 dialog.addEventListener('close',()=>{document.documentElement.style.overflow='';trigger?.focus();trigger=null});
 dialog.querySelectorAll('[data-rv-close]').forEach(b=>b.addEventListener('click',()=>{if(!submitting)dialog.close()}));
 dialog.addEventListener('cancel',e=>{if(submitting)e.preventDefault()});
 dialog.addEventListener('click',e=>{if(!submitting&&e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()}});
 rating.addEventListener('change',updateStars);
 text.addEventListener('input',()=>{text.setCustomValidity('');$('#rv-counter').textContent=text.value.length+' / 1600'});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(submitting)return;
  const review=text.value.trim();if(review.length<20){text.setCustomValidity('Please write at least 20 characters about your reading experience.');text.reportValidity();return}
  text.setCustomValidity('');if(!form.reportValidity())return;
  const data=new FormData(form);const body={book:slug,name:String(data.get('name')||''),rating:Number(data.get('rating')),text:review,scope:String(data.get('scope')),spoiler:data.has('spoiler'),consent:data.has('consent'),trap:String(data.get('trap')||'')};
  submitting=true;submit.disabled=true;submit.textContent='Submitting…';message.textContent='';
  try{
   const result=await safeFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(result.ok!==true||result.status!=='pending')throw Error('Your review was not confirmed. Please try again.');
   form.reset();updateStars();$('#rv-counter').textContent='0 / 1600';dialog.close();
   notify('Thank you. Your review has been received and is awaiting moderation by the author.');
  }catch(error){message.textContent=error.message}
  finally{submitting=false;submit.disabled=false;submit.textContent='Submit review'}
 });
 updateStars();loadReviews(true);
})();
