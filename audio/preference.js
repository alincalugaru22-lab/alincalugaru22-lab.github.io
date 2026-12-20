/* One explicit sound choice for both soundtracks, scoped to this browser tab. */
(() => {
 'use strict';
 let enabled=true;
 try{enabled=sessionStorage.getItem('bnd-sound-enabled')!=='false';}catch{}
 window.BNDSoundPreference={
  get enabled(){return enabled;},
  set(value){
   enabled=!!value;
   try{sessionStorage.setItem('bnd-sound-enabled',String(enabled));}catch{}
   window.dispatchEvent(new CustomEvent('v6:audio-preference',{detail:{enabled}}));
  }
 };
})();
