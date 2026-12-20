/* Keep the photographic fallback until a fresh, non-black frame is decoded.
   Mobile browsers can discard hidden video surfaces without firing an error. */
window.guardVideoSurface = (video, {pending, ready, active=()=>true}) => {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  let generation=0, callback=0, waiting=true;
  function usable(){
    if(video.readyState<2||video.seeking||!video.videoWidth)return false;
    if(!context)return true;
    try{
      context.drawImage(video,0,0,12,12);
      const pixels=context.getImageData(0,0,12,12).data;
      // These daylight scenes cannot legitimately be an almost-black frame.
      let lit=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]>24)lit++;
      return lit>12;
    }catch{return true;} // If canvas sampling is restricted, trust the decoded-frame callback.
  }
  function cancel(){if(callback&&video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(callback);callback=0;}
  function hold(){generation++;cancel();waiting=true;if(active())pending();}
  function check(){
    if(!waiting||!active()||!usable())return false;
    waiting=false;ready();return true;
  }
  function watch(){
    if(!waiting||callback||video.paused||!active())return;
    if(typeof video.requestVideoFrameCallback!=='function'){check();return;}
    const token=generation;
    callback=video.requestVideoFrameCallback(()=>{
      if(token!==generation)return;callback=0;
      if(!check())watch();
    });
  }
  // A native loop seeks to its start while retaining a valid video surface.
  // Replacing it with the first poster would briefly remove fallen petals.
  const continuousLoop=()=>video.loop&&!waiting&&active();
  video.addEventListener('playing',()=>{if(continuousLoop())return;hold();watch();});
  video.addEventListener('emptied',hold);
  video.addEventListener('seeking',()=>{if(!continuousLoop())hold();});
  video.addEventListener('seeked',()=>{if(video.paused)check();else watch();});
  video.addEventListener('loadeddata',()=>{if(video.paused)check();else watch();});
  video.addEventListener('timeupdate',()=>{if(typeof video.requestVideoFrameCallback!=='function')check();else watch();});
  video.addEventListener('error',hold);
  return {hold};
};
