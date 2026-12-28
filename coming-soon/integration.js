/* Lazily mount the approved Coming Soon scene only while its chapter is active. */
(()=>{
  const stage=document.getElementById('book'), chapter=document.getElementById('coming-soon'), host=document.getElementById('coming-soon-frame-host');
  if(!stage||!chapter||!host)return;
  let frame=null;
  function sync(){
    const active=stage.dataset.phase==='world'&&stage.dataset.view==='workshop'&&chapter.getAttribute('aria-hidden')==='false';
    if(active&&!frame){
      const f=document.createElement('iframe');
      f.className='magnolia-frame';f.title='Coming Soon — Magnolia Night';
      f.allow='autoplay';f.referrerPolicy='same-origin';
      f.addEventListener('load',()=>{if(frame===f)f.setAttribute('data-ready','')},{once:true});
      f.src='/coming-soon/?view=embedded';frame=f;host.append(f);
    }else if(!active&&frame){frame.remove();frame=null;}
  }
  new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
  new MutationObserver(sync).observe(chapter,{attributes:true,attributeFilter:['aria-hidden']});
  window.addEventListener('pagehide',()=>{frame?.remove();frame=null});
  window.addEventListener('pageshow',sync);
  sync();
})();
