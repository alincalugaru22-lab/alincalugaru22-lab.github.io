(() => {
 'use strict';
 const section=document.getElementById('latitude-atlas'), frame=document.getElementById('latitude-atlas-frame'), loading=document.getElementById('latitude-atlas-loading'), intro=document.getElementById('latitude-atlas-intro'), cta=document.getElementById('latitude-explore-link'), trailer=document.getElementById('latitude-trailer');
 if(!section||!frame||!loading||!intro)return;
 const books=new Set(['nodia','vareth','eradyn','zirat','latitude-91-inside-or-outside','kryvan','thareon','herythan','karveth','atherion','elyndar']);
 const route='#latitude-atlas';let loaded=false,requested=false,readerBusy=false,readerFromAtlas=false,childTrigger=false;
 const active=()=>location.hash===route&&!section.inert;
 const send=(type,extra={})=>{if(loaded)frame.contentWindow?.postMessage({type,...extra},location.origin)};
 const sync=()=>{
  const on=active()&&!document.hidden&&!document.querySelector('#individual-reader[open]')&&!readerBusy;
  if(active()&&!requested){requested=true;loading.hidden=false;frame.src=frame.dataset.src;}
  send('v6:latitude:active',{active:on});
 };
 frame.addEventListener('load',()=>{if(!requested)return;loaded=true;frame.setAttribute('data-ready','');loading.hidden=true;sync()});
 window.addEventListener('v6:latitude:chapter',sync);window.addEventListener('hashchange',sync);document.addEventListener('visibilitychange',sync);
 trailer?.addEventListener('ended',()=>cta?.setAttribute('data-trailer-ended',''));
 trailer?.addEventListener('play',()=>cta?.removeAttribute('data-trailer-ended'));
 async function open(slug,trigger,fromChild=false){
  if(!active()||!books.has(slug)||readerBusy||document.querySelector('#individual-reader[open]'))return;
  if(typeof window.openPhysicalReader!=='function')return;
  readerBusy=true;readerFromAtlas=true;childTrigger=fromChild;sync();
  try{await window.openPhysicalReader(slug,trigger)}finally{readerBusy=false;if(!document.querySelector('#individual-reader[open]')){readerFromAtlas=false;childTrigger=false;sync()}}
 }
 intro.addEventListener('click',()=>open('latitude-91-inside-or-outside',intro));
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow||!active()||!event.data||typeof event.data!=='object')return;
  const d=event.data;if(d.type==='v6:latitude:read'&&typeof d.slug==='string'&&books.has(d.slug))open(d.slug,frame,true);
  else if(d.type==='v6:latitude:back'&&!document.querySelector('#individual-reader[open]'))window.v6Navigate?.('#literary-universe');
 });
 window.addEventListener('reader-open',()=>{if(active())sync()});
 window.addEventListener('reader-close',()=>{if(!readerFromAtlas)return;readerBusy=false;readerFromAtlas=false;sync();if(childTrigger)send('v6:latitude:reader-closed');childTrigger=false});
 window.addEventListener('pagehide',()=>send('v6:latitude:active',{active:false}));
 sync();
})();
