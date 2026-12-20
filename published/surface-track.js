/* Plane registration follows measured points in the source cinema frames.
   Coordinates are native-frame percentages; a homography maps the whole plane. */
window.SurfaceTrack=(()=>{
 function project(el,quad,box){
  const [a,b,c,d]=quad.map(([x,y])=>[x*box.clientWidth,y*box.clientHeight]);
  const dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0];
  const dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1],det=dx1*dy2-dx2*dy1;
  let g=0,h=0;if(Math.abs(det)>1e-6){g=(dx3*dy2-dx2*dy3)/det;h=(dx1*dy3-dx3*dy1)/det}
  const w=el.offsetWidth||1,H=el.offsetHeight||1;
  const ax=b[0]-a[0]+g*b[0],ay=b[1]-a[1]+g*b[1],bx=d[0]-a[0]+h*d[0],by=d[1]-a[1]+h*d[1];
  el.style.transform='matrix3d('+[ax/w,ay/w,0,g/w,bx/H,by/H,0,h/H,0,0,1,0,a[0],a[1],0,1].join(',')+')';
 }
 function interpolate(frames,t,w,h){
  let a=frames[0],b=frames.at(-1);
  for(let i=1;i<frames.length;i++)if(t<=frames[i][0]){a=frames[i-1];b=frames[i];break}
  const k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]||1)));
  const pts=[];for(let i=1;i<9;i+=2)pts.push([(a[i]+(b[i]-a[i])*k)/w,(a[i+1]+(b[i+1]-a[i+1])*k)/h]);return pts;
 }
 // Native-frame measurements taken at quarter-second intervals. The
 // front face narrows rapidly from 3.25s; the gold edge is not part of the
 // printing area. The last visible sliver is clipped before the verso.
 const bookFrames=[
 [0,79,13,240,12,241,249,79,252],
 [.5,79,13,241,12,241,249,79,252],
 [1,79,13,240,9,242,249,79,252],
 [1.25,79,13,241,5,243,250,79,252],
 [1.5,79,13,241,2,243,249,79,252],
 [1.75,79,13,240,-2,242,248,79,252],
 [2,79,13,237,-6,239,247,79,252],
 [2.25,79,13,231,-10,233,245,79,252],
 [2.5,79,13,224,-13,227,244,79,252],
 [2.75,79,13,214,-20,217,243,79,252],
 [3,79,13,203,-25,205,240,79,252],
 [3.25,79,13,188,-31,190,237,79,252],
 [3.5,78,13,169,-37,171,234,78,252],
 [3.75,77,13,149,-42,152,232,77,252],
 [4,76,13,124,-47,128,228,76,252],
 [4.25,74,13,102,-49,106,225,74,252],
 [4.5,72,13,80,-50,83,225,72,252],
 [4.65,72,13,74,-50,75,225,72,252]
 ];
 function book(el,box,t){
   el.style.visibility=t>=4.65?'hidden':'visible';if(t>=4.65)return;
   const [a,b,c,d]=interpolate(bookFrames,t,306,297);
   const inner=(u,v)=>[0,1].map(k=>(1-v)*((1-u)*a[k]+u*b[k])+v*((1-u)*d[k]+u*c[k]));
   project(el,[inner(.027,.025),inner(.973,.025),inner(.973,.975),inner(.027,.975)],box);
 }
 // The first two printed leaves exist before playback starts. Their ink
 // is registered over the original cream paper, not pasted in afterwards.
 // The moving hardcover and blue ribbon occlude the right page; the reverse
 // of the cover exposes the left page as it unfolds.
 function leaves(box,mount=box){
  const layer=document.createElement('div');layer.className='opening-ink';layer.setAttribute('aria-hidden','true');
  const left=document.createElement('div'),right=document.createElement('div');
  left.className='opening-ink-left';right.className='opening-ink-right';
  layer.append(left,right);mount.append(layer);
  const clipFrames=[
   [0,245,245],[2,244,244],[2.25,237,240],[2.5,230,232],[2.75,220,223],
   [3,211,213],[3.25,197,200],[3.5,181,183],[3.75,160,163],
   [4,138,141],[4.25,115,117],[4.5,96,98],[4.65,85,91],
   [5,83,95],[5.5,79,91],[6.125,79,91]
  ];
  const backFrames=[
   [4.67,73,-46,76,15,76,257,73,226],
   [4.85,52,-43,75,15,75,257,51,229],
   [5,34,-39,74,15,74,257,33,236],
   [5.25,8,-27,73,16,73,258,8,244],
   [5.5,-25,-14,73,17,73,258,-25,251],
   [5.75,-58,-4,73,17,73,258,-58,256],
   [6,-83,0,73,17,73,258,-83,259],
   [6.125,-90,1,73,17,73,258,-90,259]
  ];
  function edge(t){
   let i=1;while(i<clipFrames.length-1&&t>clipFrames[i][0])i++;
   const a=clipFrames[i-1],b=clipFrames[i],k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
   return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  }
  function show(t,ready=true){
   layer.style.visibility=ready?'visible':'hidden';
   if(!ready)return;
   const clamp=x=>Math.max(0,Math.min(100,x)),[a,b]=edge(t);
   right.style.visibility=t>=2.12?'visible':'hidden';
   const A=clamp((a-73)/167*100),B=clamp((b-73)/167*100);
   right.style.clipPath='polygon('+A+'% 0,100% 0,100% 100%,'+B+'% 100%)';
   left.style.visibility=t>=4.67?'visible':'hidden';
   if(t>=4.67)project(left,interpolate(backFrames,t,306,297),box);
  }
  function set(a,b){left.replaceChildren(a);right.replaceChildren(b)}
  show(0,false);
  return {set,show,layer};
 }
 function follow(video,cb){
  let generation=0;
  const start=()=>{const id=++generation;const tick=()=>{if(id!==generation||video.paused||video.ended)return;cb(video.currentTime);if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(tick);else requestAnimationFrame(tick)};tick()};
  video.addEventListener('playing',start);video.addEventListener('pause',()=>{++generation});video.addEventListener('timeupdate',()=>cb(video.currentTime));return start;
 }
 return {project,interpolate,book,follow,leaves};
})();
