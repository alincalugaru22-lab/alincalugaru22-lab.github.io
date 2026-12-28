(()=>{'use strict';
const section=document.getElementById('library'),frame=document.getElementById('published-gallery-frame');if(!section||!frame)return;
let loaded=false;
const isActive=()=>section.getAttribute('aria-hidden')==='false'&&location.hash==='#library'&&!document.querySelector('#individual-reader[open]')&&!document.hidden;
function send(){if(loaded)frame.contentWindow?.postMessage({type:'bnd:published-gallery-active',active:isActive()},location.origin)}
function sync(){if(isActive()&&!loaded){loaded=true;frame.src=frame.dataset.gallerySrc}send()}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='bnd:published-gallery-ready')send()});
frame.addEventListener('load',send);window.addEventListener('hashchange',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('reader-open',sync);window.addEventListener('reader-close',sync);
new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['aria-hidden']});sync();
})();
