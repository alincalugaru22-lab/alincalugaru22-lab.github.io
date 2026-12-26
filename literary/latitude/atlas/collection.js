(() => {
 const details=document.querySelector('#full-collection');if(!details)return;
 fetch('./collection.json?v=20261222-editorial').then(r=>{if(!r.ok)throw Error('Collection unavailable');return r.json()}).then(data=>{
  const list=details.querySelector('ol');
  for(const book of data.books){
   const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.className=book.published?'released':'unpublished';
   const number=document.createElement('span');number.textContent=book.volume===null?'XLIV–L':String(book.volume);
   const title=document.createElement('strong');title.textContent=book.title;
   const status=document.createElement('small');status.textContent=book.published?'PUBLISHED':'COMING SOON';button.append(number,title,status);
   button.addEventListener('click',()=>{
    // Measure the destination after the long collection has collapsed.
    details.open=false;
    window.dispatchEvent(new CustomEvent('latitude:select-volume',{detail:{slot:book.slot}}));
    // Volume I opens the reader, which manages its own focus and return.
    if(book.slot!==1)document.getElementById('continent-title')?.focus({preventScroll:true});
   });
   li.append(button);list.append(li);
  }
 }).catch(()=>{details.querySelector('ol').textContent='The collection could not load. Please reload this page.';});
})();
