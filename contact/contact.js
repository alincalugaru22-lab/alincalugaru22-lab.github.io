(()=>{'use strict';
 const form=document.querySelector('#aac-contact-contact-form'),status=document.querySelector('#aac-contact-status'),copy=document.querySelector('#aac-contact-copy');
 if(!form||!status)return;
 document.querySelector('#aac-contact-demo-notice').hidden=true;form.querySelector('button[type="submit"]').disabled=false;
 const messages={name:'Please enter your name.',email:'Please enter a valid email address.',message:'Please write at least 10 characters.'};
 function clear(){status.textContent='';form.querySelectorAll('[aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')})}
 function prepare(){
  clear();for(const name of ['name','email','message']){const field=form.elements.namedItem(name);field.value=field.value.trim()}
  const invalid=[...form.querySelectorAll('[required]')].find(el=>!el.checkValidity()||(el.name==='message'&&el.value.length<10));
  if(invalid){invalid.setAttribute('aria-invalid','true');invalid.setAttribute('aria-describedby','aac-contact-status');status.textContent=messages[invalid.name];invalid.focus();return null}
  if(form.elements._gotcha.value){status.textContent='Your letter could not be prepared. Please try again.';return null}
  const subject='A letter to Alin Alex Calugaru';
  const body=form.elements.message.value+'\n\nFrom: '+form.elements.name.value+'\nEmail: '+form.elements.email.value;
  return {subject,body};
 }
 form.addEventListener('input',clear);form.addEventListener('change',clear);
 form.addEventListener('submit',event=>{
  event.preventDefault();const letter=prepare();if(!letter)return;
  window.location.href='mailto:alincalugaru22@gmail.com?subject='+encodeURIComponent(letter.subject)+'&body='+encodeURIComponent(letter.body);
  status.textContent='Your email app will open with your letter. Send it there to complete delivery. You can also copy your letter and email alincalugaru22@gmail.com.';
 });
 copy?.addEventListener('click',async()=>{
  const letter=prepare();if(!letter)return;
  try{await navigator.clipboard.writeText('To: alincalugaru22@gmail.com\nSubject: '+letter.subject+'\n\n'+letter.body);status.textContent='Your letter has been copied. Paste it into your email app and send it to alincalugaru22@gmail.com.'}
  catch{form.elements.message.focus();form.elements.message.select();status.textContent='Select and copy your message, then email alincalugaru22@gmail.com.'}
 });
 document.querySelector('#aac-contact-gmail')?.addEventListener('click',()=>{
  const letter=prepare();if(!letter)return;
  const url='https://mail.google.com/mail/?view=cm&fs=1&to=alincalugaru22%40gmail.com&su='+encodeURIComponent(letter.subject)+'&body='+encodeURIComponent(letter.body);
  window.open(url,'_blank','noopener,noreferrer');
  status.textContent='Your letter is ready in Gmail. Send it there to complete delivery.';
 });
 document.querySelector('#aac-contact-copy-email')?.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText('alincalugaru22@gmail.com');status.textContent='Email address copied: alincalugaru22@gmail.com';}
  catch{status.textContent='Email the author at alincalugaru22@gmail.com';}
 });

})();
