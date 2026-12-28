(()=>{
'use strict';
const a=document.querySelector('#film-a'),b=document.querySelector('#film-b'),motion=document.querySelector('#motion'),label=document.querySelector('#motion-label'),symbol=document.querySelector('#motion-symbol');
const media='magnolia-night.mp4',reduce=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!reduce.matches&&!navigator.connection?.saveData,active=a,other=b,busy=false,start=0,cycle=0,raf=0,transitionTimer=0,epoch=0;
for(const v of [a,b]){v.muted=true;v.defaultMuted=true;v.playsInline=true}
function update(){motion.setAttribute('aria-pressed',String(!enabled));label.textContent=enabled?'Pause motion':'Play motion';symbol.textContent=enabled?'Ⅱ':'▶'}
function pause(){cycle++;busy=false;cancelAnimationFrame(raf);clearTimeout(transitionTimer);a.pause();b.pause();if(active.readyState>=2)active.classList.add('is-visible');other.classList.remove('is-visible')}
function frame(){cancelAnimationFrame(raf);if(!enabled||document.hidden)return;let end=Math.min(9.25,(active.duration||10.125)-.78);if(!busy&&active.currentTime>=end)swap();raf=requestAnimationFrame(frame)}
async function swap(){
 if(busy||!enabled||document.hidden)return;
 busy=true;const ticket=++epoch;
 try{
  if(!other.getAttribute('src')){other.src=media;other.load()}
  if(other.readyState<1)await new Promise((ok,fail)=>{other.addEventListener('loadedmetadata',ok,{once:true});other.addEventListener('error',fail,{once:true})});
  if(ticket!==epoch||!enabled||document.hidden){busy=false;return}
  other.currentTime=Math.max(0,Math.min(5.15,other.duration-1.6));
  if(other.seeking)await new Promise((ok,fail)=>{other.addEventListener('seeked',ok,{once:true});other.addEventListener('error',fail,{once:true})});
  if(ticket!==epoch||!enabled||document.hidden){busy=false;return}
  await other.play();
  if(ticket!==epoch||!enabled||document.hidden){other.pause();busy=false;return}
  let old=active;active=other;other=old;
  active.style.zIndex='2';other.style.zIndex='1';active.classList.add('is-visible');
  transitionTimer=setTimeout(()=>{other.classList.remove('is-visible');other.pause();busy=false},810);
 }catch(e){if(ticket===epoch){busy=false;active.pause();enabled=false;update()}}
}
async function play(){
 const ticket=++epoch;
 update();if(!enabled||document.hidden){pause();return}
 try{
   if(!active.getAttribute("src")){active.src=media;active.preload="auto"}
   if(active.ended){active.currentTime=5.15}
   await active.play();
   if(ticket!==epoch||!enabled||document.hidden){active.pause();return}
   active.classList.add('is-visible');other.classList.remove('is-visible');
   frame();
 }catch{enabled=false;update()}
}
motion.addEventListener('click',()=>{enabled=!enabled;epoch++;update();if(enabled)play();else pause()});
document.addEventListener('visibilitychange',()=>{epoch++;if(document.hidden)pause();else if(enabled)play()});
reduce.addEventListener('change',()=>{epoch++;enabled=!reduce.matches;if(enabled)play();else{pause();update()}});
window.addEventListener('pagehide',()=>{epoch++;pause()});
for(const v of [a,b])v.addEventListener('ended',()=>{if(v===active&&enabled&&!busy)swap()});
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
