/* Flexible printed paper — analytic cylindrical fold, the same geometry in
   both directions. The original paper coordinates are not stretched:
   the straight sheet is tangent to the circular bend, then tangent to its
   reflected verso. Only the free portion bends; the binding never moves.
   No prerecorded frames or CSS door rotations. */
window.BookPaper=(()=>{
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),ease=t=>t*t*(3-2*t);
 // Coordinates are measured away from the central gutter, for either leaf.
 // The fold axis is perpendicular to the pull vector. Its centre reflects
 // the grabbed edge towards the pointer (with room for the cylinder radius).
 function parameters(state,r){
   const {w,h}=r,p=clamp(state.p,0,1),dx=2*w*p,dy=clamp(state.dy||0,-h*.83,h*.83);
   const grip=clamp(state.grip??.86,0,1),gy=(grip-.5)*h;
   const maxAngle=Math.atan2(w*(1-p)*.67,h*.5);
   const angle=clamp(Math.atan2(-dy,Math.max(dx,1)),-maxAngle,maxAngle);
   const nx=Math.cos(angle),ny=Math.sin(angle);
   // Limit the crease so that even the upper and lower ends of the spine
   // remain physically attached. The radius tapers at both end states.
   const spine=Math.abs(ny)*h*.5;
   const mid=(w-dx*.5)*nx+(gy+dy*.5)*ny;
   const centre=Math.max(spine,mid);
   const limit=Math.max(.00002,2*(centre-spine)/Math.PI);
   const round=w*(.015+.195*Math.pow(Math.sin(Math.PI*p),.9));
   const radius=Math.min(round,limit);
   return {p,nx,ny,a:centre-Math.PI*radius/2,radius,grip};
 }
 function point(u,v,r,f,dir){
   const X=u*r.w,Y=(v-.5)*r.h,d=X*f.nx+Y*f.ny-f.a;
   let px=X,py=Y,z=0,nz=1,sn=0;
   if(d>0){
     const t=Math.min(Math.PI,d/f.radius);sn=Math.sin(t);nz=Math.cos(t);
     const along=-X*f.ny+Y*f.nx;
     const across=d>Math.PI*f.radius?f.a-(d-Math.PI*f.radius):f.a+f.radius*sn;
     px=f.nx*across-f.ny*along;py=f.ny*across+f.nx*along;
     z=f.radius*(1-nz);
   }
   return {x:r.x+r.w+dir*px,y:r.y+r.h/2+py-z*.105,z,nz,sn,u,v};
 }
 let gpu=null,attempted=false;
 function makeGPU(){
   if(attempted)return gpu;attempted=true;
   try{
     const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
     if(!gl)return null;
     const vert=`
       attribute vec2 uv; uniform vec2 size,page,origin,axis; uniform float crease,radius,dir;
       varying vec2 tex; varying vec3 normal;
       void main(){
         float X=uv.x*page.x,Y=(uv.y-.5)*page.y; vec2 q=vec2(X,Y);
         float d=dot(q,axis)-crease,z=0.,sn=0.,cs=1.;
         if(d>0.){
           float t=min(3.14159265,d/radius);sn=sin(t);cs=cos(t);
           vec2 tangent=vec2(-axis.y,axis.x);
           float across=d>3.14159265*radius?crease-(d-3.14159265*radius):crease+radius*sn;
           q=axis*across+tangent*dot(q,tangent);z=radius*(1.-cs);
         }
         vec2 screen=origin+vec2(dir*q.x,q.y-z*.105);
         gl_Position=vec4(screen.x/size.x*2.-1.,1.-screen.y/size.y*2.,-z/(page.x*2.),1.);
         tex=uv;normal=vec3(-dir*axis.x*sn,-axis.y*sn,cs);
       }`;
     const frag=`
       precision mediump float; varying vec2 tex; varying vec3 normal; uniform sampler2D face,verso; uniform float dir;
       void main(){
         vec3 N=normalize(normal);bool back=N.z<0.;
         float x=dir>0.?tex.x:1.-tex.x;if(back)x=1.-x;
         vec4 paper=back?texture2D(verso,vec2(x,tex.y)):texture2D(face,vec2(x,tex.y));
         if(back)N=-N;
         // Warm paper, gentle highlight on the rounded ridge, and darker
         // grazing angles rather than a uniform rectangular drop shadow.
         float diffuse=max(0.,dot(N,normalize(vec3(-.32,-.38,1.))));
         float shade=.74+.26*diffuse;
         float edge=pow(1.-abs(N.z),5.)*.064;
         gl_FragColor=vec4(paper.rgb*shade+vec3(edge,edge*.94,edge*.78),1.);
       }`;
     function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
     const pr=gl.createProgram();gl.attachShader(pr,shader(gl.VERTEX_SHADER,vert));gl.attachShader(pr,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(pr);
     if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
     const cols=112,rows=48,v=[],indices=[];
     for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)v.push(i/cols,j/rows);
     for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;indices.push(a,b,c,b,d,c)}
     const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
     const a=gl.getAttribLocation(pr,'uv');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
     const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
     const un={};for(const n of ['size','page','origin','axis','crease','radius','dir','face','verso'])un[n]=gl.getUniformLocation(pr,n);
     const textures=[gl.createTexture(),gl.createTexture()],last=[null,null];
     for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
     gl.uniform1i(un.face,0);gl.uniform1i(un.verso,1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
     function render(front,back,r,f,dir,dpr){
       const W=Math.round(r.W*dpr),H=Math.round(r.H*dpr);
       if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
       gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
       gl.useProgram(pr);
       for(const [i,im] of [front,back].entries()){
         gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);
         if(last[i]!==im){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);last[i]=im}
       }
       gl.uniform2f(un.size,r.W,r.H);gl.uniform2f(un.page,r.w,r.h);gl.uniform2f(un.origin,r.x+r.w,r.y+r.h/2);
       gl.uniform2f(un.axis,f.nx,f.ny);gl.uniform1f(un.crease,f.a);gl.uniform1f(un.radius,f.radius);gl.uniform1f(un.dir,dir);
       gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);return canvas;
     }
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null});
     gpu={render};return gpu;
   }catch(e){console.warn('Paper WebGL unavailable; using the same cylindrical geometry in Canvas.',e.message);return null}
 }
 // The software path draws the two flat portions once and then maps
 // narrow tangent strips of the cylinder. This avoids thousands of tiny
 // triangle rasterisations per frame on devices without the GPU renderer.
 function fallback(ctx,front,back,r,f,dir){
   const {w,h}=r,{nx,ny,a,radius}=f,g=r.x+w,cy=r.y+h/2;
   const source=[{X:0,Y:-h/2},{X:w,Y:-h/2},{X:w,Y:h/2},{X:0,Y:h/2}];
   const dot=q=>q.X*nx+q.Y*ny;
   const corners=source.map(dot),lo=Math.min(...corners),hi=Math.max(...corners);
   function clip(poly,k,above){
     const result=[];for(let i=0;i<poly.length;i++){
       const q=poly[i],z=poly[(i+1)%poly.length],dq=dot(q)-k,dz=dot(z)-k;
       const inside=above?dq>=0:dq<=0,other=above?dz>=0:dz<=0;
       if(inside)result.push(q);
       if(inside!==other){const t=dq/(dq-dz);result.push({X:q.X+(z.X-q.X)*t,Y:q.Y+(z.Y-q.Y)*t})}
     }return result;
   }
   function curve(s){
     const d=s-a;if(d<=0)return [s,0];
     if(d>=Math.PI*radius)return [a-(d-Math.PI*radius),2*radius];
     return [a+radius*Math.sin(d/radius),radius*(1-Math.cos(d/radius))];
   }
   function strip(left,right,verso,shade,pad=.22){
     if(right<=lo||left>=hi||right-left<1e-6)return;
     // Small subpixel overlap only along adjacent strips, never outside the
     // original rectangular sheet, so printed lines remain continuous.
     const poly=clip(clip(source,left-pad,true),right+pad,false);if(poly.length<3)return;
     const [a0,z0]=curve(left),[a1,z1]=curve(right),m=(a1-a0)/(right-left),mZ=(z1-z0)/(right-left);
     function map(X,Y){const s=X*nx+Y*ny,t=-X*ny+Y*nx,c=a0+m*(s-left),z=z0+mZ*(s-left);return [g+dir*(nx*c-ny*t),cy+ny*c+nx*t-z*.105]}
     // A source-space affine map for this tangent strip; flip only the
     // texture coordinate of the verso, not the paper geometry.
     const mirrored=dir===1?verso:!verso,tx=mirrored?w:0,sg=mirrored?-1:1,A=map(tx,-h/2),B=map(tx+sg,-h/2),C=map(tx,-h/2+1);
     const M=[B[0]-A[0],B[1]-A[1],C[0]-A[0],C[1]-A[1],A[0],A[1]];
     if(Math.abs(M[0]*M[3]-M[1]*M[2])<.00003)return;
     ctx.save();ctx.beginPath();
     poly.forEach((q,i)=>{const [x,y]=map(q.X,q.Y);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.clip();ctx.transform(...M);
     ctx.drawImage(verso?back:front,0,0,w,h);
     if(shade>.002){ctx.fillStyle='rgba(62,43,22,'+shade+')';ctx.fillRect(0,0,w,h)}
     ctx.restore();
   }
   strip(lo-1,a,false,0);
   const segments=72;
   for(let i=0;i<segments;i++){
     const left=a+Math.PI*radius*i/segments,right=a+Math.PI*radius*(i+1)/segments,theta=Math.PI*(i+.5)/segments;
     strip(left,right,theta>Math.PI/2,.22*(1-Math.abs(Math.cos(theta))));
   }
   strip(a+Math.PI*radius,hi+1,true,0);
 }
 function shadow(ctx,r,f,dir){
   // An elevated surface casts a soft shadow in the direction of the
   // garden light. Trace its actual projected outline in paper coordinates.
   const pts=[],n=48;
   for(let i=0;i<=n;i++)pts.push(point(i/n,0,r,f,dir));
   for(let i=1;i<=n;i++)pts.push(point(1,i/n,r,f,dir));
   for(let i=n-1;i>=0;i--)pts.push(point(i/n,1,r,f,dir));
   for(let i=n-1;i>0;i--)pts.push(point(0,i/n,r,f,dir));
   ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w*2,r.h);ctx.clip();ctx.beginPath();
   pts.forEach((q,i)=>{const x=q.x+q.z*.24,y=q.y+q.z*.37;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();
   ctx.shadowColor='rgba(52,35,18,.40)';ctx.shadowBlur=Math.max(3,r.w*.042);ctx.fillStyle='rgba(52,35,18,'+(.085+.12*Math.sin(Math.PI*f.p))+')';ctx.fill();ctx.restore();
 }
 function draw(ctx,front,back,state,r,dir=1){
   if(typeof state==='number')state={p:state};
   const p=clamp(state.p,0,1),g=r.x+r.w;
   if(p<=.0001){ctx.drawImage(front,dir===1?g:g-r.w,r.y,r.w,r.h);return 'flat'}
   if(p>=.9999){ctx.drawImage(back,dir===1?g-r.w:g,r.y,r.w,r.h);return 'flat'}
   const f=parameters(state,r);shadow(ctx,r,f,dir);
   const engine=makeGPU();
   if(engine){try{ctx.drawImage(engine.render(front,back,r,f,dir,Math.min(2,devicePixelRatio||1)),0,0,r.W,r.H);return 'webgl'}catch(e){gpu=null}}
   fallback(ctx,front,back,r,f,dir);return 'canvas';
 }
 return {draw,ease,parameters,point};
})();
