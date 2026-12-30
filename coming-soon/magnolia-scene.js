(()=>{
'use strict';
document.documentElement.toggleAttribute('data-bnd-embedded',window.parent!==window&&new URLSearchParams(location.search).get('view')==='embedded');
const video=document.querySelector('#film-a'),motion=document.querySelector('#motion'),label=document.querySelector('#motion-label'),symbol=document.querySelector('#motion-symbol');
const media='coming-soon-valley-loop-v1.mp4',reduce=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!reduce.matches&&!navigator.connection?.saveData,epoch=0;
video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;
function update(){label.textContent=enabled?'Pause motion':'Play motion';symbol.textContent=enabled?'Ⅱ':'▶'}
function pause(){epoch++;video.pause()}
async function play(){
 const ticket=++epoch;
 update();if(!enabled||document.hidden){video.pause();return}
 try{
   if(!video.getAttribute('src')){video.src=media;video.preload='auto'}
   await video.play();
   if(ticket!==epoch||!enabled||document.hidden)return;
   video.classList.add('is-visible');
 }catch{if(ticket===epoch){enabled=false;update()}}
}
video.addEventListener('error',()=>{enabled=false;pause();video.classList.remove('is-visible');update()});
motion.addEventListener('click',()=>{enabled=!enabled;update();if(enabled)play();else pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(enabled)play()});
reduce.addEventListener('change',()=>{enabled=!reduce.matches&&!navigator.connection?.saveData;if(enabled)play();else{pause();video.classList.remove('is-visible');update()}});
window.addEventListener('pagehide',pause);window.addEventListener('pageshow',()=>{if(enabled&&video.paused)play()});
update();if(enabled)play();
const dialog=document.querySelector('#programme'),open=document.querySelector('#open-programme'),close=document.querySelector('#close-programme'),content=document.querySelector('#programme-content');
let loaded=false;
const roman=n=>{let s='';for(const [v,k] of [[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){n-=v;s+=k}return s};
async function loadProgramme(){
 if(loaded)return;
 content.textContent='Loading forthcoming volumes…';
 try{
  let res=await fetch('forthcoming.json');if(!res.ok)throw Error('catalogue unavailable');
  let books=await res.json(),groups=new Map();
  books.forEach(book=>{if(!groups.has(book.world))groups.set(book.world,[]);groups.get(book.world).push(book)});
  let frag=document.createDocumentFragment();
  for(const [world,items] of groups){
   let sec=document.createElement('section');sec.className='world-group';let h=document.createElement('h3');h.textContent=world;let ul=document.createElement('ul');
   items.forEach(item=>{let li=document.createElement('li'),n=document.createElement('small');n.textContent='Volume '+roman(item.volume);li.append(n,document.createTextNode(item.title));ul.append(li)});sec.append(h,ul);frag.append(sec);
  }
  content.replaceChildren(frag);loaded=true;
 }catch{content.textContent='The forthcoming volumes could not be loaded. Please try again.'}
}
open.addEventListener('click',()=>{dialog.showModal();loadProgramme();close.focus()});
close.addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>open.focus({preventScroll:true}));
})();
