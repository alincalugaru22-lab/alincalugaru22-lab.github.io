(()=>{"use strict";const supported=new Set(["en","fr","ro","de","es","it","pt","nl","pl","sv","da","no","fi","ja","zh"]),lang=(navigator.languages?.length?navigator.languages:[navigator.language||"en"]).map(v=>v.toLowerCase().split("-")[0]).map(v=>"nb"===v||"nn"===v?"no":v).find(v=>supported.has(v))||"en";let dictionary={};function t(text){if(dictionary[text])return dictionary[text];let m=text.match(/^(Chapter One|Opening excerpt) — (Free preview|Free)$/);return m?t(m[1])+" — "+t("Free preview"):(m=text.match(/^(\d+) illustrated pages$/),m?m[1]+" "+t("Illustrations"):text)}window.V6I18n={lang:lang,t:t},"en"!==lang&&fetch("./locales/interface.json?v=polish27f").then(r=>{if(!r.ok)throw Error("Translations unavailable");return r.json()}).then(data=>{dictionary=data[lang]||{},document.documentElement.dataset.interfaceLanguage=lang,document.querySelectorAll("option:not([value])").forEach(el=>el.value=el.textContent);const exclude="script,style,noscript,textarea,#ir-accessible,#ir-title,#sr-sheet .sr-copy,#sr-measure,.sr-ink,#published-book-title-link,#books-results .catalog-cover,#books-results .catalog-title,.spine div,.signature,.brand,.about-quote";function textNode(node){if(node.parentElement?.closest(exclude))return;const raw=node.textContent,trim=raw.trim(),translated=t(trim);translated!==trim&&(node.textContent=raw.replace(trim,translated),node.parentElement?.childElementCount===0&&(node.parentElement.lang=lang))}function apply(root){if(3===root.nodeType)return void textNode(root);if(1!==root.nodeType||root.closest(exclude))return;const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(;nodes.nextNode();)textNode(nodes.currentNode);for(const el of[root,...root.querySelectorAll("[aria-label],[title],[placeholder]")])for(const attr of["aria-label","title","placeholder"]){const raw=el.getAttribute(attr);raw&&t(raw)!==raw&&el.setAttribute(attr,t(raw))}}const navLabels=[["#library-step","Library"],[".step--about a","About the Author"],[".step--contact a","Contact"]];for(const[selector,key]of navLabels){const a=document.querySelector(selector);if(!a)continue;const box=a.querySelector(".lettering");box&&(box.textContent=t(key),box.style.fontFamily="Georgia,serif",box.style.fontSize="Library"===key?"6.5cqw":"4.2cqw",box.style.lineHeight="1.1",box.style.whiteSpace="normal"),a.setAttribute("aria-label",t(key))}const menu=[[".book-choice--universe","Literary Universe"],[".book-choice--published","Published Books"],[".book-choice--coming","Coming Soon"]];for(const[selector,key]of menu){const a=document.querySelector(selector);if(!a)continue;const spans=a.querySelectorAll(".book-title"),words=t(key).split(" "),mid=Math.max(1,Math.floor(words.length/2));spans.forEach((span,i)=>{span.style.fontFamily="Georgia,serif",span.style.fontSize="3.2cqw",span.style.whiteSpace="normal",span.textContent=2===spans.length?(0===i?words.slice(0,mid):words.slice(mid)).join(" "):t(key)})}document.querySelectorAll("#about .sheet__body p,#about .sheet__body h3,.papyrus-note,.book-motto,.letter .intro,.consent,.privacy").forEach(el=>el.lang="en"),apply(document.body);let pending=new Set,scheduled=!1;const observer=new MutationObserver(records=>{for(const r of records)if("characterData"===r.type)pending.add(r.target);else if("attributes"===r.type)pending.add(r.target);else for(const node of r.addedNodes)pending.add(node);scheduled||(scheduled=!0,queueMicrotask(()=>{scheduled=!1;const work=[...pending];pending.clear(),observer.disconnect();for(const node of work)node.isConnected&&apply(node);observe()}))});function observe(){observer.observe(document.body,{subtree:!0,childList:!0,characterData:!0,attributes:!0,attributeFilter:["aria-label","title","placeholder"]})}observe(),window.dispatchEvent(new Event("v6:language-ready"))}).catch(()=>{})})(),(()=>{const page=document.querySelector("#latitude-trailer-link"),video=document.querySelector("#latitude-trailer");if(!page||!video)return;const route="#latitude-91";function attachTrailer(){const source=video.querySelector("source[data-src]");source&&(source.src=source.dataset.src,delete source.dataset.src,video.controls=!0,video.load())}const playButton=document.createElement("button");playButton.type="button",playButton.className="latitude-load",playButton.textContent="Play trailer",playButton.addEventListener("click",()=>{attachTrailer(),video.play().catch(()=>{}),playButton.hidden=!0}),video.parentElement.append(playButton),video.addEventListener("playing",()=>{playButton.hidden=!0});const cc=document.querySelector("#latitude-cc"),getTrack=()=>video.textTracks[0],syncCC=()=>cc?.setAttribute("aria-pressed",String("showing"===getTrack()?.mode));cc?.addEventListener("click",()=>{const track=getTrack();track&&(track.mode="showing"===track.mode?"disabled":"showing"),syncCC()}),video.textTracks.addEventListener("change",syncCC),syncCC(),page.addEventListener("click",event=>{if(event.defaultPrevented||0!==event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();const play=()=>{attachTrailer(),playButton.hidden=!0,video.ended&&(video.currentTime=0),video.play().catch(()=>{})};"function"==typeof window.v6Navigate?window.v6Navigate(route,play):(location.hash=route,play())});window.addEventListener("hashchange",()=>{location.hash!==route&&video.pause()}),document.addEventListener("visibilitychange",()=>{document.hidden&&video.pause()}),window.addEventListener("pagehide",()=>video.pause())})(),window.SurfaceTrack=(()=>{function project(el,quad,box){const[a,b,c,d]=quad.map(([x,y])=>[x*box.clientWidth,y*box.clientHeight]),dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1],det=dx1*dy2-dx2*dy1;let g=0,h=0;Math.abs(det)>1e-6&&(g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det);const w=el.offsetWidth||1,H=el.offsetHeight||1,ax=b[0]-a[0]+g*b[0],ay=b[1]-a[1]+g*b[1],bx=d[0]-a[0]+h*d[0],by=d[1]-a[1]+h*d[1];el.style.transform="matrix3d("+[ax/w,ay/w,0,g/w,bx/H,by/H,0,h/H,0,0,1,0,a[0],a[1],0,1].join(",")+")"}function interpolate(frames,t,w,h){let a=frames[0],b=frames.at(-1);for(let i=1;i<frames.length;i++)if(t<=frames[i][0]){a=frames[i-1],b=frames[i];break}const k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]||1))),pts=[];for(let i=1;i<9;i+=2)pts.push([(a[i]+(b[i]-a[i])*k)/w,(a[i+1]+(b[i+1]-a[i+1])*k)/h]);return pts}const bookFrames=[[0,79,13,240,12,241,249,79,252],[.5,79,13,241,12,241,249,79,252],[1,79,13,240,9,242,249,79,252],[1.25,79,13,241,5,243,250,79,252],[1.5,79,13,241,2,243,249,79,252],[1.75,79,13,240,-2,242,248,79,252],[2,79,13,237,-6,239,247,79,252],[2.25,79,13,231,-10,233,245,79,252],[2.5,79,13,224,-13,227,244,79,252],[2.75,79,13,214,-20,217,243,79,252],[3,79,13,203,-25,205,240,79,252],[3.25,79,13,188,-31,190,237,79,252],[3.5,78,13,169,-37,171,234,78,252],[3.75,77,13,149,-42,152,232,77,252],[4,76,13,124,-47,128,228,76,252],[4.25,74,13,102,-49,106,225,74,252],[4.5,72,13,80,-50,83,225,72,252],[4.65,72,13,74,-50,75,225,72,252]];return{project:project,interpolate:interpolate,book:function(el,box,t){if(el.style.visibility=t>=4.65?"hidden":"visible",t>=4.65)return;const[a,b,c,d]=interpolate(bookFrames,t,306,297),inner=(u,v)=>[0,1].map(k=>(1-v)*((1-u)*a[k]+u*b[k])+v*((1-u)*d[k]+u*c[k]));project(el,[inner(.027,.025),inner(.973,.025),inner(.973,.975),inner(.027,.975)],box)},follow:function(video,cb){let generation=0;const start=()=>{const id=++generation,tick=()=>{id!==generation||video.paused||video.ended||(cb(video.currentTime),video.requestVideoFrameCallback?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick))};tick()};return video.addEventListener("playing",start),video.addEventListener("pause",()=>{++generation}),video.addEventListener("timeupdate",()=>cb(video.currentTime)),start},leaves:function(box,mount=box){const layer=document.createElement("div");layer.className="opening-ink",layer.setAttribute("aria-hidden","true");const left=document.createElement("div"),right=document.createElement("div");left.className="opening-ink-left",right.className="opening-ink-right",layer.append(left,right),mount.append(layer);const clipFrames=[[0,245,245],[2,244,244],[2.25,237,240],[2.5,230,232],[2.75,220,223],[3,211,213],[3.25,197,200],[3.5,181,183],[3.75,160,163],[4,138,141],[4.25,115,117],[4.5,96,98],[4.65,85,91],[5,83,95],[5.5,79,91],[6.125,79,91]],backFrames=[[4.67,73,-46,76,15,76,257,73,226],[4.85,52,-43,75,15,75,257,51,229],[5,34,-39,74,15,74,257,33,236],[5.25,8,-27,73,16,73,258,8,244],[5.5,-25,-14,73,17,73,258,-25,251],[5.75,-58,-4,73,17,73,258,-58,256],[6,-83,0,73,17,73,258,-83,259],[6.125,-90,1,73,17,73,258,-90,259]];function show(t,ready=!0){if(layer.style.visibility=ready?"visible":"hidden",!ready)return;const clamp=x=>Math.max(0,Math.min(100,x)),[a,b]=function(t){let i=1;for(;i<clipFrames.length-1&&t>clipFrames[i][0];)i++;const a=clipFrames[i-1],b=clipFrames[i],k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}(t);right.style.visibility=t>=2.12?"visible":"hidden";const A=clamp((a-73)/167*100),B=clamp((b-73)/167*100);right.style.clipPath="polygon("+A+"% 0,100% 0,100% 100%,"+B+"% 100%)",left.style.visibility=t>=4.67?"visible":"hidden",t>=4.67&&project(left,interpolate(backFrames,t,306,297),box)}return show(0,!1),{set:function(a,b){left.replaceChildren(a),right.replaceChildren(b)},show:show,layer:layer}}}})(),window.BookPaper=(()=>{const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));function parameters(state,r){const{w:w,h:h}=r,p=clamp(state.p,0,1),dx=2*w*p,dy=clamp(state.dy||0,.83*-h,.83*h),grip=clamp(state.grip??.86,0,1),gy=(grip-.5)*h,maxAngle=Math.atan2(w*(1-p)*.67,.5*h),angle=clamp(Math.atan2(-dy,Math.max(dx,1)),-maxAngle,maxAngle),nx=Math.cos(angle),ny=Math.sin(angle),spine=Math.abs(ny)*h*.5,mid=(w-.5*dx)*nx+(gy+.5*dy)*ny,centre=Math.max(spine,mid),limit=Math.max(2e-5,2*(centre-spine)/Math.PI),round=w*(.015+.195*Math.pow(Math.sin(Math.PI*p),.9)),radius=Math.min(round,limit);return{p:p,nx:nx,ny:ny,a:centre-Math.PI*radius/2,radius:radius,grip:grip}}function point(u,v,r,f,dir){const X=u*r.w,Y=(v-.5)*r.h,d=X*f.nx+Y*f.ny-f.a;let px=X,py=Y,z=0,nz=1,sn=0;if(d>0){const t=Math.min(Math.PI,d/f.radius);sn=Math.sin(t),nz=Math.cos(t);const along=-X*f.ny+Y*f.nx,across=d>Math.PI*f.radius?f.a-(d-Math.PI*f.radius):f.a+f.radius*sn;px=f.nx*across-f.ny*along,py=f.ny*across+f.nx*along,z=f.radius*(1-nz)}return{x:r.x+r.w+dir*px,y:r.y+r.h/2+py-.105*z,z:z,nz:nz,sn:sn,u:u,v:v}}let gpu=null,attempted=!1;return{draw:function(ctx,front,back,state,r,dir=1){"number"==typeof state&&(state={p:state});const p=clamp(state.p,0,1),g=r.x+r.w;if(p<=1e-4)return ctx.drawImage(front,1===dir?g:g-r.w,r.y,r.w,r.h),"flat";if(p>=.9999)return ctx.drawImage(back,1===dir?g-r.w:g,r.y,r.w,r.h),"flat";const f=parameters(state,r);!function(ctx,r,f,dir){const pts=[],n=48;for(let i=0;i<=n;i++)pts.push(point(i/n,0,r,f,dir));for(let i=1;i<=n;i++)pts.push(point(1,i/n,r,f,dir));for(let i=47;i>=0;i--)pts.push(point(i/n,1,r,f,dir));for(let i=47;i>0;i--)pts.push(point(0,i/n,r,f,dir));ctx.save(),ctx.beginPath(),ctx.rect(r.x,r.y,2*r.w,r.h),ctx.clip(),ctx.beginPath(),pts.forEach((q,i)=>{const x=q.x+.24*q.z,y=q.y+.37*q.z;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}),ctx.closePath(),ctx.shadowColor="rgba(52,35,18,.40)",ctx.shadowBlur=Math.max(3,.042*r.w),ctx.fillStyle="rgba(52,35,18,"+(.085+.12*Math.sin(Math.PI*f.p))+")",ctx.fill(),ctx.restore()}(ctx,r,f,dir);const engine=function(){if(attempted)return gpu;attempted=!0;try{const canvas=document.createElement("canvas"),gl=canvas.getContext("webgl",{alpha:!0,antialias:!0,depth:!0,preserveDrawingBuffer:!0,premultipliedAlpha:!0});if(!gl)return null;const vert="\n       attribute vec2 uv; uniform vec2 size,page,origin,axis; uniform float crease,radius,dir;\n       varying vec2 tex; varying vec3 normal;\n       void main(){\n         float X=uv.x*page.x,Y=(uv.y-.5)*page.y; vec2 q=vec2(X,Y);\n         float d=dot(q,axis)-crease,z=0.,sn=0.,cs=1.;\n         if(d>0.){\n           float t=min(3.14159265,d/radius);sn=sin(t);cs=cos(t);\n           vec2 tangent=vec2(-axis.y,axis.x);\n           float across=d>3.14159265*radius?crease-(d-3.14159265*radius):crease+radius*sn;\n           q=axis*across+tangent*dot(q,tangent);z=radius*(1.-cs);\n         }\n         vec2 screen=origin+vec2(dir*q.x,q.y-z*.105);\n         gl_Position=vec4(screen.x/size.x*2.-1.,1.-screen.y/size.y*2.,-z/(page.x*2.),1.);\n         tex=uv;normal=vec3(-dir*axis.x*sn,-axis.y*sn,cs);\n       }",frag="\n       precision mediump float; varying vec2 tex; varying vec3 normal; uniform sampler2D face,verso; uniform float dir;\n       void main(){\n         vec3 N=normalize(normal);bool back=N.z<0.;\n         float x=dir>0.?tex.x:1.-tex.x;if(back)x=1.-x;\n         vec4 paper=back?texture2D(verso,vec2(x,tex.y)):texture2D(face,vec2(x,tex.y));\n         if(back)N=-N;\n         // Warm paper, gentle highlight on the rounded ridge, and darker\n         // grazing angles rather than a uniform rectangular drop shadow.\n         float diffuse=max(0.,dot(N,normalize(vec3(-.32,-.38,1.))));\n         float shade=.74+.26*diffuse;\n         float edge=pow(1.-abs(N.z),5.)*.064;\n         gl_FragColor=vec4(paper.rgb*shade+vec3(edge,edge*.94,edge*.78),1.);\n       }";function shader(type,source){const s=gl.createShader(type);if(gl.shaderSource(s,source),gl.compileShader(s),!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}const pr=gl.createProgram();if(gl.attachShader(pr,shader(gl.VERTEX_SHADER,vert)),gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,frag)),gl.linkProgram(pr),!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);const cols=112,rows=48,v=[],indices=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)v.push(i/cols,j/rows);for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;indices.push(a,b,c,b,d,c)}const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb),gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,"uv");gl.enableVertexAttribArray(a),gl.vertexAttribPointer(a,2,gl.FLOAT,!1,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib),gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);const un={};for(const n of["size","page","origin","axis","crease","radius","dir","face","verso"])un[n]=gl.getUniformLocation(pr,n);const textures=[gl.createTexture(),gl.createTexture()],last=[null,null];for(let i=0;i<2;i++)gl.activeTexture(gl.TEXTURE0+i),gl.bindTexture(gl.TEXTURE_2D,textures[i]),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE),gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return gl.uniform1i(un.face,0),gl.uniform1i(un.verso,1),gl.enable(gl.DEPTH_TEST),gl.depthFunc(gl.LEQUAL),gl.disable(gl.CULL_FACE),gl.clearColor(0,0,0,0),canvas.addEventListener("webglcontextlost",e=>{e.preventDefault(),gpu=null}),gpu={render:function(front,back,r,f,dir,dpr){const W=Math.round(r.W*dpr),H=Math.round(r.H*dpr);canvas.width===W&&canvas.height===H||(canvas.width=W,canvas.height=H),gl.viewport(0,0,W,H),gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT),gl.useProgram(pr);for(const[i,im]of[front,back].entries())gl.activeTexture(gl.TEXTURE0+i),gl.bindTexture(gl.TEXTURE_2D,textures[i]),last[i]!==im&&(gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im),last[i]=im);return gl.uniform2f(un.size,r.W,r.H),gl.uniform2f(un.page,r.w,r.h),gl.uniform2f(un.origin,r.x+r.w,r.y+r.h/2),gl.uniform2f(un.axis,f.nx,f.ny),gl.uniform1f(un.crease,f.a),gl.uniform1f(un.radius,f.radius),gl.uniform1f(un.dir,dir),gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0),canvas}},gpu}catch(e){return console.warn("Paper WebGL unavailable; using the same cylindrical geometry in Canvas.",e.message),null}}();if(engine)try{return ctx.drawImage(engine.render(front,back,r,f,dir,Math.min(2,devicePixelRatio||1)),0,0,r.W,r.H),"webgl"}catch(e){gpu=null}return function(ctx,front,back,r,f,dir){const{w:w,h:h}=r,{nx:nx,ny:ny,a:a,radius:radius}=f,g=r.x+w,cy=r.y+h/2,source=[{X:0,Y:-h/2},{X:w,Y:-h/2},{X:w,Y:h/2},{X:0,Y:h/2}],dot=q=>q.X*nx+q.Y*ny,corners=source.map(dot),lo=Math.min(...corners),hi=Math.max(...corners);function clip(poly,k,above){const result=[];for(let i=0;i<poly.length;i++){const q=poly[i],z=poly[(i+1)%poly.length],dq=dot(q)-k,dz=dot(z)-k,inside=above?dq>=0:dq<=0,other=above?dz>=0:dz<=0;if(inside&&result.push(q),inside!==other){const t=dq/(dq-dz);result.push({X:q.X+(z.X-q.X)*t,Y:q.Y+(z.Y-q.Y)*t})}}return result}function curve(s){const d=s-a;return d<=0?[s,0]:d>=Math.PI*radius?[a-(d-Math.PI*radius),2*radius]:[a+radius*Math.sin(d/radius),radius*(1-Math.cos(d/radius))]}function strip(left,right,verso,shade,pad=.22){if(right<=lo||left>=hi||right-left<1e-6)return;const poly=clip(clip(source,left-pad,!0),right+pad,!1);if(poly.length<3)return;const[a0,z0]=curve(left),[a1,z1]=curve(right),m=(a1-a0)/(right-left),mZ=(z1-z0)/(right-left);function map(X,Y){const s=X*nx+Y*ny,t=-X*ny+Y*nx,c=a0+m*(s-left);return[g+dir*(nx*c-ny*t),cy+ny*c+nx*t-.105*(z0+mZ*(s-left))]}const mirrored=1===dir?verso:!verso,tx=mirrored?w:0,sg=mirrored?-1:1,A=map(tx,-h/2),B=map(tx+sg,-h/2),C=map(tx,-h/2+1),M=[B[0]-A[0],B[1]-A[1],C[0]-A[0],C[1]-A[1],A[0],A[1]];Math.abs(M[0]*M[3]-M[1]*M[2])<3e-5||(ctx.save(),ctx.beginPath(),poly.forEach((q,i)=>{const[x,y]=map(q.X,q.Y);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}),ctx.closePath(),ctx.clip(),ctx.transform(...M),ctx.drawImage(verso?back:front,0,0,w,h),shade>.002&&(ctx.fillStyle="rgba(62,43,22,"+shade+")",ctx.fillRect(0,0,w,h)),ctx.restore())}strip(lo-1,a,!1,0);for(let i=0;i<72;i++){const left=a+Math.PI*radius*i/72,right=a+Math.PI*radius*(i+1)/72,theta=Math.PI*(i+.5)/72;strip(left,right,theta>Math.PI/2,.22*(1-Math.abs(Math.cos(theta))))}strip(a+Math.PI*radius,hi+1,!0,0)}(ctx,front,back,r,f,dir),"canvas"},ease:t=>t*t*(3-2*t),parameters:parameters,point:point}})(),window.PhysicalBook=(()=>{const images=new Map;function image(src){if(!src)return Promise.resolve(null);if(!images.has(src)){const im=new Image,p=new Promise((res,rej)=>{im.onload=()=>res(im),im.onerror=()=>rej(Error("Image unavailable")),im.src=src,im.complete&&im.naturalWidth&&res(im)});images.set(src,p),p.catch(()=>images.delete(src))}return images.get(src)}const paper=image("./published/paper.webp").catch(()=>null);let paperImage=null;return paper.then(im=>paperImage=im),{image:image,page:function(w,h,side,paint){const canvas=document.createElement("canvas");canvas.width=Math.ceil(2*w),canvas.height=Math.ceil(2*h);const c=canvas.getContext("2d");c.scale(2,2),c.fillStyle="#f8efd9",c.fillRect(0,0,w,h),paperImage&&(c.globalAlpha=.72,c.drawImage(paperImage,0,0,w,h),c.globalAlpha=1),paint&&paint(c,w,h);const g=c.createLinearGradient(0,0,w,0);return"left"===side?(g.addColorStop(0,"#805b1d0c"),g.addColorStop(.12,"transparent"),g.addColorStop(.8,"transparent"),g.addColorStop(.96,"#80603226"),g.addColorStop(1,"#56371f65")):(g.addColorStop(0,"#56371f65"),g.addColorStop(.045,"#80603226"),g.addColorStop(.2,"transparent"),g.addColorStop(.92,"transparent"),g.addColorStop(1,"#805b1d0c")),c.fillStyle=g,c.fillRect(0,0,w,h),canvas},ink:function(w,h,paint){const canvas=document.createElement("canvas");canvas.width=Math.ceil(2*w),canvas.height=Math.ceil(2*h);const c=canvas.getContext("2d");return c.scale(2,2),paint&&paint(c,w,h),canvas},contain:function(c,im,x,y,w,h){if(!im)return;const ratio=Math.min(w/im.naturalWidth,h/im.naturalHeight),a=im.naturalWidth*ratio,b=im.naturalHeight*ratio;c.drawImage(im,x+(w-a)/2,y+(h-b)/2,a,b)},make:function(host,{getSpread:getSpread,canTurn:canTurn,onTurn:onTurn,onClick:onClick,onBusy:onBusy,onResize:onResize,photo:photo=null,getInkSpread:getInkSpread=null}){const canvas=host.querySelector("canvas"),ctx=canvas.getContext("2d"),reduce=matchMedia("(prefers-reduced-motion:reduce)");let spread=null,inkSpread=null,turn=null,drag=null,raf=0,locked=!1,gen=0,lastSize="",dead=!1;const rect=()=>{const r=host.getBoundingClientRect(),W=r.width,H=r.height;if(photo){return{W:W,H:H,x:W*photo.x,y:H*photo.y,w:W*photo.w,h:H*photo.h,edge:0}}const pad=Math.max(7,.027*W),edge=Math.max(8,.021*W),top=Math.max(12,.075*H);return{W:W,H:H,x:pad,y:top,w:(W-2*pad)/2,h:H-top-edge-7,edge:edge}};function setBusy(b){locked=b,onBusy?.(b)}function reset(){++gen,cancelAnimationFrame(raf),drag=turn=null,setBusy(!1)}function draw(){if(dead||!spread)return;const r=rect();if(r.w<10||r.h<10)return;const dpr=Math.min(2,devicePixelRatio||1),W=Math.round(r.W*dpr),H=Math.round(r.H*dpr);canvas.width===W&&canvas.height===H||(canvas.width=W,canvas.height=H),ctx.setTransform(dpr,0,0,dpr,0,0),ctx.clearRect(0,0,r.W,r.H);const{x:x,y:y,w:w,h:h,edge:edge}=r,g=x+w;if(!photo){ctx.save(),ctx.shadowColor="#210f08a8",ctx.shadowBlur=13,ctx.shadowOffsetY=9,ctx.fillStyle="#6b4625",ctx.beginPath(),ctx.roundRect(x-4,y-4,2*w+8,h+edge+7,5),ctx.fill(),ctx.restore();const edgeGradient=ctx.createLinearGradient(0,y+h,0,y+h+edge);edgeGradient.addColorStop(0,"#ecd19a"),edgeGradient.addColorStop(.4,"#c7aa72"),edgeGradient.addColorStop(.65,"#e1c28a"),edgeGradient.addColorStop(1,"#a3783d"),ctx.fillStyle=edgeGradient,ctx.fillRect(x-1,y+h,2*w+2,edge);for(let i=1;i<edge;i+=2)ctx.strokeStyle="#8c6b3b55",ctx.lineWidth=.6,ctx.beginPath(),ctx.moveTo(x,y+h+i),ctx.quadraticCurveTo(g,y+h+i+2,x+2*w,y+h+i),ctx.stroke();ctx.fillStyle="#173b86",ctx.beginPath(),ctx.moveTo(g-6,y+h),ctx.lineTo(g+5,y+h),ctx.lineTo(g+3,y+h+edge+9),ctx.lineTo(g-1,y+h+edge+5),ctx.lineTo(g-7,y+h+edge+10),ctx.closePath(),ctx.fill()}let left=photo?inkSpread[0]:spread[0],right=photo?inkSpread[1]:spread[1];if(turn){const target=photo?turn.targetInk:turn.target;1===turn.dir?right=target[1]:left=target[0]}function leaf(tex,leftSide){const a=leftSide?x:g,outer=leftSide?a:a+w,inner=leftSide?a+w:a,curve=Math.max(2,.012*w);if(ctx.save(),ctx.beginPath(),ctx.moveTo(outer,y+.8*curve),ctx.quadraticCurveTo((outer+inner)/2,y-curve,inner,y+.32*curve),ctx.lineTo(inner,y+h),ctx.quadraticCurveTo((outer+inner)/2,y+h-.8*curve,outer,y+h-.3*curve),ctx.quadraticCurveTo(outer+(leftSide?-1:1)*curve*.15,y+h/2,outer,y+.8*curve),ctx.closePath(),ctx.clip(),ctx.drawImage(tex,a,y,w,h),photo)return void ctx.restore();const gloss=ctx.createLinearGradient(a,y,a+w,y);gloss.addColorStop(0,"#00000006"),gloss.addColorStop(.24,"#ffffff13"),gloss.addColorStop(.7,"#ffffff00"),gloss.addColorStop(1,"#0000000c"),ctx.fillStyle=gloss,ctx.fillRect(a,y,w,h),ctx.restore()}if(leaf(left,!0),leaf(right,!1),photo||(ctx.strokeStyle="#75532e55",ctx.lineWidth=.65,ctx.beginPath(),ctx.moveTo(g,y+2),ctx.lineTo(g,y+h),ctx.stroke()),turn){const forward=1===turn.dir;turn.p>=.9999?(leaf((photo?turn.targetInk:turn.target)[0],!0),leaf((photo?turn.targetInk:turn.target)[1],!1)):turn.p>1e-4?host.dataset.paperRenderer=BookPaper.draw(ctx,forward?spread[1]:spread[0],forward?turn.target[0]:turn.target[1],turn,r,turn.dir):(leaf((photo?inkSpread:spread)[0],!0),leaf((photo?inkSpread:spread)[1],!1))}}function size(){let r=rect();return{w:r.w,h:r.h}}function refresh(){if(dead)return;const r=rect();r.w<10||r.h<10||(spread=getSpread(r.w,r.h,0),photo&&(inkSpread=getInkSpread(r.w,r.h,0)),draw())}function animate(end,done){const start=performance.now(),from=turn.p,fromY=turn.dy||0,automatic=turn.automatic,duration=reduce.matches?0:Math.max(240,880*Math.abs(end-from)),id=++gen;function tick(now){if(id!==gen||dead||!turn)return;const k=duration?Math.min(1,(now-start)/duration):1,eased=BookPaper.ease(k);if(turn.p=from+(end-from)*eased,turn.dy=automatic?.2*-rect().h*Math.sin(Math.PI*turn.p):fromY*(1-eased),draw(),k<1)raf=requestAnimationFrame(tick);else{const dir=turn.dir;turn=null,drag=null,done&&onTurn(dir),setBusy(!1),refresh()}}duration?raf=requestAnimationFrame(tick):tick(start)}function start(dir,grip=.86,automatic=!1){if(locked||dead||!canTurn(dir))return!1;if(spread||refresh(),!spread)return!1;const r=rect();return turn={dir:dir,p:0,dy:0,grip:grip,automatic:automatic,target:getSpread(r.w,r.h,dir),targetInk:photo?getInkSpread(r.w,r.h,dir):null},setBusy(!0),!0}function flip(dir){start(dir,.86,!0)&&animate(1,!0)}function hit(e){const b=host.getBoundingClientRect(),r=rect();return{x:e.clientX-b.left,y:e.clientY-b.top,r:r}}host.addEventListener("pointerdown",e=>{if(locked||0!==e.button||!e.isPrimary||e.target.closest("button,a"))return;const{x:x,y:y,r:r}=hit(e);x<r.x||x>r.x+2*r.w||y<r.y||y>r.y+r.h||(drag={id:e.pointerId,x:x,y:y,t:performance.now(),dir:x>r.x+r.w?1:-1,moved:!1},host.setPointerCapture?.(e.pointerId))}),host.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const{x:x,y:y,r:r}=hit(e),dx=(drag.x-x)*drag.dir,dy=y-drag.y;if(!drag.moved&&dx>7){if(!start(drag.dir,(drag.y-r.y)/r.h))return void(drag=null);drag.moved=!0}turn&&drag.moved&&(turn.p=Math.max(1e-4,Math.min(.999,dx/(2*r.w))),turn.dy=dy,draw())}),host.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;const{x:x,y:y,r:r}=hit(e),d=drag;if(drag=null,turn&&d.moved)return void animate(turn.p>.3||(d.x-x)*d.dir>28&&performance.now()-d.t<350?1:0,turn.p>.3||(d.x-x)*d.dir>28&&performance.now()-d.t<350);x<r.x+.22*r.w||x>r.x+1.78*r.w?flip(d.dir):onClick?.(1===d.dir?"right":"left",x,y)}),host.addEventListener("pointercancel",()=>{drag=null,turn&&animate(0,!1)}),host.addEventListener("lostpointercapture",()=>{drag&&(drag=null,turn&&animate(0,!1))});const ro=new ResizeObserver(()=>{const s=size(),key=s.w.toFixed(1)+":"+s.h.toFixed(1);key!==lastSize&&(lastSize=key,reset(),onResize?.(s),refresh())});return ro.observe(host),paper.then(()=>{locked||refresh()}),{refresh:refresh,flip:flip,reset:reset,dispose:function(){dead=!0,reset(),ro.disconnect()},size:size,get busy(){return locked}}},paper:paper,transition:function(stage,scene,video,host,commit,{animate:animate=!0}={}){if(stage.querySelectorAll(".paper-transition-snapshot").forEach(el=>el.remove()),!animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return void commit();const bounds=stage.getBoundingClientRect(),frame=scene.getBoundingClientRect(),computed=getComputedStyle(stage);if(!frame.width||!frame.height)return void commit();const finished=Number.isFinite(video.duration)&&video.currentTime>=video.duration-.15,overlay=document.createElement("div");overlay.className="paper-transition-snapshot",overlay.style.background=computed.background;const still=document.createElement("canvas"),dpr=Math.min(2,devicePixelRatio||1);still.width=Math.round(frame.width*dpr),still.height=Math.round(frame.height*dpr),Object.assign(still.style,{position:"absolute",left:frame.left-bounds.left+"px",top:frame.top-bounds.top+"px",width:frame.width+"px",height:frame.height+"px"});const g=still.getContext("2d");try{const source=video.readyState>=2&&video.hasAttribute("data-ready")?video:scene.querySelector("img");source&&g.drawImage(source,0,0,still.width,still.height)}catch{}const frameLayer=document.createElement("div");Object.assign(frameLayer.style,{position:"absolute",left:frame.left-bounds.left+"px",top:frame.top-bounds.top+"px",width:frame.width+"px",height:frame.height+"px",containerType:"inline-size"}),still.style.left=still.style.top="0",frameLayer.append(still);const firstLeaves=scene.querySelector(".opening-ink");if(firstLeaves&&"hidden"!==getComputedStyle(firstLeaves).visibility){const clone=firstLeaves.cloneNode(!0),originals=firstLeaves.querySelectorAll("canvas"),copies=clone.querySelectorAll("canvas");originals.forEach((canvas,i)=>copies[i].getContext("2d").drawImage(canvas,0,0)),frameLayer.append(clone)}const printed=scene.querySelector(".published-inscription,.ir-jacket");printed&&"hidden"!==getComputedStyle(printed).visibility&&frameLayer.append(printed.cloneNode(!0)),overlay.append(frameLayer),stage.append(overlay),commit(),requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!overlay.isConnected)return;if(finished&&host.isConnected&&host.getBoundingClientRect().width>0){const b=host.getBoundingClientRect(),g=frame.left+.235*frame.width,center=frame.top+.455*frame.height,X=g-(b.left+b.width/2),Y=center-(b.top+.5*b.height),sx=Math.max(.85,Math.min(1.38,.55*frame.width/(.473*b.width))),sy=Math.max(.85,Math.min(1.48,.8*frame.height/(.87*b.height)));host.animate([{transform:"translate("+X+"px,"+Y+"px) scale("+sx+","+sy+")",opacity:.7},{transform:"translate(0,0) scale(1,1)",opacity:1}],{duration:370,easing:"cubic-bezier(.22,.65,.25,1)"})}const animation=overlay.animate([{opacity:1},{opacity:0}],{duration:finished?280:200,easing:"ease-in-out"});animation.onfinish=()=>overlay.remove(),animation.oncancel=()=>overlay.remove(),setTimeout(()=>overlay.remove(),600)}))}}})(),window.GardenBookTrack=(()=>{const cover=[[0,184,432,532,432,532,998,184,998],[1,184,432,532,432,532,998,184,998],[1.25,184,432,530,430,530,1003,184,998],[1.5,184,432,516,429,516,1010,182,998],[1.75,184,432,495,429,496,1017,182,998],[2,184,432,470,426,470,1023,182,998],[2.25,184,432,430,424,431,1027,180,998],[2.5,182,432,374,424,376,1030,180,998],[2.75,186,432,307,420,310,1035,184,998],[3,202,430,237,420,240,1036,200,998],[3.08,210,432,214,419,217,1036,210,998]],right=[[0,200,442,522,442,522,986,200,986],[2.25,200,442,522,442,522,986,200,986],[2.5,198,442,522,442,522,986,198,986],[2.75,190,442,532,442,532,986,190,986],[3,210,442,550,442,550,986,210,986],[3.25,234,442,576,442,576,986,234,986],[3.5,268,442,608,442,608,986,268,986],[3.75,306,442,642,442,642,982,306,982],[4,332,442,670,442,670,982,332,982],[4.25,350,442,688,442,688,978,350,978],[4.5,360,445,696,445,696,976,360,976]],occluder=[[0,532,532],[1.25,530,530],[1.5,516,516],[1.75,496,496],[2,470,470],[2.25,430,431],[2.5,374,376],[2.67,510,504],[2.75,506,499],[3,482,470],[3.25,420,410],[3.5,312,306],[3.6,280,280],[3.75,306,306],[4.5,360,360]],left=[[3.53,268,442,272,442,272,986,268,986],[3.6,238,427,282,443,282,986,236,1009],[3.75,166,418,306,442,306,982,164,1008],[4,60,422,332,442,332,982,58,994],[4.25,20,440,350,442,350,978,20,980],[4.5,24,445,360,445,360,976,24,976]];function value(frames,t){let a=frames[0],b=frames.at(-1);for(let i=1;i<frames.length;i++)if(t<=frames[i][0]){a=frames[i-1],b=frames[i];break}const k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]||1)));return a.slice(1).map((v,i)=>v+(b[i+1]-v)*k)}const quad=v=>[[v[0]/720,v[1]/1280],[v[2]/720,v[3]/1280],[v[4]/720,v[5]/1280],[v[6]/720,v[7]/1280]];return{render:function(scene,jacket,leaves,t){const f=value(cover,t);jacket.style.visibility=t<3.08?"visible":"hidden",t<3.08&&SurfaceTrack.project(jacket,quad(f),scene);const r=value(right,t),o=value(occluder,t),clamp=x=>Math.max(0,Math.min(100,x)),a=clamp((o[0]-r[0])/(r[2]-r[0])*100),b=clamp((o[1]-r[6])/(r[4]-r[6])*100);leaves[1].style.visibility=t>=1.35?"visible":"hidden",leaves[1].style.clipPath="polygon("+a+"% 0,100% 0,100% 100%,"+b+"% 100%)",SurfaceTrack.project(leaves[1],quad(r),scene),leaves[0].style.visibility=t>=3.53?"visible":"hidden",t>=3.53&&SurfaceTrack.project(leaves[0],quad(value(left,t)),scene)},clear:function(jacket,leaves){jacket.style.visibility="hidden";for(const el of leaves)el.style.visibility="",el.style.transform="",el.style.clipPath=""}}})(),(()=>{const books=[{title:"The Spark Code",slug:"the-spark-code",url:"./books/the-spark-code/",genre:"English · Romance, speculative fiction"},{title:"H2L1 — Happiness Formula",slug:"h2l1-happiness-formula",url:"./books/h2l1-happiness-formula/",genre:"English · Romance"},{title:"Fuck… Earth!",slug:"fuck-earth",url:"./books/fuck-earth/",genre:"English · Speculative fiction"},{title:"My Genius Partner Is Terror",slug:"my-genius-partner-is-terror",url:"./books/my-genius-partner-is-terror/",genre:"English · Speculative fiction"},{title:"Veritasis",slug:"veritasis",url:"./books/veritasis/",genre:"English · Mystery, speculative fiction"},{title:"Pact with AILO",slug:"pact-with-ailo",url:"./books/pact-with-ailo/",genre:"English · Speculative fiction"},{title:"Zidarun Duat",slug:"zidarun-duat",url:"./books/zidarun-duat/",genre:"English · Mystery, speculative fiction"},{title:"The Last Step. The First Trace.",slug:"the-last-step-the-first-trace",url:"./books/the-last-step-the-first-trace/",genre:"English · Reflection"},{title:"Overpark",slug:"overpark",url:"./books/overpark/",genre:"English · Technology"},{title:"UTCN",slug:"utcn",url:"./books/utcn/",genre:"English · Technology"},{title:"Le Code de l’Étincelle",slug:"le-code-de-letincelle",url:"./books/le-code-de-letincelle/",genre:"Français · Romance, speculative fiction"},{title:"Moki and the Flower on the Hill",slug:"moki-and-the-flower-on-the-hill",url:"./books/moki-and-the-flower-on-the-hill/",genre:"English · Children’s books"},{title:"The 13th 10.03",slug:"the-13th-10-03",url:"./books/the-13th-10-03/",genre:"English · Mystery, speculative fiction"},{title:"Return to the First Age",slug:"return-to-the-first-age",url:"./books/return-to-the-first-age/",genre:"English · Reflection"},{title:"Mufilo",slug:"mufilo",url:"./books/mufilo/",genre:"English · Children’s books"},{title:"LATITUDE 91° — Inside or Outside?",slug:"latitude-91-inside-or-outside",url:"./books/latitude-91-inside-or-outside/",genre:"English · Speculative fiction"},{title:"NODIA",slug:"nodia",url:"./books/nodia/",genre:"English · Speculative fiction"},{title:"VARETH",slug:"vareth",url:"./books/vareth/",genre:"English · Speculative fiction"},{title:"My Angel, My Problem",slug:"my-angel-my-problem",url:"./books/my-angel-my-problem/",genre:"English · Romance, speculative fiction"},{title:"ERADYN",slug:"eradyn",url:"./books/eradyn/",genre:"English · Science fiction"},{title:"ZIRAT",slug:"zirat",url:"./books/zirat/",genre:"English · Science fiction"},{title:"Moki & Pip — The Carrot Map",slug:"moki-pip-the-carrot-map",url:"./books/moki-pip-the-carrot-map/",genre:"English · Children’s fiction"},{title:"Moki & Pip — The Sneezing Wood",slug:"moki-pip-the-sneezing-wood",url:"./books/moki-pip-the-sneezing-wood/",genre:"English · Children’s fiction"},{title:"Pact with AILO 2",slug:"pact-with-ailo-2",url:"./books/pact-with-ailo-2/",genre:"English · Comedy"},{title:"A Thousand Lies About Salvation",slug:"atlas",url:"./books/atlas/",genre:"English · Science fiction thriller"},{title:"L.O.V.E Sir!",slug:"love-sir",url:"./books/love-sir/",genre:"English · Military comedy"},{title:"Christmas, Uninvited",slug:"christmas-uninvited",url:"./books/christmas-uninvited/",genre:"English · Romantic comedy"},{title:"Moki & Pip — The Last Christmas Light",slug:"moki-pip-the-last-christmas-light",url:"./books/moki-pip-the-last-christmas-light/",genre:"English · Children’s fiction"},{title:"KRYVAN",slug:"kryvan",url:"./books/kryvan/",genre:"English · Science fiction"},{title:"THAREON",slug:"thareon",url:"./books/thareon/",genre:"English · Science fiction"},{title:"HERYTHAN",slug:"herythan",url:"./books/herythan/",genre:"English · Science fiction"},{title:"KARVETH",slug:"karveth",url:"./books/karveth/",genre:"English · Science fiction"},{title:"The Universe That Died Twice",slug:"the-universe-that-died-twice",url:"./books/the-universe-that-died-twice/",genre:"English · Science fiction"},{title:"How to Break Up in Public",slug:"how-to-break-up-in-public",url:"./books/how-to-break-up-in-public/",genre:"English · Romantic comedy"},{title:"ENGAGED BY TYPO",slug:"engaged-by-typo",url:"./books/engaged-by-typo/",genre:"English · Romantic comedy"},{title:"THE DEATH FILTER",slug:"the-death-filter",url:"./books/the-death-filter/",genre:"English · Science fiction thriller"},{title:"ATHERION",slug:"atherion",url:"./books/atherion/",genre:"English · Science fiction"},{title:"ELYNDAR",slug:"elyndar",url:"./books/elyndar/",genre:"English · Science fiction"},{"title":"DEBRIS HORIZON","slug":"debris-horizon","url":"./books/debris-horizon/","genre":"English · Science fiction thriller"},{"title":"VOID WARRANT","slug":"void-warrant","url":"./books/void-warrant/","genre":"English · Science fiction thriller"},{"title":"LYRANTH","slug":"lyranth","url":"./books/lyranth/","genre":"English · Science fiction"},{"title":"ORYNDAL","slug":"oryndal","url":"./books/oryndal/","genre":"English · Science fiction"}],section=document.querySelector("#library");if(!section||section.hasAttribute("data-gallery"))return;const q=s=>section.querySelector(s),scene=q("#published-scene"),film=q("#published-film"),ambient=q("#published-ambient"),inscription=q(".published-inscription"),skip=q("#published-skip"),prev=q("#published-prev"),next=q("#published-next"),count=q("#published-count"),title=q("#published-book-title-link"),status=q("#published-status"),controls=q(".published-reading-actions"),host=document.createElement("div");host.id="published-spread",host.className="physical-spread",host.tabIndex=0,host.setAttribute("role","group"),host.setAttribute("aria-label","Open book catalogue. Swipe or use Next and Previous."),host.innerHTML='<div class="photo-pages" aria-hidden="true"><div class="photo-leaf"></div><div class="photo-leaf"></div></div><canvas aria-hidden="true"></canvas>',scene.append(host);const leaves=host.querySelectorAll(".photo-leaf"),art=new Map,reduce=matchMedia("(prefers-reduced-motion: reduce)");let active=!1,state="closed",index=0,serial=0,timeout=0,preserve=!1,openedOnce=!1;function source(i){return"./published/covers/"+books[i].slug+".webp"}function coverPage(w,h,i,side,ink=!1){const paint=(c,W,H)=>{if(i<0)return c.textAlign="center",c.fillStyle="#77522c",c.font="bold "+Math.max(11,.075*W)+"px Georgia",c.fillText("ALIN ALEX",W/2,.35*H,.88*W),c.fillText("CALUGARU",W/2,.42*H,.88*W),c.font="bold "+Math.max(15,.1*W)+"px Georgia",c.fillText("Published",W/2,.59*H),void c.fillText("Books",W/2,.66*H);const im=art.get(i);im?(c.save(),c.shadowColor="#39230d66",c.shadowBlur=3,c.shadowOffsetY=2,PhysicalBook.contain(c,im,.075*W,.045*H,.85*W,.91*H),c.restore()):(c.font="bold "+Math.max(10,.065*W)+"px Georgia",c.textAlign="center",c.fillStyle="#644521",c.fillText(books[i].title,W/2,.5*H,.88*W))};return ink?PhysicalBook.ink(w,h,paint):PhysicalBook.page(w,h,side,paint)}function getSpread(w,h,d,ink=!1){const i=index+d;return[coverPage(w,h,i-1,"left",ink),coverPage(w,h,i,"right",ink)]}function showLeaf(el,i){if(el.dataset.page===String(i))return;if(el.dataset.page=String(i),el.replaceChildren(),i<0){const div=document.createElement("div");return div.className="photo-frontmatter",div.innerHTML="<span>ALIN ALEX<br>CALUGARU</span><strong>Published<br>Books</strong>",void el.append(div)}const im=new Image;im.src=source(i),im.alt="Cover of "+books[i].title+" by Alin Alex Călugăru"+(typeof books[i].genre==="string"&&books[i].genre.includes(" · ")?" — "+books[i].genre.split(" · ").slice(1).join(" · "):""),im.draggable=!1,el.append(im)}
 // The curl engine already ignores input while locked. Native disabled
 // during each turn drops keyboard focus, so reserve it for the two ends.
 function syncNavigation(){
  controls.setAttribute("aria-busy", String(engine.busy));
  if(engine.busy)return;
  const first=index===0,last=index===books.length-1;
  if(!first)prev.disabled=false;
  if(!last)next.disabled=false;
  if(first&&document.activeElement===prev)next.focus({preventScroll:true});
  if(last&&document.activeElement===next)prev.focus({preventScroll:true});
  if(first)prev.disabled=true;
  if(last)next.disabled=true;
 }
 function sync(){if(!active)return;const b=books[index];showLeaf(leaves[0],index-1),showLeaf(leaves[1],index),title.textContent=b.title,title.href=b.url,title.dataset.readerSlug=b.slug,count.textContent=index+1+" / "+books.length,syncNavigation(),status.textContent=b.title+", "+(index+1)+" of "+books.length,function(i){for(const j of[i-2,i-1,i,i+1,i+2])j>=0&&j<books.length&&!art.has(j)&&PhysicalBook.image(source(j)).then(im=>{art.set(j,im),engine.busy||"open"!==state||engine.refresh()}).catch(()=>{})}(index)}const engine=PhysicalBook.make(host,{photo:{x:24/720,y:445/1280,w:336/720,h:531/1280},getSpread:getSpread,getInkSpread:(w,h,d)=>getSpread(w,h,d,!0),canTurn:d=>active&&"open"===state&&index+d>=0&&index+d<books.length,onTurn:d=>{index+=d,sync()},onBusy:b=>{host.toggleAttribute("data-turning",b),sync()},onClick:side=>{const i="left"===side?index-1:index;i>=0&&window.openPhysicalReader?.(books[i].slug,host)}});function setState(v){"open"===v&&(openedOnce=!0,GardenBookTrack.clear(inscription,leaves)),state=v,section.dataset.bookState=v,controls.inert="open"!==v,host.inert="open"!==v,skip.textContent="closed"===v?"Open book":"Skip opening","open"===v?(sync(),requestAnimationFrame(()=>engine.refresh())):"closed"===v&&requestAnimationFrame(()=>{"closed"===state&&GardenBookTrack.render(scene,inscription,leaves,0)})}
// Some WebKit decoders signal "playing" before stalling on the first
// fraction of a second. Prime the decoder, then play this seven-second
// opening exactly once. Never leave a stalled cutscene over the catalogue.
function watchBookFilm(){
 clearTimeout(timeout);
 const last=film.currentTime;
 timeout=setTimeout(()=>{
   if(!active||state!=="opening"||document.hidden)return;
   if(film.currentTime<=last+.01)finish();
   else watchBookFilm();
 },3200);
}
film.addEventListener("timeupdate",()=>{
 if(film.loop&&film.currentTime>.25)film.loop=false;
});
function finish(){active&&"open"!==state&&(++serial,clearTimeout(timeout),film.loop=false,film.pause(),setState("open"),engine.refresh(),reduce.matches||document.hidden||ambient.play().catch(()=>{}))}async function open(){if(!active||"closed"!==state)return;const entry=serial;setState("opening"),film.removeAttribute("data-ready"),inscription.removeAttribute("data-moving"),film.currentTime=0,film.playbackRate=1,GardenBookTrack.render(scene,inscription,leaves,0);const portrait=q(".published-author-cover__portrait");if(portrait?.decode)try{await portrait.decode()}catch{}active&&"opening"===state&&entry===serial&&(reduce.matches?finish():(film.loop=true,film.play().catch(()=>{if(active&&entry===serial)finish()}),watchBookFilm()))}function check(){const visible="false"===section.getAttribute("aria-hidden")&&"#library"===location.hash;if(visible&&!active){if(active=!0,sync(),preserve||openedOnce)return preserve=!1,setState("open"),void(reduce.matches||ambient.play().catch(()=>{}));setState("closed"),inscription.removeAttribute("data-moving");const id=++serial;setTimeout(()=>{id===serial&&active&&open()},120)}else!visible&&active&&(active=!1,++serial,clearTimeout(timeout),film.loop=false,film.pause(),ambient.pause(),engine.reset(),preserve||openedOnce||(index=0,setState("closed"),film.removeAttribute("data-ready"),ambient.removeAttribute("data-ready"),film.currentTime=0,ambient.currentTime=0,inscription.removeAttribute("data-moving")))}film.addEventListener("playing",()=>{active&&"opening"===state?(film.setAttribute("data-ready",""),GardenBookTrack.render(scene,inscription,leaves,film.currentTime),watchBookFilm()):film.pause()}),SurfaceTrack.follow(film,t=>{active&&"opening"===state&&GardenBookTrack.render(scene,inscription,leaves,t)}),window.addEventListener("resize",()=>{active&&"open"!==state&&GardenBookTrack.render(scene,inscription,leaves,"closed"===state?0:film.currentTime)}),film.addEventListener("ended",finish),film.addEventListener("error",finish),ambient.addEventListener("playing",()=>{active&&"open"===state&&!reduce.matches?ambient.setAttribute("data-ready",""):ambient.pause()}),q("#published-open-hit").addEventListener("click",open),skip.onclick=()=>"opening"===state?finish():open(),prev.onclick=()=>engine.flip(-1),next.onclick=()=>engine.flip(1),q("#published-index").addEventListener("click",()=>{preserve="open"===state}),new MutationObserver(check).observe(section,{attributes:!0,attributeFilter:["aria-hidden"]}),window.addEventListener("hashchange",check),document.addEventListener("visibilitychange",()=>{active&&(document.hidden?(film.pause(),ambient.pause()):"opening"===state?film.play().catch(finish):"open"!==state||reduce.matches||ambient.play().catch(()=>{}))}),reduce.addEventListener?.("change",()=>{active&&(reduce.matches?(ambient.pause(),"opening"===state&&finish()):"open"===state&&ambient.play().catch(()=>{}))}),document.addEventListener("keydown",e=>{!active||"open"!==state||document.querySelector("#individual-reader")?.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches("input,textarea,select")||"ArrowRight"!==e.key&&"ArrowLeft"!==e.key||(e.preventDefault(),engine.flip("ArrowRight"===e.key?1:-1))}),window.addEventListener("pagehide",()=>{film.pause(),ambient.pause()}),check()})(),(()=>{
'use strict';
const root=document.createElement('dialog');root.id='individual-reader';root.dataset.v6Single='';root.setAttribute('aria-labelledby','ir-title');
root.innerHTML=`<section id="sr-opening" aria-label="Opening book"><div class="sr-opening-surround"></div>
<div id="sr-movie" class="sr-movie"><img id="sr-plate" data-src="/published/garden-closed-v51.webp" alt=""><video id="sr-film" data-poster="/published/garden-closed-v51.webp" muted playsinline preload="none" aria-hidden="true"><source src="/published/garden-opening-v51.mp4" type="video/mp4"></video><div id="sr-jacket" class="sr-jacket"><img alt=""></div><div class="sr-ink sr-ink-left" aria-hidden="true"></div><div class="sr-ink sr-ink-right" aria-hidden="true"></div></div>
<header class="sr-opening-heading"><strong id="sr-opening-title"></strong></header><button type="button" class="sr-opening-back" id="sr-opening-back">Books</button><div class="sr-opening-actions"><button type="button" id="sr-skip">Skip opening</button></div></section>
<section id="sr-reader" hidden aria-label="Reading preview"><header class="sr-reading-header"><button type="button" id="sr-replay">Books</button><h2 id="ir-title"></h2><button type="button" id="sr-all-moods" hidden>All moods</button><div class="sr-tools"><button id="sr-trailer" class="bnd-trailer-trigger" type="button" aria-haspopup="dialog" hidden><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 2.7a.8.8 0 0 1 1.2-.7l9 5.3a.8.8 0 0 1 0 1.4l-9 5.3a.8.8 0 0 1-1.2-.7z"/></svg><span>Watch trailer</span></button><button id="sr-mode" type="button" hidden>Art</button><button id="sr-focus" type="button" aria-pressed="false" aria-label="Focus reading" title="Focus reading">◫</button><button id="sr-font" type="button" aria-label="Aa — Change text size">Aa</button><button id="sr-theme" type="button" aria-label="Reading theme: Paper" title="Reading theme: Paper">◐</button><button id="sr-sound" type="button" aria-label="Sound on">♫</button></div></header>
<nav id="sr-series" class="sr-series" aria-label="Series navigation" hidden><div id="sr-series-label" class="sr-series-label"></div><div class="sr-series-links"><button type="button" id="sr-volume-prev">Previous volume</button><a id="sr-series-all">Entire series</a><button type="button" id="sr-volume-next">Next volume</button></div></nav>
<div id="sr-book" class="sr-book" role="group" aria-label="Swipe or use the left and right arrow keys to turn pages" aria-keyshortcuts="ArrowLeft ArrowRight" tabindex="0"><article id="sr-sheet" class="sr-sheet"></article><canvas id="sr-curl" class="sr-curl" aria-hidden="true" hidden></canvas><div id="sr-measure" class="sr-sheet sr-measure" aria-hidden="true"></div></div>
<nav class="sr-navigation" aria-label="Page navigation"><button id="sr-prev" type="button">Previous</button><div class="sr-page-meter"><span id="sr-counter" role="status" aria-live="polite"></span><div class="sr-progress" aria-hidden="true"><i id="sr-progressBar"></i></div></div><button id="sr-next" type="button">Next</button></nav></section>`;
document.body.append(root);
const $=id=>root.querySelector('#'+id);
const opening=$('sr-opening'),movie=$('sr-movie'),film=$('sr-film'),jacket=$('sr-jacket'),leafL=root.querySelector('.sr-ink-left'),leafR=root.querySelector('.sr-ink-right'),reader=$('sr-reader'),book=$('sr-book'),sheet=$('sr-sheet'),measure=$('sr-measure'),curl=$('sr-curl'),prev=$('sr-prev'),next=$('sr-next'),font=$('sr-font'),counter=$('sr-counter'),bar=$('sr-progressBar'),modeBtn=$('sr-mode'),sound=$('sr-sound'),coverImg=jacket.querySelector('img');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),slow=()=>navigator.connection?.saveData||/^(slow-)?[23]g$/.test(navigator.connection?.effectiveType||'');
const OPEN_AT=4.5,ctx=curl.getContext('2d',{alpha:true}),base='/published/';
const t=s=>window.V6I18n?.t(s)||s;
const jsonPreview=(u,valid)=>window.BNDPreviewData?window.BNDPreviewData.json(u,valid):fetch(u).then(r=>{if(!r.ok)throw Error('Preview unavailable');return r.json()}).then(v=>{if(!valid(v))throw Error('Invalid preview');return v});
// Reader chrome follows the current visit, never a catalogue genre or shared URL.
// One path per mood feeds both the first leaf and the page-turn canvas.
const moodMarks={
 calm:'M4 13 Q9 8 14 13T24 13T34 13T44 13M8 19Q12 16 16 19T24 19T32 19T40 19M27 5a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 mystery:'M28 2a11 11 0 1 0 6 16A10 10 0 0 1 28 2Z M35 4v7m-3.5-3.5h7',
 adventure:'M24 0l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM24 0v26M11 13h26M33 13a9 9 0 1 1-18 0a9 9 0 1 1 18 0',
 romance:'M24 23C11 9 23 3 24 1Q36 11 24 23ZM24 23Q12 21 12 9Q18 10 20 13M24 23Q36 21 36 9Q30 10 28 13M10 15L5 14Q10 25 24 23Q38 25 43 14L38 15',
 laughter:'M3 11Q12 26 20 13T29 9Q33 16 20 13T8 20M29 12Q37 19 44 8M35 2v5M39 6l4-3M8 4l3 3',
 children:'M21 2Q21 12 12 13Q21 14 21 24Q22 14 30 13Q22 12 21 2ZM34 2v8M30 6h8M9 4v5M6 6.5h6M36 20a2 2 0 1 1-4 0a2 2 0 1 1 4 0'
};
function moodMark(){
 const mark=document.createElementNS('http://www.w3.org/2000/svg','svg');
 mark.setAttribute('class','sr-mood-mark');mark.setAttribute('viewBox','0 0 48 26');
 mark.setAttribute('aria-hidden','true');mark.setAttribute('focusable','false');
 const path=document.createElementNS(mark.namespaceURI,'path');
 path.setAttribute('d',moodMarks[root.dataset.moodOrigin]);mark.append(path);
 return mark;
}
const allMoods=$('sr-all-moods');
function setMoodOrigin(id){
 const name=Object.hasOwn(moodMarks,id)&&document.querySelector('.bnd-mood-choice[data-mood="'+id+'"] strong')?.textContent.trim();
 if(name)root.dataset.moodOrigin=id;else delete root.dataset.moodOrigin;
 allMoods.hidden=!name;
 if(name)allMoods.textContent=document.querySelector('.bnd-mood-back')?.textContent.replace(/^←\s*/,'').trim()||'All moods';
 const back=$('sr-replay');
 back.textContent=name?'← '+name:t('Books');
 if(name)back.setAttribute('aria-label',t('Back')+' · '+name);
 else back.removeAttribute('aria-label');
}
allMoods.onclick=()=>{
 if(!root.dataset.moodOrigin||!root.open)return;
 window.dispatchEvent(new Event('bnd:reader-all-moods'));
 closeReader();
};
const bookmarkKey='bnd-reading-position-v1';
let bookmarks={};try{const saved=JSON.parse(localStorage.getItem(bookmarkKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))bookmarks=saved}catch{}
const focusBtn=$('sr-focus'),themeBtn=$('sr-theme');let focused=false,textureJob=0;
let preferences={zoom:false};
try{const p=JSON.parse(localStorage.getItem('bnd-reader-prefs-v1')||'{}');if(typeof p.zoom==='boolean')preferences.zoom=p.zoom}catch{}
function savePreferences(){
 try{
  const key='bnd-reader-prefs-v1',existing=JSON.parse(localStorage.getItem(key)||'{}');
  localStorage.setItem(key,JSON.stringify({...existing,...preferences}));
 }catch{}
}
// The reading palette belongs to this copy. Navigation still follows the actual entry point.
const paletteKey='bnd-reading-scene-v2:', paletteChoices=new Map();
const classic={paper:'Paper',sepia:'Sepia',night:'Night'};
const palettes=Object.keys(moodMarks);
const paletteDialog=el('dialog');paletteDialog.id='sr-palette';
paletteDialog.setAttribute('aria-labelledby','sr-palette-heading');
root.append(paletteDialog);
themeBtn.setAttribute('aria-haspopup','dialog');themeBtn.setAttribute('aria-controls',paletteDialog.id);
function paletteLabel(id){
 const mood=document.querySelector('.bnd-mood-choice[data-mood="'+id+'"] strong');
 return mood?.textContent.trim()||paletteText(classic[id]||id);
}
function paletteText(value){
 const fr={'Reading theme':'Thème de lecture',Automatic:'Automatique',Paper:'Papier',Sepia:'Sépia',Night:'Nuit',Close:'Fermer'};
 return (window.V6I18n?.lang==='fr'&&fr[value])||t(value);
}
function automaticPalette(){
 return root.dataset.moodOrigin||window.BNDReadingMood?.(selected.slug,selected.genre)||'calm';
}
function paletteChoice(){
 const slug=selected.slug;
 if(!paletteChoices.has(slug)){
  let saved;try{saved=localStorage.getItem(paletteKey+slug)}catch{}
  // A legacy global preference must not override each book’s own mood.
  paletteChoices.set(slug,palettes.includes(saved)||saved==='auto'?saved:'auto');
 }
 return paletteChoices.get(slug);
}
function applyTheme(){
 const choice=paletteChoice(),id=choice==='auto'?automaticPalette():choice;
 if(Object.hasOwn(moodMarks,id))root.dataset.readingPalette=id;
 else delete root.dataset.readingPalette;
 root.dataset.readerTheme=id;
 syncLiveReading();
 const label=paletteText('Reading theme')+': '+paletteLabel(id);
 themeBtn.title=label;themeBtn.setAttribute('aria-label',label);
 ++textureJob;cached=null;
}
function closePalette(){
 if(paletteDialog.open)paletteDialog.close();
 if(root.open&&reading)themeBtn.focus({preventScroll:true});
}
themeBtn.onclick=()=>{
 if(busy||!reading||paletteDialog.open)return;
 const title=el('h3',null,paletteText('Reading theme'));title.id='sr-palette-heading';
 const close=el('button',null,'×');close.type='button';close.setAttribute('aria-label',paletteText('Close'));close.onclick=closePalette;
 const head=el('div','sr-palette-heading');head.append(title,close);
 const list=el('div','sr-palette-list'),chosen=paletteChoice();
 for(const id of ['auto',...palettes]){
   const auto=id==='auto',swatch=auto?automaticPalette():id;
   const name=auto?paletteText('Automatic')+' · '+paletteLabel(swatch):paletteLabel(id);
   const item=el('button',null,name);item.type='button';item.dataset.swatch=swatch;item.dataset.choice=id;
   item.setAttribute('aria-pressed',String(id===chosen));
   if(id===chosen)item.autofocus=true;
   if(Object.hasOwn(classic,id))item.className='sr-classic';
   item.onclick=()=>{
    paletteChoices.set(selected.slug,id);
    try{localStorage.setItem(paletteKey+selected.slug,id)}catch{}
    applyTheme();if(desktopText()){reflowDesktop(true);draw()}closePalette();
   };
   list.append(item);
 }
 paletteDialog.replaceChildren(head,list);
 paletteDialog.showModal();
};
paletteDialog.addEventListener('keydown',e=>e.stopPropagation());
paletteDialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();closePalette()});
paletteDialog.addEventListener('click',e=>{
 if(e.target!==paletteDialog)return;
 const b=paletteDialog.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePalette();
});

// About-style, live reading for short landscape screens. The selected mood
// is the only ambient decoder mounted while the reader is active.

const readerScenes={
 calm:['calm-waterfall-v5','calm-waterfall-v5-poster'],
 mystery:['mystery-ambient-v2-clean','mystery-v2-clean-poster'],
 adventure:['adventure-ruins-v2-ambient','adventure-ruins-v2-poster'],
 romance:['romance-bench-v1-ambient','romance-bench-v1-poster'],
 laughter:['laughter-robot-v1-ambient','laughter-robot-v1-poster'],
 children:['children-fireflies-v1-ambient','children-fireflies-v1-poster']
};
const liveBackdrop=document.createElement('div'),livePoster=new Image(),liveVideo=document.createElement('video');
liveBackdrop.className='sr-live-backdrop';liveBackdrop.hidden=true;liveBackdrop.setAttribute('aria-hidden','true');
livePoster.alt='';livePoster.decoding='async';
liveVideo.muted=true;liveVideo.defaultMuted=true;liveVideo.playsInline=true;liveVideo.setAttribute('playsinline','');
liveVideo.setAttribute('webkit-playsinline','');liveVideo.loop=true;liveVideo.preload='none';
liveBackdrop.append(livePoster,liveVideo);reader.prepend(liveBackdrop);
const liveControl=document.createElement('button');liveControl.id='sr-live-motion';liveControl.type='button';liveControl.hidden=true;
root.querySelector('.sr-tools').prepend(liveControl);
let liveMood=null,livePaused=reduced.matches||slow(),liveTicket=0,liveSuspended=false;
function liveLabel(){
 const paused=liveVideo.paused;
 liveControl.innerHTML=paused?'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 4v16l13-8z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg>';
 const label=t(paused?'Play':'Pause')+' · '+paletteLabel(liveMood||'calm');
 liveControl.title=label;liveControl.setAttribute('aria-label',label);
 liveControl.setAttribute('aria-pressed',String(!paused));
}
function releaseLiveVideo(){
 ++liveTicket;liveVideo.pause();liveBackdrop.removeAttribute('data-frame');
 if(liveVideo.hasAttribute('src')){liveVideo.removeAttribute('src');liveVideo.load()}
}
function syncLiveReading(){
 const id=root.dataset.readingPalette,scene=readerScenes[id];
 const active=!!scene;
 root.toggleAttribute('data-live-reading',active);
 liveBackdrop.hidden=!active;liveControl.hidden=!active;
 if(!active){releaseLiveVideo();livePoster.removeAttribute('src');liveMood=null;return}
 if(id!==liveMood){
  releaseLiveVideo();liveMood=id;
  livePoster.src='/assets/mood/'+scene[1]+'.webp';
 }
 const allowed=root.open&&reading&&!document.hidden&&!livePaused&&!liveSuspended;
 if(!allowed){++liveTicket;liveVideo.pause();liveLabel();return}
 if(!liveVideo.hasAttribute('src'))liveVideo.src='/assets/mood/'+scene[0]+'.mp4';
 if(!liveVideo.paused){liveLabel();return}
 const ticket=++liveTicket;
 liveVideo.play().then(()=>{if(ticket===liveTicket&&root.open&&reading)liveLabel()}).catch(()=>{if(ticket===liveTicket)liveLabel()});
}
liveVideo.addEventListener('playing',()=>{if(root.open&&reading&&liveVideo.readyState>=2){liveBackdrop.dataset.frame='true';liveLabel()}});
liveVideo.addEventListener('pause',liveLabel);
liveVideo.addEventListener('error',()=>{liveBackdrop.removeAttribute('data-frame');liveLabel()});
liveControl.onclick=()=>{livePaused=!liveVideo.paused;syncLiveReading()};

reduced.addEventListener('change',()=>{if(reduced.matches){livePaused=true;syncLiveReading()}});
document.addEventListener('visibilitychange',()=>{if(root.open)syncLiveReading()});
window.addEventListener('bnd:book-trailer-open',()=>{liveSuspended=true;if(root.open)syncLiveReading()});
window.addEventListener('bnd:book-trailer-close',()=>{liveSuspended=false;if(root.open)syncLiveReading()});
window.addEventListener('pagehide',()=>{++liveTicket;liveVideo.pause()});
window.addEventListener('pageshow',()=>{if(root.open)syncLiveReading()});
function stopLiveReading(){
 releaseLiveVideo();liveMood=null;livePoster.removeAttribute('src');liveBackdrop.hidden=true;liveControl.hidden=true;
 root.removeAttribute('data-live-reading');liveSuspended=false;
}
// Capture the current, shaded cinematic frame only for the moving leaf.
// The one continuous live video remains behind the mesh, including during
// the turn. No restart, new video, or cream-coloured flash at each page.
function paintLiveLeaf(c,w,h){
 const frame=liveBackdrop.hasAttribute('data-frame')&&liveVideo.readyState>=2?liveVideo:livePoster;
 const fw=frame.videoWidth||frame.naturalWidth,fh=frame.videoHeight||frame.naturalHeight;
 const r=reader.getBoundingClientRect(),b=book.getBoundingClientRect();
 const dx=r.left-b.left,dy=r.top-b.top;
 c.fillStyle='#111d19';c.fillRect(0,0,w,h);
 if(fw&&fh&&r.width&&r.height){
  const k=Math.max(r.width/fw,r.height/fh),dw=fw*k,dh=fh*k;
  try{c.drawImage(frame,dx+(r.width-dw)*.5,dy+(r.height-dh)*.54,dw,dh)}catch{}
 }
 const shade=c.createLinearGradient(dx,0,dx+r.width,0);
 for(const [x,a] of [[0,.72],[.55,.70],[.76,.66],[1,.61]])shade.addColorStop(x,'rgba(7,15,12,'+a+')');
 c.fillStyle=shade;c.fillRect(0,0,w,h);
}

const FREE_PAGE_LIMIT=15,ART_PAGE_LIMIT=5;
// Desktop pointer users turn fitted leaves; touch readers keep their approved layout.
const desktopPagination=matchMedia('(hover:hover) and (pointer:fine)');
let desktopLeaves=null,desktopLayoutKey='';
const desktopText=()=>desktopPagination.matches&&mode==='chapter'&&!chapter?.facsimile?.length;
function leafAnchor(){
 if(mode!=='chapter'||!desktopLeaves)return null;
 if(page>=pages.length)return {end:true};
 const leaf=pages[page];return Number.isSafeInteger(leaf?.logical)?{logical:leaf.logical,word:leaf.from}:null;
}
function anchorPage(anchor,fallback=0,logicalFallback=false){
 if(anchor?.end)return pages.length;
 const logical=Number.isSafeInteger(anchor?.logical)?anchor.logical:logicalFallback?fallback:null;
 if(logical!==null&&pages.some(p=>Number.isSafeInteger(p.logical))){
  const word=Number.isSafeInteger(anchor?.word)?anchor.word:0;
  const same=pages.map((p,i)=>({p,i})).filter(({p})=>p.logical===logical);
  if(same.length){const hit=same.find(({p})=>p.from===word)||same.find(({p})=>p.from<=word&&word<p.to);return (hit||same.at(-1)).i}
 }
 return Math.max(0,Math.min(Number.isSafeInteger(fallback)?fallback:0,pages.length));
}
function refreshBookmarks(){
 for(const link of document.querySelectorAll('.bnd-read-choice[data-reader-slug]')){
  const saved=bookmarks[link.dataset.readerSlug],resume=saved?.mode!=='art'&&Number.isInteger(saved?.page)&&(saved.page>0||saved.anchor?.word>0);
  link.textContent=t(resume?'Resume reading':'Read sample');
  if(resume)link.setAttribute('aria-label',t('Resume reading')+' · '+t('Page')+' '+Math.min(saved.page+1,FREE_PAGE_LIMIT));
  else link.removeAttribute('aria-label');
 }
}
function remember(){
 if(!selected||!reading)return;
 const state=readerState(),anchor=leafAnchor();
 if(state?.bndReader===selected.slug&&(state.bndReaderPage!==page||state.bndReaderMode!==mode||JSON.stringify(state.bndReaderAnchor||null)!==JSON.stringify(anchor))){
  history.replaceState({...state,bndReaderPage:page,bndReaderAnchor:anchor,bndReaderMode:mode,bndReaderPositions:modePositions},'');
 }
 if(mode==='art')return;
 const logical=anchor?.end?FREE_PAGE_LIMIT-1:anchor?.logical;
 bookmarks[selected.slug]={page:Number.isSafeInteger(logical)?logical:Math.min(page,Math.max(0,pages.length-1)),anchor:anchor?.end?null:anchor,mode,updatedAt:Date.now()};
 try{localStorage.setItem(bookmarkKey,JSON.stringify(bookmarks))}catch{}
 refreshBookmarks();
}
// The focus view only changes the available height. Keep the current leaf,
// and remember a scroll position clamped by the extra space.
const focusOffsets=new WeakMap();
function setFocus(on,relayout=true){
 const copy=relayout&&reading?sheet.querySelector('.sr-copy'):null,top=copy?.scrollTop||0;
 focused=on;root.toggleAttribute('data-reading-focus',on);
 focusBtn.setAttribute('aria-pressed',String(on));focusBtn.setAttribute('aria-label',t(on?'Exit focus reading':'Focus reading'));focusBtn.title=t(on?'Exit focus reading':'Focus reading');
 if(relayout&&reading){
  cached=null;
  if(desktopText()){reflowDesktop(true);draw();focusBtn.focus({preventScroll:true});return;}
  if(copy){
   const saved=focusOffsets.get(copy);
   makeScrollable(copy);
   copy.scrollTop=!on&&saved&&top===saved.clamped?saved.top:top;
   if(on)focusOffsets.set(copy,{top,clamped:copy.scrollTop});
   else focusOffsets.delete(copy);
  }
  focusBtn.focus({preventScroll:true});
 }
}
focusBtn.onclick=()=>{if(!busy)setFocus(!focused)};
refreshBookmarks();
let readerHash=null,historyClosing=false;
// Store each reader visit separately, including its exact page and mode.
function readerState(){
 const state=history.state;
 return state&&typeof state.bndReader==='string'&&/^[a-z0-9-]+$/.test(state.bndReader)&&state.bndReaderHash===location.hash?state:null;
}
function withoutReader(state){
 const copy={...(state||{})};for(const key of ['bndReader','bndReaderHash','bndReaderDepth','bndReaderPage','bndReaderAnchor','bndReaderMode','bndReaderPositions'])delete copy[key];return copy;
}
function baseReaderURL(){const url=new URL(location.href);url.searchParams.delete('read');url.searchParams.delete('skiptrailer');return url.pathname+url.search+url.hash}
function enterHistory(slug,kind){
 const prior=readerState(),url=new URL(location.href);
 if(kind==='restore'&&prior?.bndReader===slug)return;
 const depth=prior?(Number.isSafeInteger(prior.bndReaderDepth)&&prior.bndReaderDepth>0?prior.bndReaderDepth:1)+1:1;
 // A deep link gets a same-document catalogue entry underneath it, so Back
 // and the Books button never have to navigate to an unknown external page.
 if(!prior&&url.searchParams.has('read'))history.replaceState(withoutReader(history.state),'',baseReaderURL());
 if(url.searchParams.has('read'))url.searchParams.set('read',slug);
 const state={...withoutReader(history.state),bndReader:slug,bndReaderHash:location.hash,bndReaderDepth:depth};
 history.pushState(state,'',url.pathname+url.search+url.hash);
}
let catalogPromise=null,selected=null,chapter=null,paragraphs=[],headings=[],page=0,pages=[],mode='chapter',busy=false,reading=false,started=false,timer,resizeTimer,zoom=false,gesture=null,motion=null,raf=0,cached=null,gen=0,lastFocus=null,handledCloses=0;
function readCatalog(){return catalogPromise||(catalogPromise=jsonPreview(base+'reader-data.json?v=catalog42-20261228',a=>Array.isArray(a)&&a.length>0&&a.every(b=>typeof b.slug==='string'&&Array.isArray(b.illustrations))).catch(e=>{catalogPromise=null;throw e}))}
function updateSeries(list){
 const v=selected?.series,nav=$('sr-series');nav.hidden=!v;if(!v)return;
 $('sr-series-label').textContent=v.name+' · '+(v.number==null?t('Christmas special'):window.V6I18n?.lang==='ja'?t('Volume')+v.number+'巻':window.V6I18n?.lang==='zh'?'第'+v.number+t('Volume'):t('Volume')+' '+v.number);
 $('sr-series-all').href=v.path;$('sr-series-all').textContent=t('Entire series');
 for(const [key,id,label] of [['prev','sr-volume-prev','Previous volume'],['next','sr-volume-next','Next volume']]){
  const button=$(id),neighbor=list.find(b=>b.slug===v[key]);button.disabled=!neighbor;
  button.replaceChildren(el('span','sr-volume-direction',t(label)));if(neighbor){const short=neighbor.title.replace(/^LATITUDE 91° — /,'').replace(/^Moki & Pip — /,'');button.append(el('strong','sr-neighbor-title',short))}button.title=neighbor?.title||'';
  button.onclick=()=>{if(neighbor)transitionReader(neighbor.slug)};
 }
}
function readChapter(slug){return window.BNDBookTrailer?.chapter(slug)||jsonPreview(base+'chapters/'+slug+'.json?v='+ (slug==='moki-pip-the-last-christmas-light'?'christmas-art-20261225':'free15-r2'),c=>!!c&&Array.isArray(c.pages)&&c.pages.some(p=>typeof p==='string'&&p.trim()))}
const imagePath=s=>String(s||'').replace(/^\.\//,'/');
function fallbackBook(slug){if(/^[a-z0-9-]+$/.test(slug))location.assign('/books/'+slug+'/#opening-excerpt')}
function el(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
// Verified editorial boundaries for excerpts whose PDF extraction split or fused
// the chapter title, imprint or setting with narrative text. Nothing is removed
// from the source; consume an exact prefix, or leave the original parsing intact.
const editorialIntros={
 "the-last-step-the-first-trace": {
  "heading": ["CHAPTER 1","THE TRACE","When the Story Disappears but the Feeling Remains"],
  "lead": ["The photograph inside us"]
 },
 "vareth": {
  "heading": [
   "CHAPTER ONE —",
   "THE PERFECT ORDER"
  ]
 },
 "my-genius-partner-is-terror": {
  "heading": [
   "CHAPTER 1 -",
   "I FOUND A GENIUS"
  ]
 },
 "mufilo": {
  "heading": [
   "CHAPTER ONE",
   "THE BEAUTY OF ORDINARY DAYS"
  ],
  "lead": [
   "Hanamori, Japan"
  ]
 },
 "the-13th-10-03": {
  "heading": [
   "CHAPTER ONE —",
   "THE HIDDEN SYSTEM"
  ],
  "lead": [
   "Switzerland — February 2211"
  ]
 },
 "fuck-earth": {
  "front": [
   "FUCK...EARTH!"
  ],
  "heading": [
   "CHAPTER ONE",
   "ADAPTATION"
  ]
 },
 "return-to-the-first-age": {
  "front": [
   "RETURN TO THE FIRST AGE"
  ],
  "heading": [
   "CHAPTER 1 -",
   "EXHAUSTED"
  ]
 },
 "thareon": {
  "front": [
   "LATITUDE 91",
   "THAREON — VOLUME VII"
  ],
  "heading": [
   "CHAPTER ONE",
   "THE CITY THAT FELL NINETY-ONE CENTIMETRES"
  ]
 },
 "karveth": {
  "front": [
   "LATITUDE 91",
   "KARVETH"
  ],
  "heading": [
   "CHAPTER ONE",
   "THE EIGHTH BELL"
  ]
 },
 "the-universe-that-died-twice": {
  "front": [
   "PART ONE — THE SHIP IN THE DARK"
  ],
  "heading": [
   "CHAPTER ONE",
   "The Ninth Mass"
  ]
 },
 "le-code-de-letincelle": {
  "heading": [
   "CHAPITRE 1 —",
   "L’ÉTINCELLE"
  ],
  "lead": [
   "ALIN ALEX CALUGARU"
  ]
 },
 "zidarun-duat": {
  "heading": [
   "CHAPTER I",
   "THE SILENT INTERVAL"
  ],
  "lead": [
   "October 17, 2186"
  ]
 },
 "christmas-uninvited": {
  "heading": [
   "1 |",
   "A Bird in the Hand"
  ]
 },
 "moki-and-the-flower-on-the-hill": {
  "heading": [
   "Chapter 1:",
   "Too Small for Everything"
  ]
 }
};
let editorialFront=[],editorialLead=[];
function verifiedIntro(raw,slug){
 const spec=editorialIntros[slug];if(!spec)return null;
 const queue=raw.slice();
 for(const part of [...(spec.front||[]),...spec.heading,...(spec.lead||[])]){
  const words=part.split(/\s+/);let at=0;
  while(at<words.length){
   if(!queue.length)return null;
   const source=queue[0],tokens=[...source.matchAll(/\S+/g)],take=Math.min(tokens.length,words.length-at);
   if(!take||tokens.slice(0,take).some((token,i)=>token[0]!==words[at+i]))return null;
   at+=take;
   if(take===tokens.length)queue.shift();
   else queue[0]=source.slice(tokens[take].index);
  }
 }
 return {raw:queue,front:spec.front||[],headings:spec.heading,lead:spec.lead||[]};
}
function textParts(){
 let raw=(chapter?.pages||[]).filter(x=>typeof x==='string'&&x.trim()).flatMap(s=>s.split(/\n\s*\n/)).map(s=>s.trim()).filter(Boolean);
 headings=[];editorialFront=[];editorialLead=[];
 const verified=verifiedIntro(raw,selected?.slug);
 if(verified){raw=verified.raw;headings=verified.headings;editorialFront=verified.front;editorialLead=verified.lead;}
 else if(raw.length&&/^(CHAPTER|CHAPITRE|SECTION)\b/i.test(raw[0])&&raw[0].length<100){headings.push(raw.shift());if(raw.length&&raw[0].length<90&&(!/[.!?]$/.test(raw[0])||raw[0]===raw[0].toUpperCase()))headings.push(raw.shift());while(raw.length&&headings.length<3&&raw[0].length<35&&raw[0]===raw[0].toUpperCase()&&!/[.!?]$/.test(raw[0])){if(headings.length===1)headings.push(raw.shift());else headings[1]+=' '+raw.shift()}}
 // Some PDF excerpts contain wrapped lines; keep the original words while joining obvious continuations.
 paragraphs=[];
 for(const text of raw){
  const prior=paragraphs.at(-1),continuation=prior&&prior.length>35&&!/[.!?…:;”"’)]$/.test(prior)&&/^[a-zà-ÿ]/.test(text);
  if(continuation)paragraphs[paragraphs.length-1]=prior+' '+text;else paragraphs.push(text);
 }
}
function content(target,index,items){
 target.replaceChildren();const copy=el('div','sr-copy');target.append(copy);
 if(index===0&&root.dataset.moodOrigin)copy.append(moodMark());
 if(index===0&&headings.length){
  for(const line of editorialFront)copy.append(el('p','sr-chapter',line));
  copy.append(el('p','sr-chapter',headings[0]));
  if(selected.slug==='the-last-step-the-first-trace'&&editorialLead.length){
   copy.append(el('h1','sr-trace-title',headings[1]),el('p','sr-subtitle',headings[2]),el('p','sr-subhead',editorialLead[0]));
  }else{
   if(headings.length>1)copy.append(el('h1',null,headings.slice(1).join(' ')));
   for(const line of editorialLead)copy.append(el('p',null,line));
  }
 }
 for(const txt of items)copy.append(el('p',null,txt));
 return copy;
}
function makeBalanced(paras){
 // Divide a short authentic excerpt into nonempty reading leaves, preserving
 // every word, order and paragraph boundary. Prefer a nearby sentence break.
 const tokens=paras.flatMap(p=>p.split(/\s+/).filter(Boolean).map((word,i)=>({word,start:i===0}))),result=[];
 const count=Math.min(FREE_PAGE_LIMIT,tokens.length);
 let offset=0;
 for(let i=0;i<count;i++){
  const remaining=count-i,ideal=(tokens.length-offset)/remaining;
  const target=Math.round(ideal),lo=Math.max(1,Math.floor(ideal*.8)),hi=Math.min(tokens.length-offset-(remaining-1),Math.ceil(ideal*1.2));
  let length=remaining===1?tokens.length-offset:Math.max(1,Math.min(hi,target)),best=Infinity;
  if(remaining>1)for(let k=lo;k<=hi;k++){
   const boundary=tokens[offset+k]?.start,terminal=/[.!?…][”"’')\]]*$/.test(tokens[offset+k-1]?.word||'');
   if(!boundary&&!terminal)continue;
   const score=Math.abs(k-ideal)+(boundary?0:1.5);
   if(score<best){best=score;length=k}
  }
  const items=[];
  for(const item of tokens.slice(offset,offset+length)){
   if(item.start||!items.length)items.push(item.word);else items[items.length-1]+=' '+item.word;
  }
  if(items.length)result.push(items);offset+=length;
 }
 return result;
}
// Preserve the 15 logical preview leaves, then subdivide only overflowing leaves.
// This uses the exact rendered heading, font, margins and reading-scene geometry.
function desktopTextCopy(target,n,p){
 if(!p.exact)return content(target,n,p.items);
 target.replaceChildren();const copy=el('div','sr-copy sr-preserved'),para=el('p',null,p.text);
 copy.append(para);target.append(copy);copy.style.justifyContent='flex-start';return copy;
}
function desktopPageLayout(){
 if(!desktopText())return;
 if(!desktopLeaves){desktopLeaves=chapter?.preserve_page_breaks?chapter.pages.slice(0,FREE_PAGE_LIMIT).map(text=>({text,exact:true})):makeBalanced(paragraphs).map(items=>({items}));}
 root.setAttribute('data-desktop-pagination','');
 measure.style.removeProperty('--font-size');
 const output=[];
 for(const [logical,source] of desktopLeaves.entries()){
  const blocks=source.exact?[source.text]:source.items;
  const tokens=blocks.flatMap((text,i)=>Array.from(text.matchAll(/\S+/gu),m=>({i,start:m.index,end:m.index+m[0].length})));
  const count=tokens.length;
  function candidate(from,to){
   // Reuse the complete leaf when possible; split only on real word boundaries.
   if(from===0&&to===count)return {...source,logical,from,to};
   const pieces=[];
   for(let j=from;j<to;){const first=tokens[j];let k=j+1;while(k<to&&tokens[k].i===first.i)k++;pieces.push(blocks[first.i].slice(first.start,tokens[k-1].end));j=k;}
   return source.exact?{text:pieces.join('\n\n'),exact:true,logical,from,to}:{items:pieces,logical,from,to};
  }
  let from=0,part=0;
  const fits=p=>{const c=desktopTextCopy(measure,logical===0&&part===0?0:1,p);return c.clientHeight>0&&c.scrollHeight<=c.clientHeight+1};
  if(!count){output.push(candidate(0,0));continue}
  while(from<count){
   const whole=candidate(from,count);
   if(fits(whole)){output.push(whole);break}
   let lo=from,hi=count-1;
   while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(fits(candidate(from,mid)))lo=mid;else hi=mid-1;}
   // A tall chapter heading may occupy its own screen. Do not lose or repeat any body word.
   if(lo===from&&logical===0&&part===0&&!source.exact&&fits(candidate(from,from))){output.push(candidate(from,from));part++;continue;}
   // On an extraordinarily short window a single word/heading may not fit. Keep it accessible rather than clip it.
   if(lo===from){whole.safetyScroll=true;output.push(whole);break;}
   else {
    // Prefer a nearby paragraph or complete sentence without wasting usable space.
    let end=lo;const near=Math.max(from+1,lo-Math.min(10,Math.floor((lo-from)*.12)));
    for(let k=lo;k>=near;k--){const a=tokens[k-1],b=tokens[k];if(a.i!==b?.i||/[.!?…][”"’')\]]*$/.test(blocks[a.i].slice(a.start,a.end))){end=k;break}}
    lo=end;output.push(candidate(from,lo));
   }
   from=lo;part++;
  }
 }
 measure.replaceChildren();pages=output;
 desktopLayoutKey=desktopGeometry();
}
function desktopGeometry(){
 const r=book.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),zoom,focused,root.dataset.readerTheme,root.dataset.moodOrigin,root.hasAttribute('data-live-reading')].join('|');
}
function reflowDesktop(force=false){
 if(!desktopText())return false;
 const anchor=leafAnchor(),fallback=page;
 if(force||!desktopLeaves||desktopLayoutKey!==desktopGeometry()){desktopPageLayout();page=anchorPage(anchor,fallback,true);}
 return true;
}
function paginate(){
 root.toggleAttribute('data-desktop-pagination',desktopText());
 if(desktopText()){desktopPageLayout();return;}
 if(mode==='art'){pages=selected.illustrations.slice(0,ART_PAGE_LIMIT).map(src=>({src:imagePath(src),text:''}));return}
 if(chapter?.facsimile?.length){pages=chapter.facsimile.slice(0,FREE_PAGE_LIMIT).map((src,i)=>({src:imagePath(src),text:chapter.pages[i]||''}));return}
 if(chapter?.preserve_page_breaks){pages=chapter.pages.slice(0,FREE_PAGE_LIMIT).map(text=>({text,exact:true}));return}
 measure.style.setProperty('--font-size','clamp(17px,2.4vmin,22px)');const queue=paragraphs.slice(),all=[];
 for(let i=0;i<FREE_PAGE_LIMIT;i++){
  const current=[],c=content(measure,i,current),fits=()=>c.scrollHeight<=c.clientHeight+1;
  while(queue.length){const full=queue[0],p=el('p',null,full);c.append(p);
   if(fits()){current.push(full);queue.shift();continue}
   const words=full.split(/\s+/);let lo=0,hi=words.length;
   while(lo<hi){const m=Math.ceil((lo+hi)/2);p.textContent=words.slice(0,m).join(' ');if(fits())lo=m;else hi=m-1}
   if(lo<Math.min(7,words.length)&&current.length){p.remove();break}
   if(lo>0){let piece=words.slice(0,lo).join(' ');if(i===FREE_PAGE_LIMIT-1){const sentence=piece.match(/^(.*[.!?…][”"’)]*)/);if(sentence)piece=sentence[1]}current.push(piece);queue[0]=words.slice(lo).join(' ');if(!queue[0])queue.shift()}
   else if(!current.length){current.push(words[0]);queue[0]=words.slice(1).join(' ')}
   break
  }
  if(current.length)all.push(current);
 }
 pages=(all.length<FREE_PAGE_LIMIT?makeBalanced(paragraphs):all).map(items=>({items}));
 measure.replaceChildren();
}
function promo(target){
 target.replaceChildren();const p=el('div','sr-promo'),title=el('h1',null,t('Continue reading')),wrap=el('div','sr-cover-wrap'),im=el('img');
 im.src=base+'covers/'+selected.slug+'.webp';im.alt="Cover of "+selected.title+" by Alin Alex Călugăru"+(typeof selected.genre==="string"&&selected.genre.includes(" · ")?" — "+selected.genre.split(" · ").slice(1).join(" · "):"");wrap.append(im);
 const edition=el('p','sr-edition',selected.genre||selected.title),purchase=el('div','sr-purchase');
 const add=(url,label,cls='')=>{if(!url||!/^https:\/\//.test(url))return;const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.amazonOriginalEdition='';purchase.append(a)};
 const editions=(selected.editions?.length?selected.editions:[{url:selected.buy,format:''}]).filter(e=>e.url&&/^https:\/\//.test(e.url));
 const domains={us:'com',gb:'co.uk',ca:'ca',au:'com.au',ie:'ie',in:'in',sg:'sg',za:'co.za',be:'com.be',br:'com.br',eg:'eg',fr:'fr',de:'de',it:'it',jp:'co.jp',mx:'com.mx',nl:'nl',pl:'pl',sa:'sa',es:'es',se:'se',tr:'com.tr',ae:'ae'};
 let chosen='auto';try{chosen=sessionStorage.getItem('bnd-amazon-store')||'auto'}catch{}
 const lang=(navigator.language||'en').toLowerCase().split('-'),region=domains[lang[1]]?lang[1]:({fr:'fr',de:'de',es:'es',it:'it',ja:'jp',pt:'br',nl:'nl',pl:'pl',sv:'se',tr:'tr'}[lang[0]]||'us');
 const domain=domains[chosen==='auto'||(!domains[chosen]&&chosen!=='original')?region:chosen];
 const marketOf=e=>{try{return new URL(e.url).hostname.replace(/^www\./,'')}catch{return ''}};
 const isSearch=e=>{try{return new URL(e.url).pathname==='/s'||new URL(e.url).searchParams.has('k')}catch{return false}};
 const label=e=>t(isSearch(e)?'Find on Amazon':'Buy on Amazon')+(e.format?' · '+t(e.format):'');
 const matches=domain?editions.filter(e=>marketOf(e)==='amazon.'+domain):editions;
 // A verified edition is preferred within its actual marketplace. Otherwise
 // search the visitor's chosen marketplace; never assume cross-store ASIN availability.
 if(matches.length){matches.forEach((e,i)=>add(e.url,label(e),i===0?'sr-primary':''))}
 else if(domain&&editions.length){add('https://www.amazon.'+domain+'/s?k='+encodeURIComponent(selected.title+' Alin Alex Calugaru'),t('Find on Amazon')+'.'+domain,'sr-primary')}
 if(selected.google_play)add(selected.google_play,t('eBook on Google Play'));
 if(domain)for(const e of editions.filter(e=>!matches.includes(e))){
  const market=marketOf(e),original=window.BNDRefinement?.t('Original edition')||'Original edition';
  const suffix=(market.startsWith('amazon.')?' · Amazon.'+market.slice(7):'')+(e.format?' · '+t(e.format):'');
  add(e.url,original+suffix);
 }
 if(selected?.slug&&/^[a-z0-9-]+$/.test(selected.slug)){
  const reviewLink=el('a','sr-local',t('Reader reviews'));reviewLink.href='/books/'+selected.slug+'/#reader-reviews';reviewLink.target='_blank';reviewLink.rel='noopener noreferrer';reviewLink.setAttribute('aria-label',t('Reader reviews')+' — '+selected.title);purchase.append(reviewLink);
 }
 p.append(title,wrap,edition,purchase);window.BNDRefinement?.renderRelated(p,selected,slug=>transitionReader(slug,true));target.append(p)
}
// A larger type setting can turn a leaf into a keyboard-scrollable region.
function makeScrollable(copy){
 if(copy.scrollHeight<=copy.clientHeight+1)return;
 copy.style.overflowY='auto';copy.tabIndex=0;
 copy.setAttribute('role','region');copy.setAttribute('aria-labelledby','ir-title sr-counter');
}
// Decode only the requested illustrated page before exposing the direct reader.
async function prepareIllustration(src){
 const image=new Image();image.decoding='async';image.fetchPriority='high';image.src=imagePath(src);
 const decoded=image.decode().then(()=>true,()=>false);
 let timeout;
 const ready=await Promise.race([decoded,new Promise(done=>{timeout=setTimeout(()=>done(false),1600)})]);
 clearTimeout(timeout);
 return {image,ready,decoded};
}
function render(target,n,prepared){
 if(n>=pages.length){promo(target);return}
 const p=pages[n];if(p.src){
  const first=prepared?.image.getAttribute('src')===p.src;
  // The turning sheet already holds this image. Reuse it on commit.
  if(!first&&target.querySelector('.sr-picture img')?.getAttribute('src')===p.src)return;
  if(first&&!prepared.ready&&p.text){
   // Slow or unavailable illustrations retain the book's original page text.
   const copy=content(target,n,[p.text]);makeScrollable(copy);
   prepared.decoded.then(ok=>{
    if(ok&&root.open&&!busy&&copy.parentNode===target){
     retainFocus();prepared.ready=true;render(target,n,prepared);cached=null;
    }
   });
   return;
  }
  target.replaceChildren();const picture=el('div','sr-picture'),img=first?prepared.image:el('img');if(!first)img.src=p.src;img.alt=p.text||selected.title+' — '+t('Illustrations')+' '+(n+1);picture.append(img);target.append(picture);img.addEventListener('load',()=>{if(!busy&&target===sheet)cached=null},{once:true});img.addEventListener('error',()=>{if(p.text&&img.isConnected){makeScrollable(content(target,n,[p.text]));cached=null}},{once:true});return}
 if(desktopText()&&Number.isSafeInteger(p.logical)){const copy=desktopTextCopy(target,n,p);makeScrollable(copy);return}
 if(p.exact){target.replaceChildren();const copy=el('div','sr-copy sr-preserved'),para=el('p',null,p.text);copy.append(para);target.append(copy);let fs=parseFloat(getComputedStyle(copy).fontSize);while(!zoom&&copy.scrollHeight>copy.clientHeight+1&&fs>15){fs-=.5;copy.style.fontSize=fs+'px'}if(copy.scrollHeight>copy.clientHeight+1)copy.style.justifyContent='flex-start';makeScrollable(copy);return}
 makeScrollable(content(target,n,p.items));
}
// Resolve against the visible volume, including direct links and history restores.
const trailerButton=$('sr-trailer');
function syncTrailerButton(){
 const api=window.BNDBookTrailer;
 trailerButton.hidden=!(api?.watch && selected && api.has(selected.slug));
 if(trailerButton.hidden)return;
 const label=t('Watch trailer');
 trailerButton.querySelector('span').textContent=label;
 trailerButton.title=label;
 trailerButton.setAttribute('aria-label',label+' — '+selected.title);
}
let trailerVisit=null;
trailerButton.onclick=async()=>{
 if(!reading||busy||!root.open||trailerButton.hidden||!selected||trailerVisit)return;
 const offset=sheet.querySelector('.sr-copy')?.scrollTop,ticket=gen,position=page,view=mode;
 const visit=trailerVisit={resize:!!resizeTimer};
 clearTimeout(resizeTimer);resizeTimer=0;
 let returned;
 try{returned=await window.BNDBookTrailer.watch(selected.slug,trailerButton)}
 finally{trailerVisit=null}
 if(!returned||!root.open||ticket!==gen||position!==page||mode!==view)return;
 // Lay out the page once at the final orientation, before restoring its offset.
 if(visit.resize)resizeReader();
 const current=sheet.querySelector('.sr-copy');
 if(current&&offset!=null)current.scrollTop=offset;
};
function controls(){
 // Give the illustrated opening its emblem in the margin without shrinking the artwork.
 const label=$('sr-series-label'),mark=label.querySelector('.sr-mood-mark');
 if(root.dataset.moodOrigin&&chapter?.facsimile?.length&&mode==='chapter'&&page===0){
  if(!mark)label.prepend(moodMark());
 }else mark?.remove();
 const end=pages.length,active=document.activeElement;
 // Move focus before native disabled removes it from the dialog.
 const boundary=(active===prev&&page===0)||(active===next&&page>=end);
 const disabling=busy&&[trailerButton,font,themeBtn,focusBtn,modeBtn].includes(active);
 if(root.open&&reading&&(boundary||disabling))book.focus({preventScroll:true});
 prev.disabled=page===0;next.disabled=page>=end;
 for(const button of [prev,next]){
  if(busy)button.setAttribute('aria-disabled','true');else button.removeAttribute('aria-disabled');
 }
 trailerButton.disabled=busy;
 font.disabled=busy;themeBtn.disabled=busy;font.hidden=mode==='art'||!!chapter?.facsimile?.length;focusBtn.disabled=busy;modeBtn.disabled=busy;modeBtn.hidden=!selected?.illustrations?.length||!chapter;modeBtn.textContent=mode==='chapter'?t('Art'):t('Read');modeBtn.setAttribute('aria-label',modeBtn.textContent+' — '+t(mode==='chapter'?'Illustrations':'Read chapter'));
 // The edition panel follows the last page and is not part of the free excerpt.
 const atEnd=page>=end,position=atEnd?t('Continue reading'):(page+1)+' / '+end;
 counter.textContent=position;
 counter.setAttribute('aria-label',atEnd?position:t(mode==='art'?'Illustrations':'Page')+' '+position);
 bar.style.width=(atEnd?100:(page+1)/end*100)+'%';
}
// Keep independent bookmarks for the chapter and illustrations. Only numeric
// positions go into history. The current book's leaves stay in memory.
let modePositions={},modeLeaves={};
const scrollRegion=()=>sheet.querySelector('.sr-copy,.sr-promo');
function restoreScroll(top){
 const region=scrollRegion();
 if(region&&Number.isFinite(top))region.scrollTop=top;
}
function switchMode(which){
 if(busy||which===mode)return;
 modePositions[mode]={page,anchor:leafAnchor(),top:scrollRegion()?.scrollTop||0};
 modeLeaves[mode]=pages;
 mode=which;root.dataset.readerMode=which;
 if(desktopText())paginate();else if(modeLeaves[mode]){pages=modeLeaves[mode];root.removeAttribute('data-desktop-pagination')}else paginate();
 const saved=modePositions[mode];
 page=desktopText()?anchorPage(saved?.anchor,saved?.page||0,!saved?.anchor):Number.isSafeInteger(saved?.page)?Math.max(0,Math.min(saved.page,pages.length)):0;
 draw();restoreScroll(saved?.top);book.focus({preventScroll:true});
}
// A scrolled leaf no longer matches the previously painted page-turn texture.
sheet.addEventListener('scroll',()=>{cached=null},true);
function soundLabel(){const on=!!window.BNDGardenAudio?.enabled;sound.hidden=!window.BNDGardenAudio;sound.setAttribute('aria-pressed',String(on));sound.setAttribute('aria-label',window.BNDSoundPreference.name);sound.title=t(on?'Sound off':'Sound on')}
sound.onclick=()=>window.BNDGardenAudio?.toggle();
window.addEventListener('bnd:garden-playback',soundLabel);
  // Physical paper uses exactly the V6 cylindrical mesh and shadow renderer.
  // The face is rasterized from the real typeset DOM, not a generic page image.
  const rect=()=>{const r=book.getBoundingClientRect();return {W:r.width,H:r.height,w:r.width,h:r.height}};
  const density=()=>Math.min((navigator.deviceMemory||4)<=4?1.5:2,window.devicePixelRatio||1);
  function paintPaper(c,w,h){
    if(root.hasAttribute('data-live-reading')){paintLiveLeaf(c,w,h);return}
    const theme=root.dataset.readerTheme;
    if(root.dataset.readingPalette){
      // These two washes use the same positions and radii as the mood shelf.
      const css=getComputedStyle(root);
      c.fillStyle=css.getPropertyValue('--mp-paper').trim()||'#f8efd9';c.fillRect(0,0,w,h);
      const glow=css.getPropertyValue('--mp-glow').trim();
      if(glow)for(const [x,y,r] of [[1.1,1,.45],[-.15,.44,.54]]){
        c.save();c.translate(x*w,y*h);
        c.scale(Math.max(x,1-x)*w*Math.SQRT2,Math.max(y,1-y)*h*Math.SQRT2);
        const g=c.createRadialGradient(0,0,0,0,0,r);
        g.addColorStop(0,glow);g.addColorStop(1,glow+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      return;
    }
    c.fillStyle=theme==='night'?'#181c24':theme==='sepia'?'#eee0c2':'#f8efd9';c.fillRect(0,0,w,h);if(theme!=='paper')return;
    c.save();c.translate(w*.60,h*.05);c.scale(w*.76,h*.80);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(255,248,234,.80)');g.addColorStop(1,'rgba(255,248,234,0)');c.fillStyle=g;c.fillRect(-2,-2,4,4);c.restore();
    const edge=c.createLinearGradient(0,0,w,0);edge.addColorStop(0,'rgba(179,149,89,.14)');edge.addColorStop(Math.min(.2,11/w),'transparent');edge.addColorStop(Math.max(.8,1-13/w),'transparent');edge.addColorStop(1,'rgba(179,149,89,.065)');c.fillStyle=edge;c.fillRect(0,0,w,h);
  }
  function texture(blank=false){
    const r=rect(),dpr=density(),canvas=document.createElement('canvas');canvas.width=Math.round(r.w*dpr);canvas.height=Math.round(r.h*dpr);
    const c=canvas.getContext('2d');c.scale(dpr,dpr);paintPaper(c,r.w,r.h);if(blank)return canvas;
    const origin=sheet.getBoundingClientRect();
    const clip=(x)=>({x:x.left-origin.left,y:x.top-origin.top,w:x.width,h:x.height});
    const rounded=(b,radius)=>{c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,radius)};
    c.save();c.beginPath();c.rect(0,0,r.w,r.h);c.clip();
    const mark=sheet.querySelector('.sr-mood-mark');
    if(mark&&typeof Path2D==='function'){
      const b=clip(mark.getBoundingClientRect());
      c.save();c.translate(b.x,b.y);c.scale(b.w/48,b.h/26);
      c.strokeStyle=getComputedStyle(mark).color;c.lineWidth=1.25;c.lineCap='round';c.lineJoin='round';
      c.stroke(new Path2D(mark.firstChild.getAttribute('d')));c.restore();
    }
    for(const a of sheet.querySelectorAll('.sr-purchase a')){
      const s=getComputedStyle(a),b=clip(a.getBoundingClientRect());
      rounded(b,parseFloat(s.borderRadius)||0);c.fillStyle=s.backgroundColor;c.fill();
      if(parseFloat(s.borderTopWidth)>0){c.strokeStyle=s.borderTopColor;c.lineWidth=parseFloat(s.borderTopWidth);c.stroke();}
    }
    for(const img of sheet.querySelectorAll('img')){
      if(!img.complete||!img.naturalWidth)continue;const b=clip(img.getBoundingClientRect());
      c.save();c.shadowColor='#3e2d1750';c.shadowBlur=15;c.shadowOffsetX=4;c.shadowOffsetY=8;c.drawImage(img,b.x,b.y,b.w,b.h);c.restore();
    }
    for(const element of sheet.querySelectorAll('.sr-copy p,.sr-copy h1,.sr-promo h1,.sr-promo .sr-edition,.sr-purchase a')){
      const style=getComputedStyle(element);c.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      c.fillStyle=style.color;c.textBaseline='alphabetic';if('letterSpacing' in c)c.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
      const nodes=Array.from(element.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE);
      for(const node of nodes){
        const text=node.textContent,range=document.createRange(),lines=[];let line=null;
        for(const word of text.matchAll(/\S+/g)){
          range.setStart(node,word.index);range.setEnd(node,word.index+word[0].length);const b=range.getBoundingClientRect();
          if(!b.width)continue;const y=b.top;
          if(!line||Math.abs(y-line.top)>2){line={top:y,from:word.index,to:word.index+word[0].length};lines.push(line)}else line.to=word.index+word[0].length;
        }
        for(const l of lines){range.setStart(node,l.from);range.setEnd(node,l.to);const b=clip(range.getBoundingClientRect()),sample=text.slice(l.from,l.to);const metrics=c.measureText(sample);
          const ascent=metrics.fontBoundingBoxAscent||parseFloat(style.fontSize)*.8,descent=metrics.fontBoundingBoxDescent||parseFloat(style.fontSize)*.2;
          c.fillText(sample,b.x,b.y+(b.h-ascent-descent)/2+ascent);
          if(style.textDecorationLine.includes('underline')){c.strokeStyle=style.color;c.lineWidth=.8;c.beginPath();c.moveTo(b.x,b.y+b.h+1);c.lineTo(b.x+b.w,b.y+b.h+1);c.stroke()}
        }
      }
    }
    c.restore();return canvas;
  }
  // Keep the focus inside the modal when an active scroll region is replaced.
  function retainFocus(){
    if(sheet.contains(document.activeElement))book.focus({preventScroll:true});
  }
  function draw(prepared){
    retainFocus();render(sheet,page,prepared);controls();cached=null;remember();
    const current=page,job=++textureJob;
    if(!reduced.matches)requestAnimationFrame(()=>{if(job===textureJob&&root.open&&!busy&&current===page&&book.clientWidth>0)cached=texture()});
    // Only the following illustrated leaf is decoded, never the entire book.
    if(reading&&pages[page+1]?.src&&!slow()){const img=new Image();img.decoding='async';img.src=pages[page+1].src;}
  }
  function drawCurl(){
    if(!motion)return;const r=motion.r,d=density(),W=Math.round(r.W*d),H=Math.round(r.H*d);
    if(curl.width!==W||curl.height!==H){curl.width=W;curl.height=H}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,r.W,r.H);
    // Put the spine at the visible screen edge. The folded verso travels
    // out of view, while the actual next single page is uncovered below.
    const geometry={...r,x:motion.dir===1?-r.w:0,y:0};
    book.dataset.paperRenderer=BookPaper.draw(ctx,motion.front,motion.back,motion,geometry,motion.dir);
    if(motion.p>0&&motion.p<1)book.dataset.paperEngine=book.dataset.paperRenderer;
  }
  function prepareTurn(dir,grip=.86,automatic=false){
    if(busy||page+dir<0||page+dir>pages.length)return false;
    const r=rect();if(r.w<10||r.h<10)return false;
    // Capture the current page before replacing the underlying DOM.
    const front=(root.hasAttribute('data-live-reading')||sheet.querySelector("img")?texture():cached)||texture(),back=texture(true);
    motion={dir,grip,p:0,dy:0,automatic,r,front,back,top:scrollRegion()?.scrollTop};
    busy=true;curl.hidden=false;book.classList.add('sr-turning');drawCurl();
    retainFocus();sheet.inert=true;render(sheet,page+dir);controls();return true;
  }
  function finishTurn(dir,commit,progress=0){
    if(!motion)return;cancelAnimationFrame(raf);
    const state=motion,from=state.p,fromY=state.dy,end=commit?1:0,start=performance.now();
    const duration=reduced.matches?0:Math.max(170,Math.round(Math.abs(end-from)*850));
    function tick(now){
      if(motion!==state)return;
      const k=duration?Math.min(1,(now-start)/duration):1,ease=BookPaper.ease(k);
      state.p=from+(end-from)*ease;state.dy=state.automatic?-state.r.h*.20*Math.sin(Math.PI*state.p):fromY*(1-ease);
      drawCurl();
      if(k<1){raf=requestAnimationFrame(tick);return}
      if(commit)page+=dir;motion=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning');draw();
      if(!commit)restoreScroll(state.top);
    }
    if(duration)raf=requestAnimationFrame(tick);else tick(start);
  }
  function turn(dir){if(reduced.matches){if(!busy&&page+dir>=0&&page+dir<=pages.length){page+=dir;draw()}return}if(prepareTurn(dir,.86,true))finishTurn(dir,true,0)}
  book.addEventListener('pointerdown',e=>{if(!reading||busy||e.target.closest('a,button')||e.isPrimary===false||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dir:0,last:0,t:performance.now()};});
  // A native image or selection drag must not cancel an in-progress page turn.
  book.addEventListener('dragstart',e=>{if(gesture)e.preventDefault()});
  book.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.dir){
      if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
      if(Math.abs(dx)<15||Math.abs(dx)<Math.abs(dy)*1.3)return;
      const dir=dx<0?1:-1,grip=(gesture.y-book.getBoundingClientRect().top)/book.clientHeight;
      // Reduced motion still allows cancellation before the finger lifts.
      gesture.instant=reduced.matches;
      if(gesture.instant)book.classList.add('sr-turning');
      if(!gesture.instant&&!prepareTurn(dir,grip)){gesture=null;return}
      gesture.dir=dir;
      try{book.setPointerCapture(e.pointerId)}catch{}
    }
    const progress=Math.max(0,Math.min(.999,(-dx*gesture.dir)/(Math.max(1,book.clientWidth)*2)));
    gesture.last=progress;if(motion){motion.p=progress;motion.dy=dy;drawCurl()}
  });
  const endGesture=(e,cancel=false)=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const g=gesture;gesture=null;if(!g.dir)return;
    const distance=(g.x-e.clientX)*g.dir;
    const horizontal=distance>Math.abs(e.clientY-g.y)*1.3;
    const quick=performance.now()-g.t<420&&distance>35;
    const commit=!cancel&&horizontal&&(quick||distance>Math.min(96,book.clientWidth*.32));
    if(g.instant){book.classList.remove('sr-turning');if(commit)turn(g.dir)}
    else finishTurn(g.dir,commit,g.last);
  };
  book.addEventListener('pointerup',e=>endGesture(e));book.addEventListener('pointercancel',e=>endGesture(e,true));
  // Ignore implicit capture transferred from a paragraph or illustration.
  book.addEventListener('lostpointercapture',e=>{if(e.target===book)endGesture(e,true)});

function setupInk(){
 const raw=chapter?.pages||[],pieces=raw.flatMap(x=>String(x).split(/\n\s*\n/)).filter(Boolean);
 leafL.replaceChildren();leafR.replaceChildren();
 const h=el('strong',null,selected.title);leafL.append(h);
 for(const p of pieces.slice(0,4))leafL.append(el('p',null,p));
 for(const p of pieces.slice(4,9))leafR.append(el('p',null,p));
}
function renderTrack(time){if(!root.open||reading)return;if(started&&time>=OPEN_AT){enterReading();return}window.GardenBookTrack.render(movie,jacket,[leafL,leafR],time)}
function enterReading(){if(!root.open||reading)return;reading=true;clearTimeout(timer);timer=0;film.pause();opening.hidden=true;reader.inert=false;reader.removeAttribute('aria-hidden');root.dataset.readerMode=mode;syncLiveReading();if(desktopText()&&desktopGeometry()!==desktopLayoutKey){reflowDesktop();draw()}remember();book.focus({preventScroll:true})}
function armTimeout(){if(!timer&&root.open&&!reading&&!document.hidden)timer=setTimeout(enterReading,6500)}
for(const ev of ['waiting','stalled'])film.addEventListener(ev,armTimeout);
film.addEventListener('playing',()=>{if(!root.open||reading||document.hidden){film.pause();return}movie.classList.add('sr-playing');clearTimeout(timer);timer=0});
window.SurfaceTrack.follow(film,renderTrack);
film.addEventListener('timeupdate',()=>{if(started&&film.currentTime>=OPEN_AT)enterReading()});
film.addEventListener('ended',enterReading);film.addEventListener('error',enterReading);
async function open(slug,trigger,forceDirect=false,historyKind='new'){
 if(root.open||!(/^[a-z0-9-]+$/.test(slug)))return;const id=++gen;
 const chapterRequest=readChapter(slug).catch(()=>null);
 let list;try{list=await readCatalog()}catch{if(id===gen)fallbackBook(slug);return}if(id!==gen)return;
 selected=list.find(b=>b.slug===slug);if(!selected){fallbackBook(slug);return}updateSeries(list);
 lastFocus=trigger;chapter=await chapterRequest;
 if(id!==gen)return;if(!chapter&&!selected.illustrations?.length){fallbackBook(slug);return}
 coverImg.src=base+'covers/'+slug+'.webp';coverImg.alt="Cover of "+selected.title+" by Alin Alex Călugăru"+(typeof selected.genre==="string"&&selected.genre.includes(" · ")?" — "+selected.genre.split(" · ").slice(1).join(" · "):"");
 const restored=historyKind==='restore'?readerState():null,saved=bookmarks[slug],resume=saved?.mode!=='art'&&Number.isInteger(saved?.page)&&(saved.page>0||saved.anchor?.word>0);
 // The common book-opening film is portrait-only. Desktops enter the reader directly.
 const nativeDesktop=matchMedia('(min-width:540px) and (min-aspect-ratio:6/5)').matches;
 const direct=nativeDesktop||forceDirect||resume||trigger?.classList.contains('bnd-read-choice')||new URLSearchParams(location.search).get('skiptrailer')==='1'||reduced.matches||slow();
 let illustration;
 if(direct&&chapter?.facsimile?.length&&restored?.bndReaderMode!=='art'){
  const index=Number.isSafeInteger(restored?.bndReaderPage)?restored.bndReaderPage:resume?saved.page:0;
  if(chapter.facsimile[index]&&typeof Image.prototype.decode==='function'){
   illustration=await prepareIllustration(chapter.facsimile[index]);
   if(id!==gen)return;
  }
 }
 const coverReady=direct?false:await Promise.race([coverImg.decode().then(()=>true).catch(()=>false),new Promise(res=>setTimeout(()=>res(false),650))]);
 if(id!==gen)return;
 if(historyKind==='new'&&trigger?.matches('.bnd-mood-book,.bnd-mood-quote-open,.bnd-mood-featured')&&
    (!trigger.isConnected||!trigger.closest('#bnd-mood-dialog[open]')))return;
 window.BNDAssets?.hydrate(root);page=0;busy=false;reading=false;started=false;
 desktopLeaves=null;desktopLayoutKey='';modeLeaves={};modePositions={...restored?.bndReaderPositions};
 if(resume&&!modePositions.chapter)modePositions.chapter={page:saved.page,anchor:saved.anchor,top:0};
 mode=restored?.bndReaderMode==='art'&&selected.illustrations?.length?'art':chapter?'chapter':'art';textParts();zoom=preferences.zoom;setFocus(false,false);font.setAttribute('aria-pressed',String(zoom));
 root.style.setProperty('--font-size',zoom?'clamp(20px,2.9vmin,25px)':'clamp(17px,2.4vmin,22px)');root.dataset.readerMode='opening';$('ir-title').textContent=selected.title;$('sr-opening-title').textContent=selected.title;syncTrailerButton();
 sheet.lang=slug==='le-code-de-letincelle'?'fr':'en';setMoodOrigin(historyKind==='new'?trigger?.closest?.('#bnd-mood-dialog[open]')?.dataset.theme:readerState()?.bndMoodOrigin?.theme);applyTheme();$('sr-opening-back').textContent=t('Books');$('sr-skip').textContent=t('Skip opening');prev.textContent=t('Previous');next.textContent=t('Next');soundLabel();
 opening.hidden=false;reader.hidden=false;reader.inert=true;reader.setAttribute('aria-hidden','true');movie.classList.remove('sr-playing');film.pause();film.currentTime=0;film.playbackRate=1.28;
 readerHash=location.hash;root.showModal();enterHistory(slug,historyKind);paginate();if(restored&&Number.isSafeInteger(restored.bndReaderPage))page=desktopText()?anchorPage(restored.bndReaderAnchor,restored.bndReaderPage,!restored.bndReaderAnchor):Math.max(0,Math.min(restored.bndReaderPage,pages.length));else if(resume&&mode!=='art')page=desktopText()?anchorPage(saved.anchor,saved.page,!saved.anchor):Math.min(saved.page,Math.max(0,pages.length-1));draw(illustration);if(!direct&&coverReady){setupInk();renderTrack(0)}window.dispatchEvent(new Event('reader-open'));$('sr-opening-back').focus({preventScroll:true});
 if(direct||!coverReady||!chapter){enterReading();return}
 started=true;film.play().catch(enterReading);armTimeout()
}
window.openPhysicalReader=async function(slug,trigger){
 if(root.open||historyClosing||window.BNDReaderOpening)return;window.BNDReaderOpening=true;
 const ticket=gen;readCatalog().catch(()=>{});
 try{const proceed=!window.BNDBookTrailer||await window.BNDBookTrailer.beforeOpen(slug);if(proceed&&ticket===gen)await open(slug,trigger)}finally{window.BNDReaderOpening=false}
};
// Both series navigation and editorial recommendations belong to the same
// reader session. Block competing opens while data or the trailer loads.
async function transitionReader(slug,withTrailer=false){
 if(!root.open||busy||historyClosing||window.BNDReaderOpening||!selected||slug===selected.slug||!(/^[a-z0-9-]+$/.test(slug)))return;
 const origin=lastFocus,previous=selected.slug;
 window.BNDReaderOpening=true;remember();closeReader(true);const ticket=gen;
 try{
  const proceed=!withTrailer||!window.BNDBookTrailer||await window.BNDBookTrailer.beforeOpen(slug);
  if(ticket!==gen)return;
  if(proceed)await open(slug,origin,!withTrailer,'series');
  else await open(previous,origin,true,'restore');
 }finally{window.BNDReaderOpening=false}
}
function restoreOriginFocus(target,hash){
 const ticket=gen;setTimeout(()=>{
  if(ticket!==gen||root.open||location.hash!==hash||!target?.isConnected||target.closest('[inert],[hidden]')||!target.getClientRects().length)return;
  if(document.activeElement===document.body||document.activeElement===document.documentElement)target.focus({preventScroll:true});
 },0);
}
function cleanUp(keepHistory=false,fromNavigation=false){if(paletteDialog.open)paletteDialog.close();++gen;clearTimeout(timer);timer=0;cancelAnimationFrame(raf);motion=null;gesture=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning');film.pause();started=false;reading=false;stopLiveReading();window.dispatchEvent(new Event('reader-close'));if(!fromNavigation||!readerState())lastFocus?.focus?.({preventScroll:true});
 if(!keepHistory&&!fromNavigation){
  const state=readerState(),depth=state?.bndReaderDepth;
  if(Number.isSafeInteger(depth)&&depth>0){historyClosing=true;history.go(-depth)}
  else if(state||new URLSearchParams(location.search).has('read'))history.replaceState(withoutReader(history.state),'',baseReaderURL());
 }
}
function closeReader(keepHistory=false,fromNavigation=false){if(root.open){++handledCloses;root.close();cleanUp(keepHistory===true,fromNavigation)}}
root.addEventListener('close',()=>{if(handledCloses){--handledCloses;return}if(!root.open)cleanUp()});
root.addEventListener('cancel',e=>{e.preventDefault();closeReader()});$('sr-replay').onclick=closeReader;$('sr-opening-back').onclick=closeReader;$('sr-skip').onclick=enterReading;
prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);modeBtn.onclick=()=>switchMode(mode==='chapter'?'art':'chapter');
font.onclick=()=>{if(busy)return;
 const copy=sheet.querySelector('.sr-copy'),fraction=copy?copy.scrollTop/Math.max(1,copy.scrollHeight-copy.clientHeight):0;
 zoom=!zoom;root.style.setProperty('--font-size',zoom?'clamp(20px,2.9vmin,25px)':'clamp(17px,2.4vmin,22px)');font.setAttribute('aria-pressed',String(zoom));preferences.zoom=zoom;savePreferences();if(desktopText())reflowDesktop(true);else page=Math.min(page,pages.length);draw();
 const resized=sheet.querySelector('.sr-copy');
 if(resized&&fraction)resized.scrollTop=fraction*(resized.scrollHeight-resized.clientHeight);
};
root.addEventListener('keydown',e=>{
 if(trailerVisit||document.querySelector('#bnd-book-trailer[open]')||
    e.target.closest('audio,video,input,textarea,select,[role="slider"]')||e.target.isContentEditable)return;
 if(e.key==='Escape'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&root.open){e.preventDefault();e.stopPropagation();closeReader();return}if(!reading||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();turn(e.key==='ArrowRight'?1:-1)}});
window.addEventListener('resize',()=>{
 clearTimeout(resizeTimer);
 if(trailerVisit){trailerVisit.resize=true;return}
 resizeTimer=setTimeout(resizeReader,100);
});
function resizeReader(){
 resizeTimer=0;
 if(!root.open)return;
 // Desktop reflows the current logical word anchor; touch devices retain their existing leaf.
 const offset=motion?motion.top:scrollRegion()?.scrollTop;
 if(busy){cancelAnimationFrame(raf);motion=null;gesture=null;busy=false;curl.hidden=true;sheet.inert=false;book.classList.remove('sr-turning')}
 if(desktopText())reflowDesktop();
 draw();
 if(reading&&!desktopText())restoreScroll(offset);
 if(!reading)renderTrack(film.currentTime)
}
document.addEventListener('visibilitychange',()=>{if(!root.open||reading)return;if(document.hidden){clearTimeout(timer);timer=0;film.pause()}else if(started){armTimeout();film.play().catch(enterReading)}});
reduced.addEventListener?.('change',()=>{if(root.open&&!reading&&reduced.matches)enterReading()});
window.addEventListener('v6:language-ready',()=>{refreshBookmarks();if(!root.open||busy)return;syncTrailerButton();setMoodOrigin(root.dataset.moodOrigin);applyTheme();setFocus(focused,false);readCatalog().then(updateSeries).catch(()=>{});prev.textContent=t('Previous');next.textContent=t('Next');soundLabel();if(desktopText())reflowDesktop(true);draw()});
// Font loading and async toolbar/series changes can modify the measured height.
if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>{if(root.open&&reading&&desktopText()&&desktopGeometry()!==desktopLayoutKey&&!busy){clearTimeout(resizeTimer);resizeTimer=setTimeout(resizeReader,60)}});observer.observe(book);}
document.fonts?.addEventListener?.('loadingdone',()=>{if(root.open&&reading&&desktopText()&&!busy){reflowDesktop(true);draw()}});
function cancelOnNavigation(event){
 const target=readerState();
 if(event.type==='hashchange'&&target)return; // popstate owns managed reader entries
 historyClosing=false;
 const origin=lastFocus?.isConnected?lastFocus:null;
 const originHash=readerHash;
 // A new history entry can represent the same slug and page. Always cancel
 // pending turns and requests before restoring it, rather than guessing equality.
 if(root.open)closeReader(true,true);else ++gen;
 if(event.type==='popstate'&&target)open(target.bndReader,origin,true,'restore');
 else if(!target)restoreOriginFocus(origin,originHash);
}
window.addEventListener('hashchange',cancelOnNavigation);window.addEventListener('popstate',cancelOnNavigation);
const requestedBook=new URLSearchParams(location.search).get('read'),restoredReader=readerState();if(restoredReader&&(!requestedBook||restoredReader.bndReader===requestedBook))open(restoredReader.bndReader,null,true,'restore');else if(requestedBook&&/^[a-z0-9-]+$/.test(requestedBook))window.openPhysicalReader(requestedBook,null);
window.addEventListener('pagehide',()=>film.pause());
document.addEventListener('click',e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const link=e.target.closest('#published-book-title-link,#books-results a[data-reader-slug],#about a[href*="/books/"]');if(!link||root.open||e.defaultPrevented)return;const slug=link.dataset.readerSlug||new URL(link.href).pathname.split('/').filter(Boolean).pop();if(!slug)return;e.preventDefault();e.stopPropagation();window.openPhysicalReader(slug,link)});
})(),(() => {
 'use strict';
 const section=document.getElementById('latitude-atlas'), frame=document.getElementById('latitude-atlas-frame'), loading=document.getElementById('latitude-atlas-loading'), cta=document.getElementById('latitude-explore-link'), trailer=document.getElementById('latitude-trailer');
 if(!section||!frame||!loading)return;
 const books=new Set(['nodia','vareth','eradyn','zirat','latitude-91-inside-or-outside','kryvan','thareon','herythan','karveth','atherion','elyndar','lyranth','oryndal']);
 const route='#latitude-atlas';let loaded=false,requested=false,readerBusy=false,childTrigger=false;
 const active=()=>location.hash===route&&!section.inert;
 const send=(type,extra={})=>{if(loaded)frame.contentWindow?.postMessage({type,...extra},location.origin)};
 const prepareAtlas=()=>{if(requested)return;requested=true;loading.hidden=false;frame.loading='eager';frame.src=frame.dataset.src};
 window.BNDPrepareLatitudeAtlas=prepareAtlas;
 const sync=()=>{
  const on=active()&&!document.hidden&&!document.querySelector('#individual-reader[open]')&&!document.querySelector('#terra-trailer-dialog[open]')&&!readerBusy;
  if(active()&&!requested)prepareAtlas();
  send('v6:latitude:active',{active:on});
 };
 frame.addEventListener('load',()=>{if(!requested)return;loaded=true;frame.setAttribute('data-ready','');loading.hidden=true;sync()});
 window.addEventListener('v6:latitude:chapter',sync);window.addEventListener('hashchange',sync);window.addEventListener('bnd:terra-trailer-open',sync);window.addEventListener('bnd:terra-trailer-close',()=>{sync();if(active())send('v6:latitude:terra-closed')});document.addEventListener('visibilitychange',sync);
 trailer?.addEventListener('ended',()=>cta?.setAttribute('data-trailer-ended',''));
 trailer?.addEventListener('play',()=>cta?.removeAttribute('data-trailer-ended'));
 async function open(slug,trigger,fromChild=false){
  if(!active()||!books.has(slug)||readerBusy||document.querySelector('#individual-reader[open]'))return;
  if(typeof window.openPhysicalReader!=='function')return;
  readerBusy=true;childTrigger=fromChild;sync();
  try{await window.openPhysicalReader(slug,trigger)}finally{readerBusy=false;if(!document.querySelector('#individual-reader[open]')){childTrigger=false;sync()}}
 }
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow||!active()||!event.data||typeof event.data!=='object')return;
  const d=event.data;if(d.type==='v6:latitude:read'&&typeof d.slug==='string'&&books.has(d.slug))open(d.slug,frame,true);
  else if((d.type==='v6:latitude:terra'||d.type==='v6:latitude:noderra')&&!document.querySelector('#individual-reader[open]'))window.dispatchEvent(new CustomEvent('bnd:terra-trailer-request',{detail:{world:d.type==='v6:latitude:noderra'?'noderra':'terra'}}));
  else if(d.type==='v6:latitude:back'&&!document.querySelector('#individual-reader[open]'))window.v6Navigate?.('#literary-universe');
 });
 window.addEventListener('reader-open',()=>{if(active())sync()});
 // Forward and volume changes reopen the reader without another atlas click.
 // Resume the frame on every return and retain the original opener.
 window.addEventListener('reader-close',()=>{
  if(!active())return;
  readerBusy=false;sync();
  if(childTrigger)send('v6:latitude:reader-closed');
 });
 window.addEventListener('pagehide',()=>send('v6:latitude:active',{active:false}));
 sync();
})(),/* One explicit sound choice for both soundtracks, scoped to this browser tab. */
(() => {
 'use strict';
 let enabled=false;
 try{enabled=sessionStorage.getItem('bnd-sound-enabled')==='true';}catch{}
 window.BNDSoundPreference={
  isControl(target) {
   return !!target.closest?.('#sr-sound,#library-sound,#world-sound,#entrance-music,#bnd-mood-sound,.chapter-sound,.ir-sound,#sr-trailer,#bnd-book-trailer');
  },
  get name() {
   const names={en:'Sound',ro:'Sunet',fr:'Son',de:'Ton',es:'Sonido',it:'Audio',pt:'Som',nl:'Geluid',pl:'Dźwięk',sv:'Ljud',da:'Lyd',no:'Lyd',fi:'Ääni',ja:'サウンド',zh:'声音'};
   return names[document.documentElement.lang.split('-')[0]]||names.en;
  },
  get enabled(){return enabled;},
  set(value){
   enabled=!!value;
   try{sessionStorage.setItem('bnd-sound-enabled',String(enabled));}catch{}
   window.dispatchEvent(new CustomEvent('v6:audio-preference',{detail:{enabled}}));
  }
 };
})(),(() => {
  'use strict';
  const stage = document.getElementById('book');
  const button = document.getElementById('world-sound');
  if (!stage || !button) return;
  const audio = document.createElement('audio');
  audio.id = 'garden-music';
  audio.src = './audio/garden-afternoon.mp3';
  audio.preload = 'none';
  audio.loop = true;
  audio.volume = 0;
  stage.append(audio);
  let enabled = window.BNDSoundPreference?.enabled !== false, primed = false, activated = false, frame = 0, ticket = 0;
  const inGarden = () => stage.dataset.phase === 'world' || !!document.getElementById('individual-reader')?.open;
  const trailer = document.getElementById('latitude-trailer');
  const terraOpen = () => !!document.getElementById("terra-trailer-dialog")?.open;
  const trailerAudible = () => trailer && !trailer.paused && !trailer.ended && !trailer.muted && trailer.volume > 0;
  const wanted = () => activated && enabled && inGarden() && !document.hidden && !document.getElementById("bnd-book-trailer")?.open && !trailerAudible() && !terraOpen();
  const audible = () => wanted() && !audio.paused && !audio.muted && !audio.error;
  function label() {
    const playing = audible();
    // The reader is created before this audio element. Publish from the owner.
    window.dispatchEvent(new Event('bnd:garden-playback'));
    for (const control of [button, document.getElementById('library-sound')]) {
      if (!control) continue;
      const action = playing ? 'Sound off' : 'Sound on';
      const text = window.V6I18n?.t(action) || action;
      if (control.textContent !== text) control.textContent = text;
      control.setAttribute('aria-pressed', String(audible()));
    }
  }
  function fade(target) {
    cancelAnimationFrame(frame);
    const start = audio.volume, time = performance.now();
    function step(now) {
      const progress = Math.max(0, Math.min(1, (now - time) / (target ? 160 : 400)));
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * progress));
      if (progress < 1) frame = requestAnimationFrame(step);
      else if (!target) { audio.pause(); label(); }
    }
    frame = requestAnimationFrame(step);
  }
  async function sync() {
    const current = ++ticket;
    if (!wanted()) {
      if (document.hidden || document.getElementById('bnd-book-trailer')?.open || trailerAudible() || terraOpen()) { cancelAnimationFrame(frame); audio.pause(); audio.volume = 0; }
      else fade(0);
      label();
      return;
    }
    cancelAnimationFrame(frame);
    try {
      await audio.play();
      if (current !== ticket) return;
      if (!wanted()) { audio.pause(); label(); return; }
      fade(document.getElementById('individual-reader')?.open ? .16 : .26);
    } catch {
      if (current === ticket) enabled = false;
    }
    label();
  }
  // Unlock this media element inside the entrance gesture for mobile browsers.
  function prime(event) {
    if (!event.isTrusted) return;
    activated = true;
    // A sound control owns its click. Priming on the same down/key event
    // would start a restored track and immediately switch it off again.
    if (!enabled || window.BNDSoundPreference.isControl(event.target)) return;
    if (inGarden()) { if (!audible()) sync(); return; }
    if (primed || !event.isTrusted || !['intro', 'loading', 'opening'].includes(stage.dataset.phase)) return;
    primed = true;
    audio.volume = 0;
    audio.play().then(() => {
      if (wanted()) sync();
      else { audio.pause(); audio.currentTime = 0; }
    }).catch(() => {});
  }
  document.addEventListener('pointerdown', prime, {capture:true});
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') prime(event);
  }, {capture:true});
  window.BNDGardenAudio = {
    get enabled() { return audible(); },
    // A blocked autoplay leaves the requested state enabled but inaudible.
    // A deliberate Sound on click must start playback on its first gesture.
    toggle() { activated = true; window.BNDSoundPreference.set(!audible()); }
  };
  window.addEventListener('v6:audio-preference',event=>{enabled=event.detail.enabled;sync();});
  new MutationObserver(sync).observe(stage, {attributes:true, attributeFilter:['data-phase', 'data-view']});
  if (trailer) for (const event of ['play', 'pause', 'ended', 'volumechange']) trailer.addEventListener(event, sync);
  window.addEventListener('reader-open', sync);
  window.addEventListener('reader-close', sync);
  window.addEventListener('bnd:book-trailer-open', sync);
  window.addEventListener('bnd:terra-trailer-open', sync);
  window.addEventListener('bnd:terra-trailer-close', sync);
  window.addEventListener('bnd:book-trailer-close', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { ++ticket; cancelAnimationFrame(frame); audio.pause(); });
  audio.addEventListener('pause', label);
  for (const type of ['playing','error','ended','emptied']) audio.addEventListener(type, label);
  let wasMuted = audio.muted;
  audio.addEventListener('volumechange', () => {
    if (wasMuted === audio.muted) return;
    wasMuted = audio.muted;
    label();
  });
  window.addEventListener('v6:language-ready',label);
  label();
})(),(() => {
  'use strict';
  const stage = document.getElementById('book');
  const music = document.createElement('audio');
  music.id = 'entrance-track';
  music.src = './audio/books-never-die-remix.m4a';
  music.loop = true;
  music.preload = 'none';
  music.volume = .22;
  stage.append(music);
  const button = document.createElement('button');
  button.id = 'entrance-music';
  button.type = 'button';
  (document.getElementById('entrance-controls') || stage).append(button);
  // On phones the same toggle is a speaker icon. Its accessible name is
  // stable and aria-pressed announces the state. Keep text for wider layouts.
  const iconOnly = matchMedia(document.querySelector('link[href*="/assets/phone-scenes.css"]')?.media || 'not all');
  iconOnly.addEventListener('change', label);
  let enabled = false, userMuted = window.BNDSoundPreference?.enabled === false, activated = false, frame = 0, ticket = 0;
  const entrance = () => ['intro', 'loading', 'opening'].includes(stage.dataset.phase) && !document.getElementById('individual-reader')?.open && !document.getElementById('bnd-book-trailer')?.open;
  // The dialog is modal, so move a single accessible toggle to the active header.
  const moods = document.getElementById('bnd-mood-dialog');
  const moodSound = document.createElement('button');
  moodSound.type = 'button';
  moodSound.id = 'bnd-mood-sound';
  moodSound.innerHTML = '<svg aria-hidden="true" focusable="false" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M15.5 8a6 6 0 010 8M18 5a10 10 0 010 14"/><path class="silent" d="M16 10l5 5m0-5-5 5"/></svg>';
  function placeControl() {
    const header = moods.dataset.screen === 'choose' ? '.bnd-mood-heading' : '.bnd-mood-scene-nav';
    moods.querySelector(header+' .bnd-mood-close')?.before(moodSound);
  }
  if(moods) {
    placeControl();
    new MutationObserver(placeControl).observe(moods,{attributes:true,attributeFilter:['data-screen']});
  }
  function label() {
    const on = enabled && entrance() && !music.paused && !music.muted && !music.error;
    const action = window.V6I18n?.t(on ? 'Sound off' : 'Sound on') || (on ? 'Sound off' : 'Sound on');
    const caption = iconOnly.matches ? '' : action;
    if(button.textContent!==caption)button.textContent=caption;
    button.setAttribute('aria-label',window.BNDSoundPreference.name);
    if(iconOnly.matches)button.title = action;
    else button.removeAttribute('title');
    button.setAttribute('aria-pressed',String(on));
    moodSound.setAttribute('aria-pressed',String(on));
    moodSound.setAttribute('aria-label',window.BNDSoundPreference.name);
    moodSound.title = window.V6I18n?.t(on?'Sound off':'Sound on') || action;
  }
  for(const name of ['playing','pause','error','ended']) music.addEventListener(name,label);
  window.addEventListener('v6:language-ready',label);
  function stop(fadeOut = false) {
    ++ticket;
    cancelAnimationFrame(frame);
    if (!fadeOut || music.paused) { music.pause(); return; }
    const from = music.volume, start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / 400);
      music.volume = Math.max(0, Math.min(1, from * (1 - p)));
      if (p < 1) frame = requestAnimationFrame(step);
      else music.pause();
    }
    frame = requestAnimationFrame(step);
  }
  async function play() {
    if (!activated || !entrance() || document.hidden || userMuted) return;
    const current = ++ticket;
    cancelAnimationFrame(frame);
    music.volume = .22;
    try {
      await music.play();
      if (current !== ticket) return;
      if (!entrance() || document.hidden || userMuted) { music.pause(); return; }
      enabled = true;
    } catch {
      if (current !== ticket) return;
      enabled = false;
    }
    label();
  }
  button.onclick = moodSound.onclick = event => {
    event.stopPropagation();
    activated = true;
    window.BNDSoundPreference.set(!(enabled && !music.paused));
  };
  window.addEventListener('v6:audio-preference',event=>{
    userMuted=!event.detail.enabled;
    if(userMuted){enabled=false;stop();label();}
    else play();
  });
  function first(event) {
    if (!event.isTrusted) return;
    activated = true;
    if (enabled || userMuted || !entrance() || window.BNDSoundPreference.isControl(event.target)) return;
    play();
  }
  document.addEventListener('pointerdown', first, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') first(event);
  }, true);
  new MutationObserver(() => {
    if (!entrance()) stop(true);
    else if (!document.hidden && !userMuted) play();
  }).observe(stage, {attributes:true, attributeFilter:['data-phase']});
  for (const event of ['reader-open','bnd:book-trailer-open']) window.addEventListener(event,()=>stop());
  for (const event of ['reader-close','bnd:book-trailer-close']) window.addEventListener(event,()=>{if(entrance())play()});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (enabled && entrance()) play();
  });
  window.addEventListener('pagehide', () => stop());
  label();
  // The first deliberate gesture starts playback; loading the page downloads no audio.
})(),(()=>{"use strict";document.querySelectorAll(".catalog-buy").forEach(a=>a.addEventListener("click",e=>e.stopPropagation()));const sections=["about","contact","library-index"];let previous="";function reset(){const id=location.hash.slice(1);if(id===previous)return;if(previous=id,!sections.includes(id))return;const el=document.getElementById(id);el&&requestAnimationFrame(()=>{el.scrollTo({top:0,left:0,behavior:"instant"}),el.querySelectorAll(".sheet__scroll,.author-story,.aac-contact").forEach(n=>n.scrollTo({top:0,left:0,behavior:"instant"}))})}window.addEventListener("hashchange",reset),reset()})(),(()=>{const stage=document.querySelector(".stage");if(!stage)return;const wide=matchMedia("(min-width:1000px) and (min-height:600px) and (min-aspect-ratio:6/5)"),directory=document.querySelector(".site-directory"),anchor=document.createComment("Original mobile navigation position");directory&&directory.before(anchor);const scenery=document.createElement("div");scenery.className="v6-desktop-backdrop",scenery.setAttribute("aria-hidden","true");let scheduled=!1;function update(){if(scheduled=!1,!wide.matches)return scenery.remove(),delete document.body.dataset.surround,void(directory&&anchor.parentNode&&anchor.after(directory));scenery.isConnected||document.body.prepend(scenery),directory&&directory.parentNode!==document.body&&document.body.append(directory);const phase=stage.dataset.phase;let scene="none";if(phase&&"intro"!==phase){if("world"===phase){const view=stage.dataset.view;"published"===view?scene="books":"workshop"===view?scene="studio":"scene"===view&&(scene="#library-world"===location.hash?"library":"#literary-universe"===location.hash?"literary":"garden")}}else scene="entrance";document.body.dataset.surround=scene}function schedule(){scheduled||(scheduled=!0,requestAnimationFrame(update))}new MutationObserver(schedule).observe(stage,{attributes:!0,attributeFilter:["data-phase","data-view"]}),wide.addEventListener("change",schedule),window.addEventListener("hashchange",schedule),update()})(),/* One music control in the reader, connected to the existing shared player. */
(()=>{
 const reader=document.querySelector('#individual-reader');
 const audio=document.querySelector('#garden-music');
 if(!reader||!audio||!window.BNDGardenAudio)return;
 const button=document.createElement('button');
 button.type='button';button.className='ir-sound';
 if(!reader.hasAttribute('data-v6-single'))reader.querySelector('.ir-top').append(button);
 const stage=document.querySelector('.stage'),shared=document.createElement('button');
 shared.type='button';shared.className='chapter-sound';shared.hidden=true;stage.append(shared);
 const top=reader.querySelector('.ir-top')||reader.querySelector('.sr-reading-header'),bottom=reader.querySelector('.ir-nav')||reader.querySelector('.sr-navigation');
 function fitReader(){
  if(!reader.open||reader.hasAttribute('data-v6-single'))return;
  const a=Math.ceil(top.getBoundingClientRect().height),b=Math.ceil(bottom.getBoundingClientRect().height);
  const set=(name,value)=>{if(reader.style.getPropertyValue(name)!==value)reader.style.setProperty(name,value)};
  if(a>0)set('--reader-top',a+'px');
  if(b>0)set('--reader-bottom',b+'px');
  if(!matchMedia('(max-width:649px) and (orientation:portrait)').matches||reader.dataset.readerMode==='opening')return;
  // Keep the entire registered source frame intact. Only its placement changes.
  // The binding occupies y=430..1010 in the original 720x1280 photograph.
  const gap=12,height=reader.clientHeight,available=Math.max(1,height-a-b-gap*2);
  const width=Math.min(reader.clientWidth,available*720/(1010-430));
  const minTop=a+gap-430/720*width,maxTop=height-b-gap-1010/720*width;
  const offset=Math.max(minTop,Math.min(0,maxTop));
  set('--reader-mobile-frame-width',width.toFixed(2)+'px');
  set('--reader-mobile-frame-top',offset.toFixed(2)+'px');
 }
 const resize=new ResizeObserver(fitReader);
 resize.observe(top);resize.observe(bottom);resize.observe(reader);
 new MutationObserver(fitReader).observe(reader,{attributes:true,attributeFilter:['open','data-reader-mode']});
 window.addEventListener('resize',fitReader);
 window.visualViewport?.addEventListener('resize',fitReader);
 const t=s=>window.V6I18n?.t(s)||s;
 function label(){
  const playing=window.BNDGardenAudio.enabled;
  for(const control of [button,shared]){
   control.textContent=t(playing?'Sound off':'Sound on');
   control.setAttribute('aria-pressed',String(playing));
  }
 }
 for(const control of [button,shared])control.addEventListener('click',()=>{window.BNDGardenAudio.toggle();label()});
 function visibility(){
  const view=stage.dataset.view,published=view==='published';
  const visible=stage.dataset.phase==='world'&&!reader.open&&
   (['author','contact','workshop','reading','published','atlas'].includes(view)||location.hash==='#literary-universe');
  shared.hidden=!visible;stage.toggleAttribute('data-chapter-sound',visible);
  shared.classList.toggle('chapter-sound--published',published);
  const header=document.querySelector('.published-header');
  if(published&&header){if(shared.parentNode!==header)header.insertBefore(shared,header.lastElementChild)}
  else if(shared.parentNode!==stage)stage.append(shared);
  label();
 }
 new MutationObserver(visibility).observe(stage,{attributes:true,attributeFilter:['data-phase','data-view']});
 new MutationObserver(visibility).observe(reader,{attributes:true,attributeFilter:['open']});
 window.addEventListener('hashchange',visibility);
 for(const event of ['playing','pause','volumechange'])audio.addEventListener(event,label);
 window.addEventListener('reader-open',label);
 window.addEventListener('v6:language-ready',label);
 visibility();
})(),(()=>{"use strict";const markets={us:["United States","com"],gb:["United Kingdom","co.uk"],ca:["Canada","ca"],au:["Australia","com.au"],ie:["Ireland","ie"],in:["India","in"],sg:["Singapore","sg"],za:["South Africa","co.za"],be:["Belgium","com.be"],br:["Brazil","com.br"],eg:["Egypt","eg"],fr:["France","fr"],de:["Germany","de"],it:["Italy","it"],jp:["Japan","co.jp"],mx:["Mexico","com.mx"],nl:["Netherlands","nl"],pl:["Poland","pl"],sa:["Saudi Arabia","sa"],es:["Spain","es"],se:["Sweden","se"],tr:["Türkiye","com.tr"],ae:["United Arab Emirates","ae"]};let selected="auto";try{const saved=sessionStorage.getItem("bnd-amazon-store");(markets[saved]||"original"===saved)&&(selected=saved)}catch{}const region=(navigator.language||"").split("-")[1]?.toLowerCase();let autoMarket=markets[region]?region:{fr:"fr",de:"de",es:"es",it:"it",ja:"jp",pt:"br",nl:"nl",pl:"pl",sv:"se",tr:"tr"}[(navigator.language||"").split("-")[0]]||"us";const original=new WeakMap;let scheduled=!1;
 // A regional search is one action per book; actual edition links stay distinct.
 const suppressed=new Map();
 function restore(a){
  const before=suppressed.get(a);if(!before)return;
  if(before.display)a.style.setProperty('display',before.display,before.priority);
  else a.style.removeProperty('display');
  if(!before.hadStyle&&!a.getAttribute('style'))a.removeAttribute('style');
  suppressed.delete(a);
 }
 function deduplicate(links){
  const seen=new Map(),duplicates=new Set();
  for(const a of links){
   // Scope to a book card/reader or, on a standalone book page, its main content.
   const scope=a.closest('.catalog-info,.book-card,.card,#individual-reader')||a.closest('li')||a.closest('main')||a.parentElement;
   const url=new URL(a.getAttribute('href'),location.href);
   if(url.pathname!=='/s'||!url.searchParams.has('k'))continue;
   const key=url.hostname+'|'+url.searchParams.get('k');
   let keys=seen.get(scope);if(!keys){keys=new Set();seen.set(scope,keys);}
   if(keys.has(key)){duplicates.add(a);if(!suppressed.has(a)){
    suppressed.set(a,{display:a.style.getPropertyValue('display'),priority:a.style.getPropertyPriority('display'),hadStyle:a.hasAttribute('style')});
    a.style.setProperty('display','none','important');
   }}else keys.add(key);
  }
  for(const a of suppressed.keys())if(!duplicates.has(a))restore(a);
 }
function apply(){scheduled=!1;const market="auto"===selected?autoMarket:selected;const links=document.querySelectorAll('a[href*="amazon."]:not([data-amazon-original-edition]),a[href*="amzn.eu"]:not([data-amazon-original-edition])');links.forEach(a=>{const href=a.getAttribute("href");let saved=original.get(a);saved&&href===saved.last||(saved={url:href,label:a.textContent,last:href},original.set(a,saved));let next=saved.url,label=saved.label;if(markets[market]){const host="www.amazon."+markets[market][1],url=new URL(saved.url,location.href),title=function(a){return a.closest("#individual-reader")?document.querySelector("#ir-title")?.textContent:a.closest("li")?.querySelector(".catalog-title")?.textContent||a.closest(".card")?.querySelector("h2")?.textContent||document.querySelector("main h1")?.textContent||""}(a);if(url.hostname!==host&&url.hostname!==host.slice(4)){if(!title)return;next="https://"+host+"/s?k="+encodeURIComponent(title+" Alin Alex Calugaru"),label="Find on Amazon."+markets[market][1]}}saved.last=next,href!==next&&a.setAttribute("href",next),a.textContent!==label&&(a.textContent=label)}),deduplicate(links),document.querySelectorAll("[data-amazon-store]").forEach(s=>{s.value!==selected&&(s.value=selected);const automatic=s.querySelector('option[value="auto"]');if(automatic){const label="Auto · Amazon."+markets[autoMarket][1];automatic.textContent!==label&&(automatic.textContent=label)}})}function selector(){const label=document.createElement("label");label.className="amazon-market";const caption=document.createElement("span");caption.textContent="Amazon store",caption.title="Suggested from browser settings; choose another store if needed.";const select=document.createElement("select");select.dataset.amazonStore="",select.setAttribute("aria-label","Choose Amazon store"),select.add(new Option("Automatic — your country","auto")),select.add(new Option("Original edition link","original"));for(const[key,[country,domain]]of Object.entries(markets))select.add(new Option(country+" — Amazon."+domain,key));return select.value=selected,select.addEventListener("change",()=>{selected=select.value;try{sessionStorage.setItem("bnd-amazon-store",selected)}catch{}apply()}),label.append(caption,select),label}const catalogue=document.querySelector("#library-index .book-filters fieldset");catalogue&&catalogue.append(selector());const options=document.querySelector("#individual-reader .ir-options");options&&options.append(selector()),!document.querySelector("#book")&&document.querySelector('a[href*="amazon."]:not([data-amazon-original-edition]),a[href*="amzn.eu"]:not([data-amazon-original-edition])')&&document.querySelector("main")?.prepend(selector());new MutationObserver(()=>{scheduled||(scheduled=!0,queueMicrotask(apply))}).observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["href"]}),apply()})();
