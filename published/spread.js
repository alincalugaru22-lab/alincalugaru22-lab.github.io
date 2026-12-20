/* Shared, non-video reader and catalog. The entire scene is rendered at the
   device scale; the same page textures are used at rest and on the mesh. */
window.PhysicalBook=(()=>{
 const images=new Map();
 function image(src){if(!src)return Promise.resolve(null);if(!images.has(src)){const im=new Image();const p=new Promise((res,rej)=>{im.onload=()=>res(im);im.onerror=()=>rej(Error('Image unavailable'));im.src=src;if(im.complete&&im.naturalWidth)res(im)});images.set(src,p);p.catch(()=>images.delete(src))}return images.get(src)}
 const paper=image('./published/paper.webp').catch(()=>null);
 let paperImage=null;paper.then(im=>paperImage=im);
 function page(w,h,side,paint){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*2);canvas.height=Math.ceil(h*2);
  const c=canvas.getContext('2d');c.scale(2,2);
  c.fillStyle='#f8efd9';c.fillRect(0,0,w,h);
  if(paperImage){c.globalAlpha=.72;c.drawImage(paperImage,0,0,w,h);c.globalAlpha=1}
  if(paint)paint(c,w,h);
  // Binding shade is mirrored between the two pages, like actual paper.
  const g=c.createLinearGradient(0,0,w,0);
  if(side==='left'){g.addColorStop(0,'#805b1d0c');g.addColorStop(.12,'transparent');g.addColorStop(.80,'transparent');g.addColorStop(.96,'#80603226');g.addColorStop(1,'#56371f65')}
  else{g.addColorStop(0,'#56371f65');g.addColorStop(.045,'#80603226');g.addColorStop(.20,'transparent');g.addColorStop(.92,'transparent');g.addColorStop(1,'#805b1d0c')}
  c.fillStyle=g;c.fillRect(0,0,w,h);return canvas;
 }
 function ink(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*2);canvas.height=Math.ceil(h*2);
  const c=canvas.getContext('2d');c.scale(2,2);if(paint)paint(c,w,h);return canvas;
 }
 function contain(c,im,x,y,w,h){if(!im)return;const ratio=Math.min(w/im.naturalWidth,h/im.naturalHeight),a=im.naturalWidth*ratio,b=im.naturalHeight*ratio;c.drawImage(im,x+(w-a)/2,y+(h-b)/2,a,b)}
 function make(host,{getSpread,canTurn,onTurn,onClick,onBusy,onResize,photo=null,getInkSpread=null}){
  const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
  let spread=null,inkSpread=null,turn=null,drag=null,raf=0,locked=false,gen=0,lastSize='',dead=false;
  const rect=()=>{const r=host.getBoundingClientRect();const W=r.width,H=r.height;if(photo){const x=W*photo.x,y=H*photo.y,w=W*photo.w,h=H*photo.h;return {W,H,x,y,w,h,edge:0}}const pad=Math.max(7,W*.027),edge=Math.max(8,W*.021),top=Math.max(12,H*.075);return {W,H,x:pad,y:top,w:(W-2*pad)/2,h:H-top-edge-7,edge}};
  function setBusy(b){locked=b;onBusy?.(b)}
  function reset(){++gen;cancelAnimationFrame(raf);drag=turn=null;setBusy(false)}
  function dispose(){dead=true;reset();ro.disconnect()}
  function draw(){
   if(dead||!spread)return;
   const r=rect();if(r.w<10||r.h<10)return;
   const dpr=Math.min(2,devicePixelRatio||1);const W=Math.round(r.W*dpr),H=Math.round(r.H*dpr);
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.W,r.H);
   const {x,y,w,h,edge}=r,g=x+w;
   if(!photo){
   // Leather board, gilded layered edges, binding, and satin ribbon.
   ctx.save();ctx.shadowColor='#210f08a8';ctx.shadowBlur=13;ctx.shadowOffsetY=9;ctx.fillStyle='#6b4625';ctx.beginPath();ctx.roundRect(x-4,y-4,w*2+8,h+edge+7,5);ctx.fill();ctx.restore();
   const edgeGradient=ctx.createLinearGradient(0,y+h,0,y+h+edge);edgeGradient.addColorStop(0,'#ecd19a');edgeGradient.addColorStop(.4,'#c7aa72');edgeGradient.addColorStop(.65,'#e1c28a');edgeGradient.addColorStop(1,'#a3783d');ctx.fillStyle=edgeGradient;ctx.fillRect(x-1,y+h,w*2+2,edge);
   for(let i=1;i<edge;i+=2){ctx.strokeStyle='#8c6b3b55';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y+h+i);ctx.quadraticCurveTo(g,y+h+i+2,x+2*w,y+h+i);ctx.stroke()}
   ctx.fillStyle='#173b86';ctx.beginPath();ctx.moveTo(g-6,y+h);ctx.lineTo(g+5,y+h);ctx.lineTo(g+3,y+h+edge+9);ctx.lineTo(g-1,y+h+edge+5);ctx.lineTo(g-7,y+h+edge+10);ctx.closePath();ctx.fill();
   }
   let left=photo?inkSpread[0]:spread[0],right=photo?inkSpread[1]:spread[1];
   if(turn){const target=photo?turn.targetInk:turn.target;if(turn.dir===1)right=target[1];else left=target[0]}
   function leaf(tex,leftSide){
     const a=leftSide?x:g,outer=leftSide?a:a+w,inner=leftSide?a+w:a;
     const curve=Math.max(2,w*.012);
     ctx.save();ctx.beginPath();
     ctx.moveTo(outer,y+curve*.8);ctx.quadraticCurveTo((outer+inner)/2,y-curve,inner,y+curve*.32);
     ctx.lineTo(inner,y+h);ctx.quadraticCurveTo((outer+inner)/2,y+h-curve*.8,outer,y+h-curve*.3);
     ctx.quadraticCurveTo(outer+(leftSide?-1:1)*curve*.15,y+h/2,outer,y+curve*.8);ctx.closePath();
     ctx.clip();ctx.drawImage(tex,a,y,w,h);
     if(photo){ctx.restore();return}
     const gloss=ctx.createLinearGradient(a,y,a+w,y);gloss.addColorStop(0,'#00000006');gloss.addColorStop(.24,'#ffffff13');gloss.addColorStop(.7,'#ffffff00');gloss.addColorStop(1,'#0000000c');ctx.fillStyle=gloss;ctx.fillRect(a,y,w,h);ctx.restore();
   }
   leaf(left,true);leaf(right,false);
   if(!photo){ctx.strokeStyle='#75532e55';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(g,y+2);ctx.lineTo(g,y+h);ctx.stroke();}
   if(turn){const forward=turn.dir===1;if(turn.p>=.9999){leaf((photo?turn.targetInk:turn.target)[0],true);leaf((photo?turn.targetInk:turn.target)[1],false)}else if(turn.p>.0001){host.dataset.paperRenderer=BookPaper.draw(ctx,forward?spread[1]:spread[0],forward?turn.target[0]:turn.target[1],turn,r,turn.dir)}else{leaf((photo?inkSpread:spread)[0],true);leaf((photo?inkSpread:spread)[1],false)}}
  }
  function size(){let r=rect();return {w:r.w,h:r.h}}
  function refresh(){if(dead)return;const r=rect();if(r.w<10||r.h<10)return;spread=getSpread(r.w,r.h,0);if(photo)inkSpread=getInkSpread(r.w,r.h,0);draw()}
  function animate(end,done){
   const start=performance.now(),from=turn.p,fromY=turn.dy||0,automatic=turn.automatic,duration=reduce.matches?0:Math.max(240,880*Math.abs(end-from)),id=++gen;
   function tick(now){if(id!==gen||dead||!turn)return;const k=duration?Math.min(1,(now-start)/duration):1;const eased=BookPaper.ease(k);turn.p=from+(end-from)*eased;turn.dy=automatic?-rect().h*.20*Math.sin(Math.PI*turn.p):fromY*(1-eased);draw();if(k<1)raf=requestAnimationFrame(tick);else{const dir=turn.dir;turn=null;drag=null;if(done)onTurn(dir);setBusy(false);refresh()}}
   if(duration)raf=requestAnimationFrame(tick);else tick(start)
  }
  function start(dir,grip=.86,automatic=false){if(locked||dead||!canTurn(dir))return false;if(!spread)refresh();if(!spread)return false;
    const r=rect();turn={dir,p:0,dy:0,grip,automatic,target:getSpread(r.w,r.h,dir),targetInk:photo?getInkSpread(r.w,r.h,dir):null};setBusy(true);return true;}
  function flip(dir){if(start(dir,.86,true))animate(1,true)}
  function hit(e){const b=host.getBoundingClientRect(),r=rect();return {x:e.clientX-b.left,y:e.clientY-b.top,r}}
  host.addEventListener('pointerdown',e=>{
   if(locked||e.button!==0||!e.isPrimary||e.target.closest('button,a'))return;
   const {x,y,r}=hit(e);if(x<r.x||x>r.x+2*r.w||y<r.y||y>r.y+r.h)return;
   drag={id:e.pointerId,x,y,t:performance.now(),dir:x>r.x+r.w?1:-1,moved:false};host.setPointerCapture?.(e.pointerId)
  });
  host.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;const {x,y,r}=hit(e),dx=(drag.x-x)*drag.dir,dy=y-drag.y;
   if(!drag.moved&&dx>7){if(!start(drag.dir,(drag.y-r.y)/r.h)){drag=null;return}drag.moved=true}
   if(turn&&drag.moved){turn.p=Math.max(.0001,Math.min(.999,dx/(r.w*2)));turn.dy=dy;draw()}
  });
  host.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const {x,y,r}=hit(e),d=drag;drag=null;
   if(turn&&d.moved){animate(turn.p>.30||((d.x-x)*d.dir>28&&performance.now()-d.t<350)?1:0,turn.p>.30||((d.x-x)*d.dir>28&&performance.now()-d.t<350));return}
   const edgeHit=x<r.x+r.w*.22||x>r.x+r.w*1.78;
   if(edgeHit){flip(d.dir);return}onClick?.(d.dir===1?'right':'left',x,y)
  });
  host.addEventListener('pointercancel',()=>{drag=null;if(turn)animate(0,false)});
  host.addEventListener('lostpointercapture',()=>{if(drag){drag=null;if(turn)animate(0,false)}});
  const ro=new ResizeObserver(()=>{const s=size(),key=s.w.toFixed(1)+':'+s.h.toFixed(1);if(key===lastSize)return;lastSize=key;reset();onResize?.(s);refresh()});ro.observe(host);
  paper.then(()=>{if(!locked)refresh()});
  return {refresh,flip,reset,dispose,size,get busy(){return locked}};
 }
 // Carry the actual last frame across the change to the interactive
 // book. A local warm glow and camera recenter replace the opaque flash.
 function transition(stage,scene,video,host,commit,{animate=true}={}){
   stage.querySelectorAll('.paper-transition-snapshot').forEach(el=>el.remove());
   if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){commit();return}
   const bounds=stage.getBoundingClientRect(),frame=scene.getBoundingClientRect(),computed=getComputedStyle(stage);
   if(!frame.width||!frame.height){commit();return}
   const finished=Number.isFinite(video.duration)&&video.currentTime>=video.duration-.15,overlay=document.createElement('div');overlay.className='paper-transition-snapshot';
   overlay.style.background=computed.background;
   const still=document.createElement('canvas'),dpr=Math.min(2,devicePixelRatio||1);still.width=Math.round(frame.width*dpr);still.height=Math.round(frame.height*dpr);
   Object.assign(still.style,{position:'absolute',left:(frame.left-bounds.left)+'px',top:(frame.top-bounds.top)+'px',width:frame.width+'px',height:frame.height+'px'});
   const g=still.getContext('2d');try{const source=video.readyState>=2&&video.hasAttribute('data-ready')?video:scene.querySelector('img');if(source)g.drawImage(source,0,0,still.width,still.height)}catch{}
   const frameLayer=document.createElement('div');Object.assign(frameLayer.style,{position:'absolute',left:(frame.left-bounds.left)+'px',top:(frame.top-bounds.top)+'px',width:frame.width+'px',height:frame.height+'px',containerType:'inline-size'});
   still.style.left=still.style.top='0';frameLayer.append(still);
   // Preserve the registered title or original cover during Skip opening.
   const firstLeaves=scene.querySelector('.opening-ink');
   if(firstLeaves&&getComputedStyle(firstLeaves).visibility!=='hidden'){
     const clone=firstLeaves.cloneNode(true);
     const originals=firstLeaves.querySelectorAll('canvas'),copies=clone.querySelectorAll('canvas');
     originals.forEach((canvas,i)=>copies[i].getContext('2d').drawImage(canvas,0,0));
     frameLayer.append(clone);
   }
   const printed=scene.querySelector('.published-inscription,.ir-jacket');
   if(printed&&getComputedStyle(printed).visibility!=='hidden')frameLayer.append(printed.cloneNode(true));
   overlay.append(frameLayer);stage.append(overlay);
   commit();
   // Only the completed original shot is matched to the opening geometry.
   // Skip opening deliberately uses a short crossfade instead.
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(!overlay.isConnected)return;
     if(finished&&host.isConnected&&host.getBoundingClientRect().width>0){
       const b=host.getBoundingClientRect(),g=frame.left+.235*frame.width,center=frame.top+.455*frame.height;
       const X=g-(b.left+b.width/2),Y=center-(b.top+b.height*.50);
       const sx=Math.max(.85,Math.min(1.38,frame.width*.55/(b.width*.473)));
       const sy=Math.max(.85,Math.min(1.48,frame.height*.80/(b.height*.87)));
       host.animate([{transform:'translate('+X+'px,'+Y+'px) scale('+sx+','+sy+')',opacity:.70},{transform:'translate(0,0) scale(1,1)',opacity:1}],{duration:370,easing:'cubic-bezier(.22,.65,.25,1)'});
     }
     const animation=overlay.animate([{opacity:1},{opacity:0}],{duration:finished?280:200,easing:'ease-in-out'});
     animation.onfinish=()=>overlay.remove();animation.oncancel=()=>overlay.remove();
     setTimeout(()=>overlay.remove(),600);
   }));
 }
 return {image,page,ink,contain,make,paper,transition};
})();
