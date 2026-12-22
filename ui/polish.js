/* One music control in the reader, connected to the existing shared player. */
(()=>{
 const reader=document.querySelector('#individual-reader');
 const audio=document.querySelector('#garden-music');
 if(!reader||!audio||!window.BNDGardenAudio)return;
 const button=document.createElement('button');
 button.type='button';button.className='ir-sound';
 if(!reader.hasAttribute('data-v6-single'))reader.querySelector('.ir-top').append(button);
 const stage=document.querySelector('.stage'),shared=document.createElement('button');
 shared.type='button';shared.className='chapter-sound';shared.hidden=true;stage.append(shared);
 const top=reader.querySelector('.ir-top')||reader.querySelector('.sr-reading-header'),bottom=reader.querySelector('.ir-nav')||reader.querySelector('.sr-navigation');
 function fitReader(){
  if(!reader.open||reader.hasAttribute('data-v6-single'))return;
  const a=Math.ceil(top.getBoundingClientRect().height),b=Math.ceil(bottom.getBoundingClientRect().height);
  const set=(name,value)=>{if(reader.style.getPropertyValue(name)!==value)reader.style.setProperty(name,value)};
  if(a>0)set('--reader-top',a+'px');
  if(b>0)set('--reader-bottom',b+'px');
  if(!matchMedia('(max-width:649px) and (orientation:portrait)').matches||reader.dataset.readerMode==='opening')return;
  // Keep the entire registered source frame intact. Only its placement changes.
  // The binding occupies y=430..1010 in the original 720x1280 photograph.
  const gap=12,height=reader.clientHeight,available=Math.max(1,height-a-b-gap*2);
  const width=Math.min(reader.clientWidth,available*720/(1010-430));
  const minTop=a+gap-430/720*width,maxTop=height-b-gap-1010/720*width;
  const offset=Math.max(minTop,Math.min(0,maxTop));
  set('--reader-mobile-frame-width',width.toFixed(2)+'px');
  set('--reader-mobile-frame-top',offset.toFixed(2)+'px');
 }
 const resize=new ResizeObserver(fitReader);
 resize.observe(top);resize.observe(bottom);resize.observe(reader);
 new MutationObserver(fitReader).observe(reader,{attributes:true,attributeFilter:['open','data-reader-mode']});
 window.addEventListener('resize',fitReader);
 window.visualViewport?.addEventListener('resize',fitReader);
 const t=s=>window.V6I18n?.t(s)||s;
 function label(){
  const playing=window.BNDGardenAudio.enabled;
  for(const control of [button,shared]){
   control.textContent=t(playing?'Sound off':'Sound on');
   control.setAttribute('aria-pressed',String(playing));
  }
 }
 for(const control of [button,shared])control.addEventListener('click',()=>{window.BNDGardenAudio.toggle();label()});
 function visibility(){
  const view=stage.dataset.view,published=view==='published';
  const visible=stage.dataset.phase==='world'&&!reader.open&&
   (['author','contact','workshop','reading','published','atlas'].includes(view)||location.hash==='#literary-universe');
  shared.hidden=!visible;stage.toggleAttribute('data-chapter-sound',visible);
  shared.classList.toggle('chapter-sound--published',published);
  const header=document.querySelector('.published-header');
  if(published&&header){if(shared.parentNode!==header)header.insertBefore(shared,header.lastElementChild)}
  else if(shared.parentNode!==stage)stage.append(shared);
  label();
 }
 new MutationObserver(visibility).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
 new MutationObserver(visibility).observe(reader,{attributes:true,attributeFilter:['open']});
 window.addEventListener('hashchange',visibility);
 for(const event of ['playing','pause','volumechange'])audio.addEventListener(event,label);
 window.addEventListener('reader-open',label);
 window.addEventListener('v6:language-ready',label);
 visibility();
})();
