/* Browser language, local dictionaries, and the original language of each book. */
(()=>{'use strict';const supported=new Set(['en','fr','ro','de','es','it','pt','nl','pl','sv','da','no','fi','ja','zh']);
const wanted=(navigator.languages?.length?navigator.languages:[navigator.language||'en']).map(v=>v.toLowerCase().split('-')[0]).map(v=>v==='nb'||v==='nn'?'no':v);const lang=wanted.find(v=>supported.has(v))||'en';let dictionary={};
function t(text){if(dictionary[text])return dictionary[text];let m=text.match(/^(Chapter One|Opening excerpt) — (Free preview|Free)$/);if(m)return t(m[1])+' — '+t('Free preview');m=text.match(/^(\d+) illustrated pages$/);if(m)return m[1]+' '+t('Illustrations');return text}
window.V6I18n={lang,t};
if(lang==='en')return;
fetch('./locales/interface.json?v=polish27f').then(r=>{if(!r.ok)throw Error('Translations unavailable');return r.json()}).then(data=>{
 dictionary=data[lang]||{};document.documentElement.dataset.interfaceLanguage=lang;
 // Values remain stable when their visible labels change.
 document.querySelectorAll('option:not([value])').forEach(el=>el.value=el.textContent);
 const exclude='script,style,noscript,textarea,#ir-accessible,#ir-title,#published-book-title-link,#books-results .catalog-cover,#books-results .catalog-title,.spine div,.signature,.brand,.about-quote';
 function textNode(node){if(node.parentElement?.closest(exclude))return;const raw=node.textContent,trim=raw.trim(),translated=t(trim);if(translated!==trim){node.textContent=raw.replace(trim,translated);if(node.parentElement?.childElementCount===0)node.parentElement.lang=lang}}
 function apply(root){
  if(root.nodeType===3){textNode(root);return}if(root.nodeType!==1||root.closest(exclude))return;
  const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(nodes.nextNode())textNode(nodes.currentNode);
  for(const el of [root,...root.querySelectorAll('[aria-label],[title],[placeholder]')])for(const attr of ['aria-label','title','placeholder']){const raw=el.getAttribute(attr);if(raw&&t(raw)!==raw)el.setAttribute(attr,t(raw))}
 }
 const navLabels=[['#library-step','Library'],['.step--about a','About the Author'],['.step--contact a','Contact']];
 for(const [selector,key] of navLabels){const a=document.querySelector(selector);if(!a)continue;const box=a.querySelector('.lettering');if(box){box.textContent=t(key);box.style.fontFamily='Georgia,serif';box.style.fontSize=key==='Library'?'6.5cqw':'4.2cqw';box.style.lineHeight='1.1';box.style.whiteSpace='normal'}a.setAttribute('aria-label',t(key))}
 const menu=[['.book-choice--universe','Literary Universe'],['.book-choice--published','Published Books'],['.book-choice--coming','Coming Soon']];
 for(const [selector,key] of menu){const a=document.querySelector(selector);if(!a)continue;const spans=a.querySelectorAll('.book-title');const words=t(key).split(' '),mid=Math.max(1,Math.floor(words.length/2));
  spans.forEach((span,i)=>{span.style.fontFamily='Georgia,serif';span.style.fontSize='3.2cqw';span.style.whiteSpace='normal';span.textContent=spans.length===2?(i===0?words.slice(0,mid):words.slice(mid)).join(' '):t(key)})
 }
 // Long literary copy and book excerpts retain explicit language information.
 document.querySelectorAll('#about .sheet__body p,#about .sheet__body h3,.papyrus-note,.book-motto,.letter .intro,.consent,.privacy').forEach(el=>el.lang='en');
 apply(document.body);
 let pending=new Set(),scheduled=false;
 const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')pending.add(r.target);else if(r.type==='attributes')pending.add(r.target);else for(const node of r.addedNodes)pending.add(node)}if(!scheduled){scheduled=true;queueMicrotask(()=>{scheduled=false;const work=[...pending];pending.clear();observer.disconnect();for(const node of work)if(node.isConnected)apply(node);observe()})}});
 function observe(){observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder']})}observe();window.dispatchEvent(new Event('v6:language-ready'));
}).catch(()=>{/* Keep the complete English interface if a dictionary cannot load. */});
})();
