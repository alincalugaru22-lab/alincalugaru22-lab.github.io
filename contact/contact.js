(()=>{'use strict';
 const form=document.querySelector('#aac-contact-contact-form'),status=document.querySelector('#aac-contact-status');
 if(!form||!status||form.dataset.directContactReady)return;
 form.dataset.directContactReady='true';
 const submit=form.querySelector('button[type="submit"]');
 const copy=document.querySelector('#aac-contact-copy'),gmail=document.querySelector('#aac-contact-gmail');
 const fields=['name','email','message'].map(name=>form.elements.namedItem(name));
 const endpoint='https://api.web3forms.com/submit';
 // Web3Forms explicitly designates this form identifier as public, not a secret API credential.
 const accessKey='ec84b6d6-4f79-4d41-b5f9-0fa7f46c18dc';
 const recipient='alincalugaru22@gmail.com';
 const subject='A letter to Alin Alex Calugaru';
 const messages={name:'Please enter your name.',email:'Please enter a valid email address.',message:'Please write at least 10 characters.'};
 let busy=false;
 submit.disabled=false;
 function clear(){if(busy)return;status.textContent='';form.querySelectorAll('[aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')})}
 function prepare(){
  if(busy)return null;
  clear();
  fields.forEach(field=>{field.value=field.value.trim()});
  const invalid=fields.find(el=>!el.checkValidity()||(el.name==='message'&&el.value.length<10));
  if(invalid){invalid.setAttribute('aria-invalid','true');invalid.setAttribute('aria-describedby','aac-contact-status');status.textContent=messages[invalid.name];invalid.focus();return null}
  if(form.elements._gotcha.value){status.textContent='Your letter could not be prepared. Please try again.';return null}
  const [name,email,message]=fields.map(field=>field.value);
  return {name,email,message,subject,body:message+'\n\nFrom: '+name+'\nEmail: '+email};
 }
 function lock(value){
  busy=value;submit.disabled=value;form.setAttribute('aria-busy',String(value));
  fields.forEach(field=>{field.readOnly=value});
  for(const button of [copy,gmail])if(button)button.disabled=value;
  submit.textContent=value?'Sending…':'Send letter';
 }
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const letter=prepare();if(!letter)return;
  lock(true);status.textContent='Sending your letter…';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({access_key:accessKey,subject,from_name:'BOOKS NEVER DIE — Contact',name:letter.name,email:letter.email,message:letter.message}),signal:controller.signal,credentials:'omit'});
   const result=await response.json().catch(()=>null);
   if(response.ok&&result?.success===true){
    form.reset();status.textContent='Thank you. Your letter has been sent.';
   }else if(response.status===429){
    status.textContent='The message service is busy. Please try later or use Gmail / Copy letter below. Your letter is still here.';
   }else{
    status.textContent='Your letter could not be sent. Please try again or use Gmail / Copy letter below. Your letter is still here.';
   }
  }catch{
   status.textContent='Delivery could not be confirmed. Your letter is still here. If you retry, a duplicate may be received.';
  }finally{clearTimeout(timeout);lock(false)}
 });
 copy?.addEventListener('click',async()=>{
  const letter=prepare();if(!letter)return;
  try{await navigator.clipboard.writeText('To: '+recipient+'\nSubject: '+letter.subject+'\n\n'+letter.body);status.textContent='Your letter has been copied. Paste it into your email app and send it to '+recipient+'.'}
  catch{form.elements.message.focus();form.elements.message.select();status.textContent='Select and copy your message, then email '+recipient+'.'}
 });
 gmail?.addEventListener('click',()=>{
  const letter=prepare();if(!letter)return;
  const url='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(recipient)+'&su='+encodeURIComponent(letter.subject)+'&body='+encodeURIComponent(letter.body);
  window.open(url,'_blank','noopener,noreferrer');status.textContent='Your letter is ready in Gmail. Send it there to complete delivery.';
 });
 document.querySelector('#aac-contact-copy-email')?.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(recipient);status.textContent='Email address copied: '+recipient}
  catch{status.textContent='Email the author at '+recipient}
 });
})();
