(() => {
 const details=document.querySelector('#full-collection');if(!details)return;
 fetch('./collection.json?v=20261222-editorial').then(r=>{if(!r.ok)throw Error('Collection unavailable');return r.json()}).then(data=>{
  const list=details.querySelector('ol');
  for(const book of data.books){
   const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.className=book.published?'released':'unpublished';
   const number=document.createElement('span');number.textContent=book.volume===null?'XLIV–L':String(book.volume);
   const title=document.createElement('strong');title.textContent=book.title;
   const status=document.createElement('small');status.textContent=book.published?'PUBLISHED':'COMING SOON';button.append(number,title,status);
   button.addEventListener('click',()=>{window.dispatchEvent(new CustomEvent('latitude:select-volume',{detail:{slot:book.slot}}));details.open=false;});li.append(button);list.append(li);
  }
 }).catch(()=>{details.querySelector('ol').textContent='The collection could not load. Please reload this page.';});
})();
