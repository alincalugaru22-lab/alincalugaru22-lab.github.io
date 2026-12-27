(()=>{
'use strict';
const TAU=Math.PI*2,STEP=TAU/7;
const normal=i=>(i%7+7)%7;
const roman=n=>{const t=[[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let r='';for(const [v,s] of t)while(n>=v){n-=v;r+=s}return r};
const makeLocked=(title,volume)=>({title,volume,published:false});
// Amazon KDP Bookshelf screenshots supplied by the author, 17 December 2026.
const publishedHardcover=(title,slug,volume,asin)=>({title,slug,volume,published:true,preview:true,cover:'/published/covers/'+slug+'.webp',url:'https://www.amazon.com/dp/'+asin});
const noderra=[
 ['Nodia','nodia',2],['Vareth','vareth',3],['Eradyn','eradyn',4],['Zirat','zirat',5]
].map(([title,slug,volume])=>({title,slug,volume,published:true,cover:'/published/covers/'+slug+'.webp',url:'https://alinalexcalugaru.com/books/'+slug+'/'})).concat([publishedHardcover('Kryvan','kryvan',6,'B0HVTZ3LD8'),publishedHardcover('Thareon','thareon',7,'B0HVZNPCXS'),publishedHardcover('Herythan','herythan',8,'B0HWDD5VNC')]);
// Book links resolve through the verified series hub instead of guessing individual slugs.
const amazon={nodia:'https://www.amazon.com/dp/B0HR2Z7FVL',vareth:'https://www.amazon.com/dp/B0HRZBKD93',eradyn:'https://www.amazon.com/dp/B0HSSB6KTC',zirat:'https://www.amazon.com/dp/B0HSSMD33B'};
noderra.filter(b=>amazon[b.slug]).forEach(b=>{b.url=amazon[b.slug];b.preview=true});
const cycle=(name,start,names,note='The continent names and editorial sequence follow the author’s approved canon. The illustrated terrain is conceptual.')=>({name,short:name.toUpperCase(),items:names.map((title,i)=>makeLocked(title,start+i)),note});
// Original Terra titles and order confirmed by the author’s manuscript folders.
const worlds=[
 cycle('Terra',44,['Europa','Libya','Asia','Turtle Island','Abya Yala','New Holland','Antarktikos'],'Terra crowns the atlas and closes the main cycle (XLIV–L), in the author’s confirmed order.'),
 {name:'Noderra',short:'NODERRA',items:noderra,note:'The first continental cycle is complete: all seven volumes are published.'},
 cycle('Vaelora',9,['Karveth','Atherion','Elyndar','Lyranth','Oryndal','Ryvanth','Nymeris']),
 cycle('Oryndra',16,['Veldris','Estraven','Soryth','Arvendal','Rhevant','Othrys','Neryval']),
 cycle('Thalyra',23,['Istraven','Lorynd','Ysendar','Teryvan','Haldorys','Azryn','Ravendir']),
 cycle('Aetherra',30,['Astryon','Eldrak','Tavoryn','Hyrdel','Yraveth','Rheskar','Nivalor']),
 cycle('Zerythra',37,['Zarvon','Orthal','Ryndor','Ylvaris','Nerath','Tyravel','Halvoryn'])
];
worlds[2].items[0]=publishedHardcover('Karveth','karveth',9,'B0HWFFTHRR');
worlds[2].items[1]=publishedHardcover('Atherion','atherion',10,'B0HX4BHV63');
worlds[2].items[2]=publishedHardcover('Elyndar','elyndar',11,'B0HX3LHQM2');
// Land-mass centroids from each original 768×768 terrain: Terra's geographic
// outlines were traced on the original map; the remaining 42 centroids are
// area-weighted from the non-water footprint of each authored elevation map.
// Each point also stores its measured terrain height for the 3D atlas.
const geographicCentres=[
 [[437,380,43],[456,513,27],[528,252,18],[215,326,27],[236,560,30],[685,443,19],[384,736,0]],
 [[555,475,67],[423,553,95],[255,585,54],[130,413,39],[228,225,125],[427,225,120],[566,304,74]],
 [[602,492,65],[452,595,139],[254,532,85],[126,404,71],[269,221,69],[446,138,91],[571,300,144]],
 [[568,491,38],[438,602,48],[232,588,37],[159,400,35],[253,243,33],[447,165,30],[547,281,32]],
 [[568,480,69],[439,596,104],[261,552,65],[149,378,43],[261,243,43],[417,181,65],[591,270,44]],
 [[597,484,41],[439,612,36],[255,559,31],[129,378,34],[225,191,43],[442,143,40],[621,283,33]],
 [[600,515,125],[435,614,109],[229,583,154],[165,385,136],[213,180,94],[459,173,115],[591,293,106]]
].map(group=>group.map(([x,y,h])=>[(x-384)/384,(y-384)/384,h/255]));
const landAnchor=(world,j)=>geographicCentres[world][j];
const bearing=(world,j)=>{const [x,y]=landAnchor(world,j);return (Math.atan2(y,x)+TAU)%TAU};
function projectLand(world,j,turn){const [x,y,h]=landAnchor(world,j),c=Math.cos(turn),s=Math.sin(turn);return {u:x*c-y*s,v:x*s+y*c,h}}
// Preserve the original poster pose; subsequent selection centres the real landmass.
const initialTurn=world=>Math.PI/2-(world===0?6.03:STEP/2);
function facing(world,angle){if(world!==0)return Math.floor(((angle%TAU+TAU)%TAU)/STEP);let n=0,v=Infinity;for(let j=0;j<7;j++){const d=Math.abs(Math.atan2(Math.sin(angle-bearing(world,j)),Math.cos(angle-bearing(world,j))));if(d<v){v=d;n=j}}return n}
const geography=[
 'The familiar continents beneath an immense Antarctic glacier rim. The last seven volumes remain undiscovered.',
 'Seven distinct continents, cut off by violently storming oceans. From arid Zirat to icy Kryvan and the highlands of Herythan.',
 'Towering mountain chains, high plateaus and deep valleys carve the surface of Vaelora.',
 'Half water, half vegetation: immense waterways surround seven lush continental landscapes.',
 'Frozen plains, blue ice, long glaciers and immense snow-covered ridges.',
 'An even balance of desert and vegetation: golden dune fields meet verdant and fertile terrain.',
 'Volcanic craters, dark basalt, molten fissures and habitable green pockets at the base of the atlas.'
];
const by=id=>document.getElementById(id);
const state=worlds.map((_,i)=>({idx:0,turn:initialTurn(i),target:initialTurn(i)}));
let current=1,focused=false,illustrated=false,frame=0,drag=null,coneDrag=null,embeddedActive=true,readerTrigger=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ring=by('ring'),ringPoster=by('ring-poster'),atlas=by('atlas-light'),cone=by('live-cone'),climate=by('climate-cone');
let rc=null,ac=null,cc=null,wc=null;
const terrains=worlds.map(()=>new Image());
const cliffs=worlds.map(()=>new Image());
function loadImage(im,url){if(im.getAttribute('src'))return;im.decoding='async';im.addEventListener('load',requestDraw,{once:true});im.src=url}
function loadTerrain(i){loadImage(terrains[i],'assets/terrain-'+i+'.webp')}
function loadFlatAssets(){worlds.forEach((_,i)=>{loadTerrain(i);loadImage(cliffs[i],'assets/cliff-'+i+'.webp')})}

const layouts=[
 {x:527,y:175,rx:180,ry:76,inner:.08,label:12},
 {x:527,y:327,rx:229,ry:93,inner:.78,label:22},
 {x:527,y:487,rx:276,ry:107,inner:.79,label:33},
 {x:527,y:654,rx:322,ry:121,inner:.81,label:44},
 {x:527,y:829,rx:367,ry:135,inner:.81,label:56},
 {x:527,y:1010,rx:413,ry:149,inner:.81,label:68},
 {x:527,y:1204,rx:479,ry:166,inner:.78,label:81}
];
const weather={};
function loadWeather(){[1,3,4,6].filter(i=>worlds[i].items.some(b=>b.published)).forEach(i=>{if(!weather[i]){weather[i]=new Image();loadImage(weather[i],'assets/weather-'+i+'.webp')}})}
function coverThumb(book){return book.cover.replace(/\.webp$/,'-256.webp')}
const markerLayer=by('continent-markers');
const singleRimLabel=matchMedia('(orientation:landscape) and (max-width:1100px) and (max-height:599px)');
// Expanded hitboxes can touch when the worlds are foreshortened. Prefer the
// cover actually under the pointer, otherwise the nearest centre. Keyboard
// activation always addresses its explicitly focused book.
function closestCover(clicked,event,buttons){
 if(!event.detail)return clicked;
 let nearest=clicked,best=Infinity;
 for(const button of buttons){
  if(button.hidden||!button.getClientRects().length)continue;
  const r=button.getBoundingClientRect();
  if(!r.width||event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)continue;
  const art=button.querySelector('img')?.getBoundingClientRect()||r;
  const inside=event.clientX>=art.left&&event.clientX<=art.right&&event.clientY>=art.top&&event.clientY<=art.bottom;
  if(button.disabled&&!inside)continue;
  const distance=(inside?0:10000)+(event.clientX-art.left-art.width/2)**2+(event.clientY-art.top-art.height/2)**2;
  if(distance<best){nearest=button;best=distance}
 }
 return nearest;
}
// When two enlarged miniatures would overlap, keep the selected/full-size
// target and leave the second artwork as a map marker. Its volume remains
// reachable through the map, the 44px arrows and the main Read control.
function resolveCoverTargets(buttons){
 const visible=[...buttons].map(button=>({button,rect:button.getBoundingClientRect()})).filter(x=>!x.button.hidden&&x.rect.width>0&&x.rect.height>0);
 const priority=x=>Number(x.button===document.activeElement)*4+Number(x.button.classList.contains('selected')||x.button.parentElement.classList.contains('selected'))*2;
 visible.sort((a,b)=>priority(b)-priority(a));
 const accepted=[];
 for(const item of visible){
  const r=item.rect;
  const collision=accepted.some(o=>r.left<o.right+1&&r.right>o.left-1&&r.top<o.bottom+1&&r.bottom>o.top-1);
  if(item.button.disabled!==collision){item.button.disabled=collision;item.button.toggleAttribute('data-map-marker',collision);if(collision)item.button.setAttribute('aria-hidden','true');else item.button.removeAttribute('aria-hidden')}
  if(!collision)accepted.push(r);
 }
}
function markerAtPoint(buttons,event){
 for(const button of buttons){
  if(!button.disabled||button.hidden)continue;
  const r=button.querySelector('img')?.getBoundingClientRect();
  if(r&&r.width>0&&event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom)return button;
 }
 return null;
}
const markerFontSize=width=>Math.max(8,Math.min(12,width*.022));
const markerContext=document.createElement('canvas').getContext('2d');
const coneMarkers=worlds.map((w,i)=>w.items.map((book,j)=>{
 const m=document.createElement('div');m.className='cone-marker'+(book.published?' released':'');m.hidden=true;
 m.dataset.world=w.short;m.dataset.continent=book.title;m.dataset.published=String(book.published);
 const name=document.createElement('span');name.className='cone-name';name.textContent=book.title;name.setAttribute('aria-hidden','true');m.append(name);
 if(book.published&&book.cover){
  const button=document.createElement('button');button.type='button';button.className='cone-cover';button.dataset.worldIndex=i;button.dataset.continentIndex=j;button.setAttribute('aria-label','Read '+book.title+' — Volume '+roman(book.volume));
  const img=new Image();img.alt=book.title+' — original cover';img.decoding='async';img.src=coverThumb(book);img.onerror=()=>{if(img.getAttribute('src')!==book.cover)img.src=book.cover};button.append(img);m.append(button);
  button.addEventListener('click',e=>{e.stopPropagation();const target=closestCover(button,e,markerLayer.querySelectorAll('.cone-cover'));if(target!==button){if(target.disabled){selectWorld(Number(target.dataset.worldIndex));pick(Number(target.dataset.continentIndex));readCurrent(by('read-link'))}else target.click();return}selectWorld(i);pick(j);readCurrent(button)});
 }
 markerLayer.append(m);return {m,name,book};
}));
let markerWidth=0,markerMetrics=[];
function updateConeMarkers(displayState=viewport?.classList.contains('relief-ready')&&relief?.presentedState?relief.presentedState:state){
 const width=markerLayer.clientWidth;if(!width)return;
 if(width!==markerWidth){
  markerWidth=width;const font=markerFontSize(width);markerLayer.style.setProperty('--marker-font',font+'px');
  markerContext.font='600 '+font+'px Georgia';markerMetrics=coneMarkers.map(group=>group.map(({book})=>markerContext.measureText(book.title).width+4));
 }
 for(let i=0;i<7;i++){
  const q=layouts[i],s=displayState[i],group=coneMarkers[i],scale=width/1054,depth=(32+i*4.5)*Math.sqrt(1-(q.ry/q.rx)**2);
  const candidates=[];
  group.forEach(({m},j)=>{
   const {u,v,h}=projectLand(i,j,s.turn),f=Math.sin(s.turn+bearing(i,j));
   if(f<.12||(focused&&i!==current)){m.hidden=true;return}
   // Project the continent's true centre vertically onto the front rim, not
   // onto a guessed radial sector. Both cover and title share this exact X.
   const x=q.x+q.rx*u,y=q.y+q.ry*Math.sqrt(Math.max(0,1-u*u))+depth*.49;
   const coverY=q.y+q.ry*v-q.rx*.225*h*Math.sqrt(1-(q.ry/q.rx)**2);
   m.style.left=x/1054*100+'%';m.style.top=y/1492*100+'%';
   m.style.setProperty('--cover-dy',(coverY-y)*scale+'px');
   m.classList.toggle('selected',i===current&&j===s.idx);
   m.classList.toggle('is-facing',j===s.idx);
   candidates.push({j,m,x:x*scale,y:y*scale,f,w:markerMetrics[i][j],selected:j===s.idx,published:group[j].book.published});
  });
  // Near the tangent the real curved edge is too narrow for overlapping names.
  // Keep the centred anchors, never shift a title to a neighbouring continent.
  const occupied=[];candidates.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(b.published)-Number(a.published)||b.f-a.f);
  for(const c of candidates){
   const overlap=occupied.some(o=>Math.abs(c.x-o.x)<(c.w+o.w)/2+1&&Math.abs(c.y-o.y)<markerFontSize(width)*1.5);
   c.m.hidden=overlap;
   if(!overlap)occupied.push(c);
  }
 }
 resolveCoverTargets(markerLayer.querySelectorAll('.cone-cover'));
}
const viewport=by('atlas-viewport'),reliefCanvas=by('relief-cone'),art=by('atlas-art'),poster=by('atlas-poster');
let relief=null,softwareRelief=null,engineStarted=false,coneVisible=true,ringVisible=typeof IntersectionObserver!=='function',flatMode=false,scale=1;
const flatCache=Array(7).fill(null);
const initialOverlay=by('initial-overlay');let overlayKey='';
function visible(){return embeddedActive&&!document.hidden}
function resizeAtlas(){
 if(!engineStarted&&!illustrated)return;
 cc??=cone.getContext('2d');wc??=climate.getContext('2d');
 const zoom=focused?Math.max(1.32,Math.min(2.82,528/layouts[current].rx)):1;
 const density=Math.min(focused?1.5:1.25,window.devicePixelRatio||1);
 const w=Math.min(1054,Math.max(360,Math.round((viewport.clientWidth||360)*density*zoom)));
 if(cone.width===w)return;
 const h=Math.round(w*1492/1054);scale=w/1054;
 for(const [canvas,ctx] of [[cone,cc],[climate,wc]]){canvas.width=w;canvas.height=h;ctx.setTransform(w/1054,0,0,h/1492,0,0)}
 if(illustrated){ac??=atlas.getContext('2d');atlas.width=w;atlas.height=h;ac.setTransform(w/1054,0,0,h/1492,0,0)}
 reliefCanvas.width=w;reliefCanvas.height=h;relief?.resume();flatCache.fill(null);requestDraw();
}
class AsyncGpuRelief{
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.ready=false;this.failed=false;this.pending=false;this.latest=null;this.last=null;this.id=0;this.completedKey='';this.software=false;
  this.worker=new Worker('relief-worker.js?v=20261224-atlas6');
  this.worker.onmessage=({data:d})=>{
   if(d.type==='gpu-ready'){this.ready=true;this.software=d.software;requestDraw();return}
   if(d.type==='gpu-software'){this.fail('CPU-emulated WebGL: using software detail worker');return}
   if(d.type==='gpu-error'){this.fail(d.message);return}
   if(d.type==='gpu-frame'){
    this.pending=false;this.last?.close();this.last=d.bitmap;this.lastState=this.inFlight.state;this.completedKey=this.inFlight.key;
    if(visible()&&coneVisible){this.paint();if(!this.presented){this.presented=true;requestDraw()}}
    this.pump();
   }
  };
  this.worker.onerror=()=>this.fail('GPU worker failed');
  this.worker.postMessage({type:'gpu-init',layouts,width:canvas.width,height:canvas.height});
 }
 fail(message){if(this.failed)return;this.failed=true;this.ready=false;this.worker.terminate();this.last?.close();this.last=null;console.warn('Atlas GPU fallback:',message);startFallback();requestDraw()}
 paint(){if(!this.last)return;this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.ctx.drawImage(this.last,0,0,this.canvas.width,this.canvas.height);this.presentedState=this.lastState;if(viewport.classList.contains('relief-ready')&&!illustrated)updateConeMarkers(this.presentedState)}
 resume(){this.paint();this.pump()}
 pump(){
  if(!this.ready||this.failed||this.pending||!this.latest||!visible()||!coneVisible||this.latest.key===this.completedKey)return;
  this.pending=true;this.inFlight=this.latest;this.worker.postMessage(this.latest);
 }
 draw(worlds,state,current,time){
  if(!this.ready||this.failed)return false;
  const stamp=this.software?0:Math.floor(time*5)/5;
  const key=[this.canvas.width,this.canvas.height,current,stamp,...state.map(x=>Math.round(x.turn*1000)+':'+x.idx)].join('|');
  if(this.latest?.key!==key){
   this.latest={type:'gpu-draw',id:++this.id,key,width:this.canvas.width,height:this.canvas.height,time:stamp,current,state:state.map(({turn,idx})=>({turn,idx})),worlds:worlds.map(w=>({items:w.items.map(b=>({published:b.published}))}))};this.pump();
  }
  if(this.last&&(this.canvas.width!==this.last.width||this.canvas.height!==this.last.height))this.paint();
  return !!this.last;
 }
}
class AsyncSoftwareRelief{
 constructor(){
  this.cache=Array(7).fill(null);this.desired=Array(7).fill(null);this.pending=null;this.failed=false;this.serial=0;
  this.worker=new Worker('relief-worker.js?v=20261224-atlas6');
  this.worker.onmessage=({data:d})=>{
   this.pending=null;
   if(d.type==='software'){
    this.cache[d.i]?.bitmap?.close();this.cache[d.i]={...d,version:++this.serial};viewport.dataset.softwareDetails=String(this.cache.filter(Boolean).length);requestDraw();
   }else{this.failed=true;this.worker.terminate();console.warn('Atlas software detail unavailable',d.message)}
   this.pump();
  };
  this.worker.onerror=()=>{this.failed=true;this.pending=null;this.worker.terminate();requestDraw()};
  this.worker.postMessage({type:'software-init',layouts});
 }
 version(i){return this.cache[i]?.version||0}
 key(i,turn,w){return (Math.round(turn*85)/85)+':'+w.items.map(b=>b.published?1:0).join('')}
 prepare(i,turn,w,fast){
  if(fast){this.desired[i]=null;return}
  const key=this.key(i,turn,w);
  if(this.cache[i]?.key===key){this.desired[i]=null;return}
  this.desired[i]={type:'software',i,key,turn,items:w.items.map(b=>({published:b.published}))};
 }
 pump(){
  if(this.failed||this.pending||!visible()||!coneVisible)return;
  for(const i of [current,...[1,2,0,3,4,5,6].filter(n=>n!==current)]){
   const task=this.desired[i];if(!task)continue;this.desired[i]=null;if(this.cache[i]?.key===task.key)continue;
   this.pending=task;this.worker.postMessage(task);break;
  }
 }
 draw(ctx,i,turn,w,selected,fast){
  const c=this.cache[i];if(!c||fast||c.key!==this.key(i,turn,w))return false;
  ctx.save();ctx.globalAlpha=.96;ctx.drawImage(c.bitmap,c.left,c.top);ctx.restore();return true;
 }
}
function startFallback(){
 if(flatMode)return;flatMode=true;
 try{if(typeof Worker==='function'&&typeof OffscreenCanvas==='function')softwareRelief=new AsyncSoftwareRelief()}catch(e){console.warn('Atlas flat fallback',e)}
 requestDraw();
}
function startEngine(){
 if(engineStarted||!visible())return;engineStarted=true;
 resizeAtlas();loadTerrain(current);loadWeather();
 if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'){
  try{relief=new AsyncGpuRelief(reliefCanvas)}catch(e){startFallback()}
 }else if(typeof window.ReliefAtlas==='function'){
  relief=new window.ReliefAtlas(reliefCanvas,layouts,requestDraw,startFallback,()=>visible()&&coneVisible,{terrains,cliffs});
 }else startFallback();
}

const allPublished=worlds.reduce((sum,w)=>sum+w.items.filter(b=>b.published).length,0);
function requestDraw(){if(visible()&&!frame)frame=requestAnimationFrame(draw)}
function gradient(ctx,x,y,r,col0,col1){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col0);g.addColorStop(1,col1);return g}
function ellipseArc(ctx,x,y,rx,ry,start,end){ctx.ellipse(x,y,rx,ry,0,start,end)}
function band(ctx,q,a,b,inner=q.inner){
 ctx.beginPath();ellipseArc(ctx,q.x,q.y,q.rx,q.ry,a,b);
 if(inner>.001){ctx.lineTo(q.x+q.rx*inner*Math.cos(b),q.y+q.ry*inner*Math.sin(b));ctx.ellipse(q.x,q.y,q.rx*inner,q.ry*inner,0,b,a,true)}
 else ctx.lineTo(q.x,q.y);
 ctx.closePath();
}
function visibleArc(a,b,f){
 for(let k=Math.floor(a/TAU)-1;k<=Math.floor(b/TAU)+1;k++){const start=Math.max(0,a-k*TAU),end=Math.min(Math.PI,b-k*TAU);if(end>start)f(start,end)}
}
function drawAtlas(){
 ac.clearRect(0,0,1054,1492);
 if(allPublished===49){
  ac.fillStyle=gradient(ac,527,740,660,'#ffcb6850','#e6bf6800');ac.fillRect(0,0,1054,1492);
 }
 for(let i=6;i>=0;i--){
  const q=layouts[i],s=state[i],w=worlds[i];
  for(let j=0;j<7;j++){
   const a=s.turn+j*STEP,b=a+STEP;
   const published=w.items[j].published,active=i===current&&j===s.idx;
   if(!published)continue;
   visibleArc(a,b,(lo,hi)=>{
    ac.save();band(ac,q,lo,hi);
    if(published){const mid=(lo+hi)/2,x=q.x+Math.cos(mid)*q.rx*.87,y=q.y+Math.sin(mid)*q.ry*.87;ac.fillStyle=gradient(ac,x,y,q.rx*.48,'#ffd99188','#eeb95a18');ac.shadowBlur=22;ac.shadowColor='#f0bd73';ac.fill();ac.shadowBlur=0;ac.strokeStyle='#ffdb8d68';ac.lineWidth=1.5;ac.stroke()}
    if(active&&published){ac.strokeStyle='#fff3ce';ac.lineWidth=2.8;ac.stroke()}
    ac.restore();
   });
  }
  if(w.items.every(b=>b.published)){ac.save();ac.beginPath();ellipseArc(ac,q.x,q.y,q.rx,q.ry,0,Math.PI);ac.lineWidth=8;ac.shadowBlur=25;ac.shadowColor='#ffc466';ac.strokeStyle='#ffda8b';ac.stroke();ac.restore()}
 }
}
const cx=320,cy=114,rx=220,ry=64,depth=28;
const pt=(a,r=1)=>[cx+rx*r*Math.cos(a),cy+ry*r*Math.sin(a)];
// Only the terrain rotates. One coordinate system drives names, lighting and taps.
const scene=by('ring-scene'),pieces=by('pieces'),names=Array.from(pieces.children);
const lit=by('sector-selected'),hoverLight=by('sector-hover');
pieces.setAttribute('role','group');
scene.append(pieces);
let hoverIndex=-1,ignoreClick=false;
// Terra's landmasses are not equally spaced. Bisect adjacent bearings just
// like facing(), keeping the editorial volume order separate from geography.
const sectors=worlds.map((w,i)=>w.items.map((item,j)=>{
 if(i!==0)return [j*STEP,(j+1)*STEP];
 const angle=bearing(i,j);
 const deltas=w.items.map((_,k)=>(bearing(i,k)-angle+TAU)%TAU).filter(d=>d>0);
 return [angle+(Math.max(...deltas)-TAU)/2,angle+Math.min(...deltas)/2];
}));
function sector(j){
 const [a,b]=sectors[current][j],turn=state[current].turn;
 return [a+turn,b+turn];
}
function lightSector(path,j){
 if(j<0){path.removeAttribute('d');return}
 const [a,b]=sector(j);
 path.setAttribute('d','M'+cx+' '+cy+'L'+pt(a)+'A'+rx+' '+ry+' 0 0 1 '+pt(b)+'Z');
}
function hoverSector(j){
 if(j===hoverIndex)return;
 names[hoverIndex]?.classList.remove('lit');
 hoverIndex=j;
 names[j]?.classList.add('lit');
 lightSector(hoverLight,j===state[current].idx?-1:j);
}
// The map surface is reserved for original covers. The actual side face carries
// foreground lettering; the far rim labels sit just outside the terrain.
const ringBooks=document.createElement('div');ringBooks.id='ring-books';ringBooks.setAttribute('aria-label','Published volumes on the selected world');scene.append(ringBooks);
const ringCoverButtons=worlds[1].items.map((_,j)=>{
 const button=document.createElement('button');button.type='button';button.className='ring-cover';button.hidden=true;button.dataset.continentIndex=j;
 const img=document.createElement('img');img.decoding='async';img.draggable=false;button.append(img);ringBooks.append(button);
 button.addEventListener('click',e=>{e.stopPropagation();const target=closestCover(button,e,ringBooks.querySelectorAll('.ring-cover'));if(target!==button){if(target.disabled){pick(Number(target.dataset.continentIndex));readCurrent(by('read-link'))}else target.click();return}if(!worlds[current].items[j].published)return;if(state[current].idx!==j)pick(j);readCurrent(button)});
 return {button,img};
});
function updateRingCovers(){
 worlds[current].items.forEach((book,j)=>{
  const {button,img}=ringCoverButtons[j];button.hidden=!(book.published&&book.cover);
  if(button.hidden){img.removeAttribute('src');img.alt='';return}
  const src=coverThumb(book);if(img.getAttribute('src')!==src){img.onerror=()=>{if(img.getAttribute('src')!==book.cover)img.src=book.cover};img.src=src}
  img.alt=book.title+' — original cover';button.setAttribute('aria-label','Read '+book.title+' — Volume '+roman(book.volume));
  button.classList.toggle('selected',j===state[current].idx);
 });
}
function positionNames(){
 const s=state[current],width=scene.clientWidth,height=scene.clientHeight,placed=[];
 const coverPoints=[];const points=names.map((name,j)=>{
  const {u,v}=projectLand(current,j,s.turn),front=v>=0;
  // Orthographic centre line: name and original cover have the identical
  // projected horizontal coordinate. Only the vertical coordinate reaches
  // the front wall (or the far edge), leaving the map itself unobstructed.
  const x=cx+rx*u,edge=cy+ry*Math.sqrt(Math.max(0,1-u*u))*(front?1:-1),y=edge+(front?depth*.49:-10);
  name.style.left=x/640*100+'%';name.style.top=y/292*100+'%';name.classList.toggle('far-rim',!front);name.classList.remove('rim-compact');
  const button=ringCoverButtons[j].button;
  button.style.left=x/640*100+'%';button.style.top=(cy+ry*v)/292*100+'%';
  button.style.zIndex=String(2+Math.round((v+1)*10));
  if(!button.hidden)coverPoints.push({button,x:x/640*width,y:(cy+ry*v)/292*height,scale:1});
  return {name,j,x:x/640*width,y:y/292*height,edge:edge/292*height,front,v};
 });
 // Keep every original cover centred while avoiding collisions as the disc
 // foreshortens. Only responsive thumbnail size changes, not its anchor.
 const cw=width*.051,ch=cw*1.5;
 for(let i=0;i<coverPoints.length;i++)for(let j=i+1;j<coverPoints.length;j++){
  const a=coverPoints[i],b=coverPoints[j],fit=Math.max((Math.abs(a.x-b.x)-2)/cw,(Math.abs(a.y-b.y)-2)/ch),size=Math.max(.52,Math.min(1,fit));
  a.scale=Math.min(a.scale,size);b.scale=Math.min(b.scale,size);
 }
 for(const c of coverPoints)c.button.style.setProperty('--cover-scale',c.scale.toFixed(3));
 resolveCoverTargets(ringBooks.querySelectorAll('.ring-cover'));
 // The horizontal coordinate is immutable. If two projected axes coincide,
 // use a second shallow typographic lane on the rim, never shift sideways
 // to the wrong continent or put text back on the ground.
 const widths=points.map(p=>p.name.offsetWidth);
 for(const p of points){p.close=!singleRimLabel.matches&&p.front&&points.some(q=>q!==p&&q.front&&Math.abs(p.x-q.x)<(widths[p.j]+widths[q.j])/2+2);p.name.classList.toggle('rim-compact',p.close)}
 points.sort((a,b)=>Number(b.j===s.idx)-Number(a.j===s.idx)||Number(b.front)-Number(a.front)||Math.abs(b.v)-Math.abs(a.v));
 for(const item of points){
  // Only continents on the visible front rim are labelled. The rear remains
  // clear and the arrow/drag controls can rotate every continent into view.
  const shown=item.front&&(!singleRimLabel.matches||item.j===s.idx);
  item.name.classList.toggle('is-rear',!shown);
  item.name.tabIndex=shown?0:-1;
  if(!shown)continue;
  const w=item.name.offsetWidth,h=Math.min(13,Math.max(8,parseFloat(getComputedStyle(item.name).fontSize)*1.08));
  const band=depth/292*height;
  const neighbours=placed.filter(o=>Math.abs(item.x-o.x)<(w+o.w)/2+1);
  const rearLanes=neighbours.map(o=>Math.min(item.y,o.y-(h+o.h)/2-1.5)).sort((a,b)=>b-a);
  const options=item.front?(item.close?[item.edge+band*.74,item.edge+band*.23,item.y]:[item.y]):[item.y,...rearLanes];
  const fits=y=>!neighbours.some(o=>Math.abs(y-o.y)<(h+o.h)/2+1);
  const py=item.j===s.idx?options[0]:options.find(y=>y>=h*.55&&fits(y)),hidden=py===undefined;
  item.name.classList.toggle('is-crowded',hidden);if(!hidden){item.name.style.top=py/height*100+'%';placed.push({...item,y:py,w,h})}
 }
 lightSector(lit,s.idx);
 if(hoverIndex!==-1)lightSector(hoverLight,hoverIndex===s.idx?-1:hoverIndex);
}
names.forEach((name,j)=>name.addEventListener('click',e=>{
 if(e.detail&&ignoreClick)return;
 if(j===state[current].idx&&worlds[current].items[j].preview)readCurrent(name);
 else if(j!==state[current].idx)pick(j);
}));
function drawRing(){
 positionNames();
 const staticRing=current===1&&initialPose()&&!ringPoster.dataset.failed;
 ringPoster.hidden=!staticRing;if(staticRing){if(rc)rc.clearRect(0,0,640,292);return}
 rc??=ring.getContext('2d');loadTerrain(current);
 rc.clearRect(0,0,640,292);
 const w=worlds[current],s=state[current],im=terrains[current],q={x:cx,y:cy,rx,ry,inner:0};
 rc.save();rc.fillStyle=gradient(rc,cx,cy+depth+20,221,w.items.some(b=>b.published)?'#e5b96825':'#07131d00','#e5b96800');rc.fillRect(90,60,460,200);rc.restore();
 // Extruded cliff face; every illuminated segment moves with its world.
 rc.beginPath();ellipseArc(rc,cx,cy,rx,ry,0,Math.PI);rc.lineTo(cx-rx,cy+depth);rc.ellipse(cx,cy+depth,rx,ry,0,Math.PI,0,true);rc.closePath();
 const wall=rc.createLinearGradient(0,cy,0,cy+ry+depth);wall.addColorStop(0,'#2b4853');wall.addColorStop(1,'#0a111a');rc.fillStyle=wall;rc.fill();rc.strokeStyle='#8b7b596e';rc.lineWidth=1.5;rc.stroke();
 for(let j=0;j<7;j++){
  const [a,b]=sector(j),book=w.items[j];
  if(!book.published)continue;
  visibleArc(a,b,(lo,hi)=>{rc.beginPath();ellipseArc(rc,cx,cy,rx,ry,lo,hi);const [x,y]=pt(hi);rc.lineTo(x,y+depth);rc.ellipse(cx,cy+depth,rx,ry,0,hi,lo,true);rc.closePath();const g=rc.createLinearGradient(0,cy,0,cy+ry+depth);g.addColorStop(0,'#e2bc6f65');g.addColorStop(1,'#9b682f70');rc.fillStyle=g;rc.fill();rc.strokeStyle='#e3b46b6e';rc.stroke()});
 }
 rc.save();rc.translate(cx,cy);rc.scale(1,ry/rx);rc.beginPath();rc.arc(0,0,rx,0,TAU);rc.clip();rc.fillStyle='#153943';rc.fillRect(-rx,-rx,rx*2,rx*2);
 if(im.complete&&im.naturalWidth){rc.rotate(s.turn);rc.drawImage(im,-rx,-rx,rx*2,rx*2)}rc.restore();
 for(let j=0;j<7;j++){
  const [a,b]=sector(j),mid=s.turn+bearing(current,j),book=w.items[j],chosen=j===s.idx;
  rc.save();band(rc,q,a,b,0);rc.clip();
  if(book.published){const [x,y]=pt(mid,.62);rc.fillStyle=gradient(rc,x,y,rx*.29,'#e8c67d64','#dba75200');rc.globalCompositeOperation='screen'}else{rc.fillStyle='rgba(3,10,19,.60)'}
  rc.fillRect(cx-rx,cy-ry,rx*2,ry*2);rc.restore();
  if(chosen){rc.beginPath();ellipseArc(rc,cx,cy,rx+.5,ry+.5,a+.04,b-.04);rc.lineWidth=1.8;rc.strokeStyle=book.published?'#e7e4dc':'#526273';rc.stroke()}

 }
 // The seven sector seams rotate with the texture.
 for(let j=0;j<7;j++){const [a]=sector(j);rc.beginPath();rc.moveTo(cx,cy);rc.lineTo(...pt(a));rc.lineWidth=2;rc.strokeStyle='#050e19bf';rc.stroke()}
 if(current===0){rc.beginPath();ellipseArc(rc,cx,cy,rx,ry,0,TAU);rc.strokeStyle='#526c7c';rc.lineWidth=5;rc.stroke()}
 for(let j=0;j<7;j++){const a=s.turn+bearing(current,j);if(Math.sin(a)<.16)continue;const [x,y]=pt(a);rc.beginPath();rc.arc(x,y+depth*.55,j===s.idx?5.5:3.5,0,TAU);rc.fillStyle=w.items[j].published?'#ffe0a2':'#7b8b98';rc.save();if(w.items[j].published){rc.shadowBlur=12;rc.shadowColor='#ffce7e'}rc.fill();rc.restore()}
}
// The large atlas is a physical, separately rotating seven-ring perspective model.
// In each ring the ground texture, wedge divisions, cliff sections and book covers share the same angle.
function coastR(a,i){return 1+.007*Math.sin(a*17+i*1.6)+.005*Math.sin(a*39-i*.8)+.004*Math.sin(a*77+i*3.1)}
function surfacePath(ctx,q,i,turn=0){ctx.beginPath();for(let j=0;j<=180;j++){const a=j/180*TAU,r=coastR(a-turn,i),x=q.x+q.rx*r*Math.cos(a),y=q.y+q.ry*r*Math.sin(a);j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}
function drawFlatCone(){
 loadFlatAssets();
 const coneContext=cc;
 cc.clearRect(0,0,1054,1492);
 const progress=allPublished/49;
 if(progress===1){cc.save();cc.fillStyle=gradient(cc,527,820,650,'#e6b9644b','#dab35d00');cc.fillRect(0,0,1054,1492);cc.restore()}
 for(let i=6;i>=0;i--){
  const q=layouts[i],s=state[i],w=worlds[i],terrain=terrains[i],cliff=cliffs[i],depth=28+i*4.4,selected=i===current,complete=w.items.every(item=>item.published);
  const movingRelief=Math.abs(s.target-s.turn)>.02||(coneDrag?.i===i&&coneDrag.moved);
  softwareRelief?.prepare(i,s.turn,w,movingRelief);
  const key=[s.turn,selected,s.idx,terrain.naturalWidth,cliff.naturalWidth,softwareRelief?.version(i)||0,movingRelief,scale].join(':');
  let cached=flatCache[i];
  if(cached?.key===key){coneContext.drawImage(cached.canvas,cached.left,cached.top,cached.width,cached.height);continue}
  const left=Math.max(0,Math.floor(q.x-q.rx-72)),top=Math.max(0,Math.floor(q.y-q.ry-q.rx*.225-40)),width=Math.min(1054-left,Math.ceil(q.rx*2+144)),height=Math.min(1492-top,Math.ceil(q.y+q.ry+depth+62-top));
  const layer=cached?.canvas||document.createElement('canvas'),pw=Math.ceil(width*scale),ph=Math.ceil(height*scale);
  if(layer.width!==pw||layer.height!==ph){layer.width=pw;layer.height=ph}
  const cc=layer.getContext('2d');cc.setTransform(pw/width,0,0,ph/height,-left*pw/width,-top*ph/height);cc.clearRect(left,top,width,height);
  // Individual irregular sloping rock faces. Texture stays keyed to local longitude while the world rotates.
  for(let k=0;k<110;k++){
   const a=k/110*Math.PI,b=(k+1)/110*Math.PI,m=(a+b)/2,la=a-s.turn,lb=b-s.turn,ra=coastR(la,i),rb=coastR(lb,i),da=depth*(.72+.25*Math.sin(a)+.11*Math.sin(la*17+i)),db=depth*(.72+.25*Math.sin(b)+.11*Math.sin(lb*17+i));
   const x0=q.x+q.rx*ra*Math.cos(a),x1=q.x+q.rx*rb*Math.cos(b),y0=q.y+q.ry*ra*Math.sin(a),y1=q.y+q.ry*rb*Math.sin(b);
   const bx0=q.x+q.rx*(ra-.055)*Math.cos(a),bx1=q.x+q.rx*(rb-.055)*Math.cos(b),by0=y0+da,by1=y1+db;
   cc.save();cc.beginPath();cc.moveTo(x0,y0);cc.lineTo(x1,y1);cc.lineTo(bx1,by1);cc.lineTo(bx0,by0);cc.closePath();cc.clip();
   const j=normal(Math.floor((m-s.turn)/STEP)),published=w.items[j]?.published,light=.55+.35*Math.sin(m),x=Math.min(x0,x1,bx0,bx1),yy=Math.min(y0,y1),width=Math.max(x0,x1,bx0,bx1)-x+1,hh=Math.max(by0,by1)-yy+1;
   cc.fillStyle=['#7b9fb4','#333e3e','#515554','#314e49','#647f94','#765b3b','#403634'][i];cc.fillRect(x,yy,width,hh);
   if(cliff.complete&&cliff.naturalWidth){const sw=cliff.naturalWidth,u=((m-s.turn)%TAU+TAU)%TAU/TAU;cc.drawImage(cliff,Math.floor(u*(sw-15)),0,15,cliff.naturalHeight,x,yy,width+1,hh)}
   const g=cc.createLinearGradient(0,yy,0,yy+hh);g.addColorStop(0,'rgba(9,18,27,'+(.14*(1-light))+')');g.addColorStop(1,'#07101b94');cc.fillStyle=g;cc.fillRect(x,yy,width,hh);
   if(published){const f=((m-s.turn)%STEP+STEP)%STEP/STEP;cc.fillStyle='rgba(200,158,91,'+(.12+.18*Math.sin(f*Math.PI))+')';cc.fillRect(x,yy,width,hh)}else{cc.fillStyle='rgba(3,10,19,.60)';cc.fillRect(x,yy,width,hh)}cc.restore();
  }
  cc.save();surfacePath(cc,q,i,s.turn);cc.clip();cc.translate(q.x,q.y);cc.scale(1,q.ry/q.rx);cc.rotate(s.turn);cc.fillStyle='#153943';cc.fillRect(-q.rx*1.04,-q.rx*1.04,q.rx*2.08,q.rx*2.08);
  if(terrain.complete&&terrain.naturalWidth)cc.drawImage(terrain,-q.rx*1.012,-q.rx*1.012,q.rx*2.024,q.rx*2.024);cc.restore();
  // Darken unpublished sectors even when WebGL is unavailable; retain the terrain beneath.
  for(let j=0;j<7;j++){if(w.items[j].published)continue;const a=s.turn+j*STEP;cc.save();band(cc,q,a,a+STEP,0);cc.clip();cc.fillStyle='rgba(3,10,19,.60)';cc.fillRect(q.x-q.rx,q.y-q.ry,q.rx*2,q.ry*2);cc.restore()}
  // The software projected relief already illuminates land, not angular wedges of ocean.
  const raised=softwareRelief?.draw(cc,i,s.turn,w,selected,movingRelief)===true;
  if(!raised&&w.items.some(b=>b.published)){
   for(let j=0;j<7;j++){if(!w.items[j].published)continue;const a=s.turn+(j+.5)*STEP,x=q.x+q.rx*.59*Math.cos(a),y=q.y+q.ry*.59*Math.sin(a);cc.save();surfacePath(cc,q,i,s.turn);cc.clip();cc.globalCompositeOperation='screen';cc.fillStyle=gradient(cc,x,y,q.rx*.27,'#deaa5449','#d0a35600');cc.fillRect(x-q.rx/2,y-q.ry,q.rx,q.ry*2);cc.restore()}
  }
  if(i===0&&!raised){cc.save();surfacePath(cc,q,i,s.turn);cc.strokeStyle='#526c7c';cc.lineWidth=7;cc.stroke();cc.restore()}
  if(!raised){for(let j=0;j<7;j++){const a=s.turn+j*STEP;cc.beginPath();cc.moveTo(q.x,q.y);cc.lineTo(q.x+q.rx*Math.cos(a),q.y+q.ry*Math.sin(a));cc.strokeStyle='#050e19cc';cc.lineWidth=2.7;cc.stroke()}}
  // Thin edge light from the atmosphere, not a metal outline.
  if(i!==0){cc.save();surfacePath(cc,q,i,s.turn);cc.lineWidth=1.2;cc.strokeStyle='#c6e5e11c';cc.stroke();cc.restore()}
  if(complete){cc.save();surfacePath(cc,q,i,s.turn);cc.strokeStyle='#eed19a';cc.lineWidth=5;cc.shadowColor='#efbd6a';cc.shadowBlur=20;cc.stroke();cc.restore()}
  flatCache[i]={key,canvas:layer,left,top,width,height};coneContext.drawImage(layer,left,top,width,height);
 }
 softwareRelief?.pump();
}
// Keep original covers on the same rotating 3D sectors. Canvas handles the precise touch hit layer.
function drawReliefOverlays(){
 cc.clearRect(0,0,1054,1492);
 if(allPublished===49){
  cc.save();cc.globalAlpha=.6;cc.fillStyle=gradient(cc,527,900,570,'#ffcb6850','#e6bf6800');cc.fillRect(0,0,1054,1492);cc.restore();
 }
 for(let i=6;i>=0;i--){
  const q=layouts[i],s=state[i],w=worlds[i],depth=32+i*4.5;
  if(w.items.every(b=>b.published)){cc.save();surfacePath(cc,q,i,s.turn);cc.strokeStyle='#eed19a';cc.lineWidth=5;cc.shadowColor='#efbd6a';cc.shadowBlur=20;cc.stroke();cc.restore()}
 }
}
function updateCamera(){
 const q=layouts[current],z=Math.max(1.32,Math.min(2.82,528/q.rx)),art=by('atlas-art');
 art.style.setProperty('--camera-scale',z);art.style.setProperty('--camera-x',((527-q.x)*z/1054*100)+'%');art.style.setProperty('--camera-y',((710-q.y)*z/1492*100)+'%');
}
function drawWeather(time=0){
 if(!wc||!poster.hidden)return;
 wc.clearRect(0,0,1054,1492);if(reduced.matches||illustrated)return;
 for(const i of [1,3,4,6]){
  const q=layouts[i],im=weather[i],s=state[i],w=worlds[i];if(!im?.complete||!im.naturalWidth||!w.items.some(b=>b.published))continue;
  wc.save();wc.beginPath();wc.ellipse(q.x,q.y,q.rx,q.ry,0,0,Math.PI);wc.lineTo(q.x+q.rx,q.y);wc.closePath();wc.clip();
  wc.beginPath();for(let j=0;j<7;j++){if(!w.items[j].published)continue;const a=s.turn+j*STEP;wc.moveTo(q.x,q.y);wc.ellipse(q.x,q.y,q.rx,q.ry,0,a,a+STEP);wc.closePath()}wc.clip();
  wc.translate(q.x,q.y);wc.scale(1,q.ry/q.rx);wc.rotate(s.turn);wc.globalCompositeOperation='screen';wc.globalAlpha=i===6?.45+.20*Math.sin(time*.72):i===1?.36+.16*Math.sin(time*.53):.23+.07*Math.sin(time*.41+i);
  const dx=i===1?Math.sin(time*.20)*q.rx*.016:0;wc.drawImage(im,-q.rx+dx,-q.rx,q.rx*2,q.rx*2);wc.restore();
 }
}
function initialPose(){
 if(current!==1)return false; // The first-paint image depicts only Noderra selected.
 // This small first-paint image was rendered from the current real world geometry
 // and release masks. Never show stale lights if the catalogue changes.
 if(allPublished!==10||!worlds[1].items.every(b=>b.published)||!worlds[2].items.every((b,j)=>b.published===(j<3)))return false;
 return state.every((s,i)=>{const a=initialTurn(i),d=s.target-a,e=s.turn-a;return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.002&&Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<.002});
}
function drawInitialOverlays(){
 const key=current+':'+state[current].idx;
 if(key===overlayKey)return;overlayKey=key;initialOverlay.replaceChildren();
 for(let i=6;i>=0;i--){
  const q=layouts[i],s=state[i],w=worlds[i];
  if(w.items.every(b=>b.published)){
   const rim=document.createElement('span');rim.className='initial-rim';
   Object.assign(rim.style,{left:(q.x-q.rx)/1054*100+'%',top:(q.y-q.ry)/1492*100+'%',width:q.rx*2/1054*100+'%',height:q.ry*2/1492*100+'%'});initialOverlay.append(rim)
  }
 }
}
let lastPoster=null;
function drawCone(){
 if(!engineStarted&&(!initialPose()||poster.dataset.failed))startEngine();
 const rendered=relief?.draw(worlds,state,current,reduced.matches?0:performance.now()/1000)===true;
 viewport.classList.toggle('relief-ready',rendered);
 viewport.dataset.renderMode=rendered?'webgl':flatMode?(softwareRelief&&!softwareRelief.failed?'software-worker':'canvas'):engineStarted?'loading':'poster';
 const showPoster=!rendered&&initialPose()&&!poster.dataset.failed;
 poster.hidden=!showPoster;initialOverlay.hidden=!showPoster;
 if(showPoster){
  if(lastPoster!==true)cc?.clearRect(0,0,1054,1492);
  drawInitialOverlays();
 }else if(rendered)drawReliefOverlays();else drawFlatCone();
 lastPoster=showPoster;
 updateConeMarkers();drawWeather(typeof performance!=='undefined'?performance.now()/1000:0);
}
function draw(){
 frame=0;if(!visible())return;let moving=false;
 for(const s of state){const difference=s.target-s.turn;if(Math.abs(difference)<.004||reduced.matches)s.turn=s.target;else{s.turn+=difference*.23;moving=true}}
 if(coneVisible){if(illustrated){drawAtlas();updateConeMarkers()}else drawCone()}if(ringVisible)drawRing();if(moving&&(coneVisible||ringVisible))requestDraw();
}
// One renderer-independent selection marker: the same atlas coordinates drive
// the poster, software canvas and WebGL relief. Gold completion stays separate.
const selection=by('world-selection'),selectionName=by('world-selection-name');
let selectionIndex=-1,selectionPulse=null,recenterFrame=0;
function syncWorldSelection(animate=false){
 const q=layouts[current],changed=current!==selectionIndex;
 selection.style.setProperty('--selection-x',q.x/1054*100+'%');
 selection.style.setProperty('--selection-y',q.y/1492*100+'%');
 selection.style.setProperty('--selection-w',q.rx*2/1054*100+'%');
 selection.style.setProperty('--selection-h',q.ry*2/1492*100+'%');
 selection.dataset.world=worlds[current].short;
 selection.classList.toggle('completed',worlds[current].items.every(b=>b.published));
 selectionName.textContent=worlds[current].short;
 selectionIndex=current;
 if(changed&&animate&&!reduced.matches&&selection.animate){
  selectionPulse?.cancel();
  selectionPulse=selection.animate([{opacity:.55},{opacity:1},{opacity:.83},{opacity:1}],{duration:760,easing:'ease-out'});
 }
}
function revealWorldSelection(){
 if(!matchMedia('(max-width: 900px)').matches||focused)return;
 cancelAnimationFrame(recenterFrame);
 recenterFrame=requestAnimationFrame(()=>{
  const r=selection.getBoundingClientRect();
  const top=Math.max(0,window.visualViewport?.offsetTop||0),bottom=top+(window.visualViewport?.height||window.innerHeight);
  if(r.top<top+12||r.bottom>bottom-24){
   selection.scrollIntoView({block:'center',inline:'nearest',behavior:reduced.matches?'instant':'smooth'});
  }
 });
}
function selectWorld(i,reveal=false){
 if(i<0||i>6)return;
 current=i;if(engineStarted||i!==1)loadTerrain(i);updateCamera();if(focused)resizeAtlas();render();requestDraw();
 if(reveal)revealWorldSelection();
}
function pick(idx,direction=0){
 startEngine();const s=state[current];idx=normal(idx);let target=Math.PI/2-bearing(current,idx);target+=Math.round((s.target-target)/TAU)*TAU;
 if(direction>0&&target-s.target>=-.001)target-=TAU;if(direction<0&&target-s.target<=.001)target+=TAU;
 s.idx=idx;s.target=target;render();requestDraw();
}
function step(n){pick(state[current].idx+n,n)}
function render(){
 syncWorldSelection(selectionIndex!==-1);
 const w=worlds[current],i=state[current].idx,b=w.items[i],count=w.items.filter(x=>x.published).length;
 by('world-number').textContent=current===0?'THE FINAL CYCLE':'VOLUMES '+roman(w.items[0].volume)+'–'+roman(w.items[6].volume);by('world-title').textContent=w.name;by('terra-actions').hidden=current!==0;by('noderra-actions').hidden=current!==1;
 by('world-count').textContent=count+' of 7 published';by('world-geography').textContent=geography[current];
 by('progress-label').textContent=(allPublished+1)+' / 50 volumes published';
 by('progress-fill').style.width=(allPublished+1)/50*100+'%';
 by('continent-title').textContent=b.title;by('volume-label').textContent='Volume '+roman(b.volume);
 const cover=by('cover'),placeholder=by('cover-placeholder'),link=by('book-link'),status=by('volume-status');
 status.textContent=b.published?'PUBLISHED':'COMING SOON';status.classList.toggle('pending',!b.published);by('cover-frame').classList.toggle('released',b.published);
 const readLink=by('read-link');
 readLink.hidden=!(b.published&&b.preview);link.hidden=!b.published;
 if(b.cover){cover.src=coverThumb(b);cover.onerror=()=>{if(cover.getAttribute('src')!==b.cover)cover.src=b.cover};cover.alt=b.title+' — original cover';cover.style.display='block';placeholder.hidden=true}else{cover.removeAttribute('src');cover.alt='';cover.style.display='none';placeholder.hidden=true}
 by('cover-frame').setAttribute('aria-label',b.preview?'Read '+b.title:b.published?'View '+b.title+' on Amazon':'Unpublished volume');by('cover-frame').disabled=!b.published;by('cover-frame').style.display=b.cover?'':'none';by('cover-frame').parentElement.style.gridTemplateColumns=b.cover?'':'minmax(0,1fr)';
 if(b.published){readLink.style.display=b.preview?'inline-flex':'none';link.style.display='inline-flex';link.href=b.url;link.setAttribute('aria-label','Buy '+b.title+' on Amazon');by('coming-note').textContent=''}else{readLink.style.display='none';link.style.display='none';link.removeAttribute('href');by('coming-note').textContent=''}
 by('canon-note').textContent=current===0?'Terra crowns the atlas and closes the main cycle (XLIV–L).':'';
 updateConeMarkers();
 [...by('worlds').querySelectorAll('button')].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===current)));
 const worldRail=by('worlds'), activeWorld=worldRail.querySelector('button[aria-pressed="true"]');
 if(activeWorld&&worldRail.scrollWidth>worldRail.clientWidth+1){
  const railBounds=worldRail.getBoundingClientRect(),tabBounds=activeWorld.getBoundingClientRect();
  if(tabBounds.left<railBounds.left+3||tabBounds.right>railBounds.right-3){
   worldRail.scrollLeft+=tabBounds.left-railBounds.left-(railBounds.width-tabBounds.width)/2;
  }
 }
 const followFocus=pieces.contains(document.activeElement);
 hoverSector(-1);
 pieces.classList.toggle('terra',current===0);
 scene.closest('.reader').classList.toggle('mixed-volumes',count>0&&count<w.items.length);
 w.items.forEach((item,j)=>{
  const el=names[j],active=j===i;
  el.className='continent-name'+(item.published?'':' upcoming');
  el.textContent=item.title;
  el.setAttribute('aria-pressed',String(active));
  el.setAttribute('aria-disabled',String(active&&!item.preview));
  const action=active&&item.preview?'Read ':'';
  el.setAttribute('aria-label',action+item.title+', '+(item.published?'published':'coming soon'));
 });
 updateRingCovers();positionNames();
 if(followFocus)names[i].focus({preventScroll:true});
}
worlds.forEach((w,i)=>{const b=by('worlds').querySelectorAll('button')[i]||document.createElement('button');b.type='button';b.textContent=w.short;b.style.setProperty('--world-y',layouts[i].label+'%');b.classList.toggle('has-published',w.items.some(item=>item.published));b.addEventListener('click',()=>selectWorld(i,true));if(!b.parentNode)by('worlds').append(b)});
by('atlas-art').addEventListener('click',e=>{
 if(!illustrated)return;
 const rect=by('atlas-art').getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*1054,y=(e.clientY-rect.top)/rect.height*1492;
 let candidate=-1,best=Infinity;
 layouts.forEach((q,i)=>{const dx=(x-q.x)/q.rx;if(Math.abs(dx)>1.05)return;const edge=q.ry*Math.sqrt(Math.max(0,1-dx*dx)),front=q.y+edge;const score=Math.abs(y-front);if(y>=q.y-edge&&y<=front+42&&score<best){best=score;candidate=i}});
 if(candidate>=0)selectWorld(candidate);
});
window.addEventListener('latitude:select-volume',event=>{
 const slot=event.detail?.slot;if(!Number.isInteger(slot)||slot<1||slot>50)return;
 if(slot===1){openIntro(by('full-collection')?.querySelector('summary'));return}
 const world=worlds.findIndex(w=>w.items.some(b=>b.volume===slot));if(world<0)return;
 selectWorld(world);pick(worlds[world].items.findIndex(b=>b.volume===slot));by('continent-title').scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
});
function openIntro(trigger){
 readerTrigger=trigger;
 if(window.parent!==window)window.parent.postMessage({type:'v6:latitude:read',slug:'latitude-91-inside-or-outside'},location.origin);
 else location.href='/?read=latitude-91-inside-or-outside&skiptrailer=1#library-world';
}
by('volume-i-cover').addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();openIntro(e.currentTarget)});
let trailerTrigger=null;
for(const world of ['terra','noderra'])by(world+'-watch').addEventListener('click',e=>{if(window.parent===window||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();trailerTrigger=e.currentTarget;window.parent.postMessage({type:'v6:latitude:'+world},location.origin)});
by('mode-btn').addEventListener('click',()=>{illustrated=!illustrated;if(illustrated){resizeAtlas();ac??=atlas.getContext('2d');atlas.width=cone.width;atlas.height=cone.height;ac.setTransform(atlas.width/1054,0,0,atlas.height/1492,0,0)}by('atlas-viewport').classList.toggle('illustrated',illustrated);by('mode-btn').textContent=illustrated?'Interactive carousel':'Original sketch';by('mode-btn').setAttribute('aria-pressed',String(illustrated));by('atlas-hint').textContent=illustrated?'Earlier illustrative concept':'Drag a world to rotate';requestDraw()});
function conePoint(e){const r=cone.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*1054,y:(e.clientY-r.top)/r.height*1492}}
function hitWorld(p){
 for(let i=0;i<7;i++){const q=layouts[i],dx=(p.x-q.x)/q.rx;if(Math.abs(dx)>1)continue;const edge=q.ry*Math.sqrt(Math.max(0,1-dx*dx)),depth=32+i*4.5;if(p.y>=q.y-edge&&p.y<=q.y+edge+depth+5)return i}
 return -1;
}
cone.addEventListener('pointerdown',e=>{const p=conePoint(e),i=focused?current:hitWorld(p);if(i<0)return;coneDrag={i,x:p.x,y:p.y,base:state[i].turn,moved:false};cone.setPointerCapture?.(e.pointerId)});
cone.addEventListener('pointermove',e=>{
 if(!coneDrag)return;const d=coneDrag,p=conePoint(e),dx=p.x-d.x,dy=p.y-d.y;
 if(!d.moved){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){coneDrag=null;return}if(Math.abs(dx)<9)return;d.moved=true;selectWorld(d.i);cone.classList.add('dragging')}
 state[d.i].target=d.base+dx/Math.max(165,layouts[d.i].rx)*Math.PI;requestDraw();
});
function endCone(e,cancel=false){
 if(!coneDrag)return;const d=coneDrag;coneDrag=null;cone.classList.remove('dragging');
 if(d.moved){current=d.i;const s=state[d.i];pick(facing(current,Math.PI/2-s.target));return}
 if(cancel)return;const marker=markerAtPoint(markerLayer.querySelectorAll('.cone-cover'),e);if(marker){selectWorld(Number(marker.dataset.worldIndex));pick(Number(marker.dataset.continentIndex));readCurrent(by('read-link'));return}selectWorld(d.i);const p=conePoint(e),q=layouts[d.i],angle=Math.atan2(Math.max(-1,Math.min(1,(p.y-q.y)/q.ry)),(p.x-q.x)/q.rx);pick(facing(current,angle-state[d.i].turn));
}
cone.addEventListener('pointerup',e=>endCone(e));cone.addEventListener('pointercancel',e=>endCone(e,true));
by('focus-btn').addEventListener('click',()=>{focused=!focused;updateCamera();resizeAtlas();by('atlas-viewport').classList.toggle('focused',focused);by('focus-btn').textContent=focused?'Return to atlas':'Explore world';by('atlas-hint').textContent=focused?'Drag to explore the continent':'Drag the worlds to rotate';by('focus-btn').setAttribute('aria-pressed',String(focused));requestDraw()});
by('prev').addEventListener('click',()=>step(-1));by('next').addEventListener('click',()=>step(1));
function ringCoords(e){
 const r=ring.getBoundingClientRect();
 return {x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*292/r.height};
}
function hitSector(p){
 const x=(p.x-cx)/rx,y=(p.y-cy)/ry;
 if(x*x+y*y>1.08)return -1;
 return facing(current,Math.atan2(y,x)-state[current].turn);
}
scene.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('.ring-cover'))return;
 ignoreClick=false;hoverSector(-1);
 const p=ringCoords(e),button=e.target.closest('.continent-name');
 drag={...p,base:state[current].turn,moved:false,button,id:e.pointerId};
 e.target.setPointerCapture?.(e.pointerId);
});
scene.addEventListener('pointermove',e=>{
 if(!e.isPrimary)return;
 const p=ringCoords(e);
 if(!drag){
  if(e.pointerType==='mouse'){
   const button=e.target.closest('.continent-name');
   hoverSector(button?names.indexOf(button):hitSector(p));
  }
  return;
 }
 if(drag.id!==e.pointerId)return;
 const dx=p.x-drag.x,dy=p.y-drag.y;
 if(!drag.moved&&(Math.abs(dx)<9||Math.abs(dy)>Math.abs(dx))){
  if(Math.abs(dy)>12){drag=null;ignoreClick=true}
  return;
 }
 ignoreClick=drag.moved=true;
 ring.classList.add('dragging');
 state[current].target=drag.base+dx/rx*Math.PI;requestDraw();
});
function finishDrag(e,cancel=false){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,s=state[current];drag=null;
 ring.classList.remove('dragging');
 if(d.moved){pick(facing(current,Math.PI/2-s.target));return}
 if(cancel||d.button)return;
 const marker=markerAtPoint(ringBooks.querySelectorAll('.ring-cover'),e);if(marker){pick(Number(marker.dataset.continentIndex));readCurrent(by('read-link'));return}
 const hit=hitSector(ringCoords(e));
 if(hit>=0&&hit!==s.idx)pick(hit);
}
scene.addEventListener('pointerleave',()=>hoverSector(-1));
scene.addEventListener('pointerup',e=>finishDrag(e));
scene.addEventListener('pointercancel',e=>finishDrag(e,true));
scene.addEventListener('lostpointercapture',e=>finishDrag(e,true));
document.addEventListener('keydown',e=>{if(e.target.closest?.('dialog'))return;if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}if(e.key==='ArrowRight'){e.preventDefault();step(1)}});
function readCurrent(trigger){
 const b=worlds[current].items[state[current].idx];if(!b.published||!embeddedActive)return;
 if(!b.preview){if(b.url)window.open(b.url,'_blank','noopener,noreferrer');return;}
 readerTrigger=trigger;
 if(window.parent!==window)window.parent.postMessage({type:'v6:latitude:read',slug:b.slug},window.location.origin);
 else window.location.href='/?read='+encodeURIComponent(b.slug)+'&skiptrailer=1#library-world';
}
for(const id of ['read-link','cover-frame'])by(id).addEventListener('click',()=>readCurrent(by(id)));
// Messages are accepted only from the same-origin V6 host, never from another window.
window.addEventListener('message',e=>{
 if(e.origin!==window.location.origin||e.source!==window.parent||!e.data||typeof e.data!=='object')return;
 if(e.data.type==='v6:latitude:active'){
  embeddedActive=e.data.active===true;
  if(embeddedActive){relief?.resume();requestDraw()}else{drag=null;coneDrag=null;ring.classList.remove('dragging');cone.classList.remove('dragging');if(frame){cancelAnimationFrame(frame);frame=0}}
 }else if(e.data.type==='v6:latitude:reader-closed'){readerTrigger?.focus?.({preventScroll:true})}
 else if(e.data.type==='v6:latitude:terra-closed'){(trailerTrigger||by('terra-watch'))?.focus({preventScroll:true});trailerTrigger=null}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&window.parent!==window){e.preventDefault();window.parent.postMessage({type:'v6:latitude:back'},window.location.origin)}});
poster.addEventListener('error',()=>{poster.dataset.failed='true';requestDraw()});
ringPoster.addEventListener('error',()=>{ringPoster.dataset.failed='true';requestDraw()});
if(poster.complete&&!poster.naturalWidth)poster.dataset.failed='true';
if(ringPoster.complete&&!ringPoster.naturalWidth)ringPoster.dataset.failed='true';
selectWorld(1);
resizeAtlas();
singleRimLabel.addEventListener('change',()=>{updateConeMarkers();positionNames();requestDraw()});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{resizeAtlas();updateConeMarkers();requestDraw()}).observe(viewport);
else window.addEventListener('resize',resizeAtlas,{passive:true});
if(typeof IntersectionObserver==='function'){
 const io=new IntersectionObserver(entries=>{
  for(const e of entries){if(e.target===viewport)coneVisible=e.isIntersecting;else if(e.target===ring)ringVisible=e.isIntersecting}
  if(ringVisible&&(engineStarted||current!==1||!initialPose()))loadTerrain(current);if(coneVisible){relief?.resume();softwareRelief?.pump()}requestDraw();
 },{rootMargin:'80px'});
 io.observe(viewport);io.observe(ring);
}
reduced.addEventListener?.('change',()=>requestDraw());
document.addEventListener('visibilitychange',()=>{
 if(visible()){relief?.resume();requestDraw()}else if(frame){cancelAnimationFrame(frame);frame=0}
});
// The exact first view is already rendered. A user's first navigation, focus,
 // pointer or keyboard action warms the 3D engine without blocking the controls.
 for(const id of ['atlas-viewport','worlds','ring','pieces','full-collection','prev','next','focus-btn']){
  const target=by(id);if(!target)continue;
  target.addEventListener('pointerdown',startEngine,{passive:true});
  target.addEventListener('keydown',startEngine);
 }
 document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')startEngine()});
 // Initial atmospheric detail is included in the exact pre-rendered atlas.
 // The interactive weather renderer is initialized by startEngine().
// The ocean/volcano animation is independent of navigation and never runs offscreen.
window.setInterval(()=>{
 if(engineStarted&&visible()&&coneVisible&&!reduced.matches&&!illustrated&&!frame&&relief?.ready&&!relief.software){
  const t=performance.now()/1000;relief.draw(worlds,state,current,t);drawWeather(t)
 }
},200);

})();
