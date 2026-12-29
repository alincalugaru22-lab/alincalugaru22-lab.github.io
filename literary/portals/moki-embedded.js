(()=>{'use strict';
if(window.parent===window||new URLSearchParams(location.search).get('portal')!=='1')return;
const back=()=>window.parent.postMessage({type:'bnd:moki:back'},location.origin);
// Keep the actual collection and its original navigation. The parent owns
// the immersive route; ordinary book/language/footer links leave the frame.
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target==='_blank'||a.hasAttribute('download'))return;
 const url=new URL(a.href,location.href);
 if(url.origin===location.origin&&url.pathname==='/'&&url.hash==='#literary-universe'){e.preventDefault();back();return;}
 if(a.getAttribute('href').startsWith('#'))return;
 a.target='_top';
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();back();}});
})();
