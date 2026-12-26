/* One explicit sound choice for both soundtracks, scoped to this browser tab. */
(() => {
 'use strict';
 let enabled=false;
 try{enabled=sessionStorage.getItem('bnd-sound-enabled')==='true';}catch{}
 window.BNDSoundPreference={
  isControl(target) {
   return !!target.closest?.('#sr-sound,#library-sound,#world-sound,#entrance-music,#bnd-mood-sound,.chapter-sound,.ir-sound,#sr-trailer,#bnd-book-trailer');
  },
  get name() {
   const names={en:'Music',ro:'Muzică',fr:'Musique',de:'Musik',es:'Música',it:'Musica',pt:'Música',nl:'Muziek',pl:'Muzyka',sv:'Musik',da:'Musik',no:'Musikk',fi:'Musiikki',ja:'音楽',zh:'音乐'};
   return names[document.documentElement.lang.split('-')[0]]||names.en;
  },
  get enabled(){return enabled;},
  set(value){
   enabled=!!value;
   try{sessionStorage.setItem('bnd-sound-enabled',String(enabled));}catch{}
   window.dispatchEvent(new CustomEvent('v6:audio-preference',{detail:{enabled}}));
  }
 };
})();
