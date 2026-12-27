/* One coordinate transform for artwork, HTML and hit regions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BNDCinemaGeometry=api;})(typeof window==='object'?window:this,()=>{
 'use strict';
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const mode=(w,h)=>w/h<=.8?'mobile':'desktop';
 function frame(w,h,bw,bh,sx,sy,cx=bw/2,cy=bh/2){
   cx=clamp(cx,w/(2*sx),bw-w/(2*sx));cy=clamp(cy,h/(2*sy),bh-h/(2*sy));
   return {bw,bh,sx,sy,x:w/2+(bw/2-cx)*sx,y:h/2+(bh/2-cy)*sy,w:bw*sx,h:bh*sy,cx,cy};
 }
 // One breakpoint shared by the preload, the visible scene and the opening film.
 const studioMedia=typeof document==='object'?matchMedia(document.querySelector('link[href*="/assets/studio-demo.css"]').media):null;
 function studio(w,h){
   const cover=Math.max(w/1280,h/720);
   if(h<600){
     // Preserve the door title on long screens with the Android toolbars visible.
     const cy=clamp(Math.min(368,123+h/(2*cover)),h/(2*cover),720-h/(2*cover));
     return {scale:cover,y:h/2+(360-cy)*cover};
   }
   const safe=Math.min(cover,w/1050,h/645);
   return {scale:Math.max(Math.min(w/1280,h/720),safe),y:h/2};
 }
 function door(w,h){
   const sw=1280,sh=720,cover=Math.max(w/sw,h/sh);
   if(mode(w,h)==='mobile'){
     const sy=cover,sx=Math.min(Math.max(w/sw,sy*.90),w/388);
     return frame(w,h,sw,sh,sx,sy,622,360);
   }
   return frame(w,h,sw,sh,cover,Math.min(cover,h/575),640,360);
 }
 function garden(w,h){
   if(mode(w,h)==='mobile'){
     const sw=720,sh=1280,sx=Math.min(Math.max(w/sw,h/sh*.94),w/700);
     const sy=Math.min(Math.max(h/sh,sx*.93,.465),h/815);
     const cy=Math.max(640,1050-h/(2*sy));
     return frame(w,h,sw,sh,sx,sy,360,cy);
   }
   const sw=1280,sh=720,cover=Math.max(w/sw,h/sh);
   const sx=Math.min(cover,w/560),sy=Math.min(cover,h/480);
   const visible=w/sx,focus=640+110*clamp((1040-visible)/430,0,1);
   return frame(w,h,sw,sh,sx,sy,focus,Math.max(360,585-h/(2*sy)));
 }
 function point(f,x,y){return [f.x+(x-f.bw/2)*f.sx,f.y+(y-f.bh/2)*f.sy];}
 return {mode,door,garden,point,studio,studioMedia};
});
