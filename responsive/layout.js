/* Add scenery only on wide screens. Never touch playback, tracking, paper
   geometry, audio or the existing navigation and reader state machines. */
(()=>{
 const stage=document.querySelector('.stage');
 if(!stage)return;
 const wide=matchMedia('(min-width:1000px) and (min-height:600px) and (min-aspect-ratio:6/5)');
 const directory=document.querySelector('.site-directory');
 const anchor=document.createComment('Original mobile navigation position');
 if(directory)directory.before(anchor);
 const scenery=document.createElement('div');
 scenery.className='v6-desktop-backdrop';scenery.setAttribute('aria-hidden','true');
 let scheduled=false;
 function update(){
  scheduled=false;
  if(!wide.matches){
   scenery.remove();delete document.body.dataset.surround;
   if(directory&&anchor.parentNode)anchor.after(directory);
   return;
  }
  if(!scenery.isConnected)document.body.prepend(scenery);
  if(directory&&directory.parentNode!==document.body)document.body.append(directory);
  const phase=stage.dataset.phase;
  let scene='none';
  if(!phase||phase==='intro')scene='entrance';
  else if(phase==='world'){
   const view=stage.dataset.view;
   if(view==='published')scene='books';
   else if(view==='workshop')scene='studio';
   else if(view==='scene')scene=location.hash==='#library-world'?'library':location.hash==='#literary-universe'?'literary':'garden';
  }
  document.body.dataset.surround=scene;
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
 new MutationObserver(schedule).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
 wide.addEventListener('change',schedule);window.addEventListener('hashchange',schedule);
 update();
})();
