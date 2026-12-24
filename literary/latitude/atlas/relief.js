/* Native WebGL terrain renderer. All seven levels are separately transformed 3D meshes.
   Seven individual terrain profiles derived from the author’s geography brief. Coastline outlines and local relief are illustrative. */
(function(){
'use strict';
const TAU=Math.PI*2,STEP=TAU/7;
const VERT=`
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUV;
uniform vec2 uCenter;
uniform float uAngle,uTilt,uElevation;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec2 vUV;
void main(){
 float c=cos(uAngle),s=sin(uAngle),ct=sqrt(1.0-uTilt*uTilt);
 vec2 p=vec2(aPos.x*c-aPos.z*s,aPos.x*s+aPos.z*c);
 vec3 normal=vec3(aNormal.x*c-aNormal.z*s,aNormal.y,aNormal.x*s+aNormal.z*c);
 float sx=uCenter.x+p.x;
 float sy=uCenter.y+p.y*uTilt-aPos.y*ct;
 float depth=(uElevation+aPos.y)*uTilt+p.y*ct;
 gl_Position=vec4(sx/527.0-1.0,1.0-sy/746.0,-depth/2600.0,1.0);
 vLocal=aPos;vNormal=normal;vUV=aUV;
}`;
const FRAG=`
precision mediump float;
uniform sampler2D uTexture;
uniform float uRadius,uMask,uSelected,uMaterial,uTerra,uWorld,uTime;
varying vec3 vLocal;
varying vec3 vNormal;
varying vec2 vUV;
const float PI=3.14159265;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
void main(){
 vec3 N=normalize(vNormal);
 vec3 light=normalize(vec3(-.57,.82,.39));
 float diff=max(dot(N,light),0.0);
 float angle=mod(atan(vLocal.z,vLocal.x)+6.2831853,6.2831853);
 float index=floor(angle/(6.2831853/7.0));
 float published=mod(floor(uMask/pow(2.0,index)),2.0);
 float selected=1.0-step(.35,abs(index-uSelected));
 float frac=fract(angle/(6.2831853/7.0));
 float edge=1.0-smoothstep(.007,.022,min(frac,1.0-frac));
 float noise=n(vUV*210.0)*.62+n(vUV*630.0)*.38;
 float alt=max(vLocal.y,0.0)/uRadius;
 vec3 tex=texture2D(uTexture,vUV).rgb;
 vec3 base=tex;
 if(uMaterial<.5){
  float water=1.0-smoothstep(.002,.011,alt);
  vec3 sea=tex*(.89+.15*noise);
  float phase=sin(vUV.x*185.0+vUV.y*145.0+uTime*1.6+n(vUV*17.)*11.);
  float phase2=sin(vUV.x*96.0-vUV.y*132.0-uTime*1.2+n(vUV*31.)*7.);
  float ripple=pow(max(0.,phase*phase2),8.0);
  if(abs(uWorld-1.0)<.1){sea+=vec3(.39,.50,.53)*ripple*.34;}
  else if(abs(uWorld-4.0)>.1){sea+=vec3(.24,.43,.48)*ripple*.12;}
  vec3 land=tex*(.92+.19*noise);
  base=mix(land,sea,water);
  float spec=pow(max(dot(N,normalize(vec3(-.30,.92,.28))),0.0),24.0)*water*.07;
  base*=.53+.67*diff; base+=vec3(.48,.73,.85)*spec;
  if(abs(uWorld-6.0)<.1 && published>.5){float lava=smoothstep(.13,.5,tex.r-tex.g)*smoothstep(.36,.75,tex.r)*(1.-water);base+=vec3(.7,.19,.015)*lava*(.43+.13*sin(uTime*1.25+n(vUV*30.)*4.));}
 }else if(uMaterial<1.5){
  float striation=n(vec2(vUV.x*185.0,vUV.y*5.0))*n(vUV*170.0);
  base=tex*(.88+.20*striation);
  base*=.53+.58*diff;
 }else{
  // Layered glacial walls: pale ice, cyan crevasses, snow and vertical fracture lines.
  float strata=n(vec2(vUV.x*138.0,vUV.y*5.0))*.65+n(vUV*116.0)*.35;
  vec3 ice=mix(vec3(.22,.48,.64),vec3(.92,.97,.99),smoothstep(.2,.82,strata));
  ice=mix(ice,vec3(.92,.98,1.),smoothstep(.15,.80,N.y)*.65);
  base=ice*(.5+.62*diff);
 }
 if(uMaterial<1.5){
  float mask=uMaterial>.5?(.5+.5*sin(frac*3.14159265)):smoothstep(.003,.012,alt);
  base*=mix(.94,1.13,published*mask);
  base+=vec3(.44,.24,.065)*published*(.12+.20*diff)*mask;
 }else{
  base*=mix(.88,1.03,published);
 }
 // Discovery lighting: the unpublished sectors remain in shadow, including glaciers and cliffs.
 base*=mix(.40,1.0,published);
 // Seven physical-looking dark seams follow the same local coordinates as the rotating relief.
 // The outer glacial rim is continuous, but its seven divisions remain legible.
 base=mix(base,vec3(.018,.034,.047),edge*mix(.76,.67,published));
 gl_FragColor=vec4(clamp(base,0.,1.),1.);
}`;
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function smooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function hsh(x,y,seed){let n=Math.imul(x+Math.imul(seed,1559),1979339339)^Math.imul(y+seed*179,141650963);n=Math.imul(n^(n>>>16),73244475);return ((n^(n>>>16))>>>0)/4294967295}
function val(x,y,seed){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (hsh(i,j,seed)*(1-u)+hsh(i+1,j,seed)*u)*(1-v)+(hsh(i,j+1,seed)*(1-u)+hsh(i+1,j+1,seed)*u)*v}
function fbm(x,y,seed){let z=0,m=.57;for(let i=0;i<5;i++){z+=val(x,y,seed+i*17)*m;x=x*2.08+4.71;y=y*2.08+6.32;m*=.49}return z}
function compile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function imagePixels(im){const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,128,128);return ctx.getImageData(0,0,128,128).data}
function landscapeHeight(data,x,z,r,seed){
 // The independently authored heightmaps encode metres of relative elevation rather than inferring height from colour.
 const u=clamp((x+1)*.5,0,.9999),v=clamp((z+1)*.5,0,.9999),fx=u*127,fy=v*127;
 const px=Math.floor(fx),py=Math.floor(fy),ix=Math.min(127,px+1),iy=Math.min(127,py+1),dx=fx-px,dy=fy-py;
 const c=(X,Y)=>data[(Y*128+X)*4]/255;
 const alt=(c(px,py)*(1-dx)+c(ix,py)*dx)*(1-dy)+(c(px,iy)*(1-dx)+c(ix,iy)*dx)*dy;
 return alt*r*.225;
}
function topMesh(data,r,seed,M=52,N=168){
 const vertices=[],indices=[],delta=.015;
 const H=(x,z)=>landscapeHeight(data,x,z,r,seed);
 for(let m=0;m<=M;m++){
  const t=m/M;
  for(let n=0;n<=N;n++){
   const a=n/N*TAU,shape=1+.007*Math.sin(a*17+seed*.05)+.005*Math.sin(a*39-seed*.03)+.004*Math.sin(a*77+seed*.1),x=t*Math.cos(a),z=t*Math.sin(a),h=H(x,z);
   const dx=(H(x+delta,z)-H(x-delta,z))/(2*delta*r),dz=(H(x,z+delta)-H(x,z-delta))/(2*delta*r),l=Math.hypot(dx,1,dz);
   vertices.push(x*r*(1+(shape-1)*t*t),h,z*r*(1+(shape-1)*t*t),-dx/l,1/l,-dz/l,(x+1)*.5,(z+1)*.5);
   if(m<M&&n<N){const i=m*(N+1)+n,j=i+N+1;indices.push(i,j,i+1,i+1,j,j+1)}
  }
 }
 return {vertices,indices,material:0};
}
function wallMesh(data,r,depth,seed){
 const N=144,M=5,vertices=[],indices=[];
 for(let m=0;m<=M;m++){
  const t=m/M;
  for(let n=0;n<=N;n++){
   const a=n/N*TAU,x=Math.cos(a),z=Math.sin(a);
   const top=landscapeHeight(data,x,z,r,seed);
   const jag=(val(x*49,z*49,seed+80)-.5)*.023*r;
   const shape=1+.007*Math.sin(a*17+seed*.05)+.005*Math.sin(a*39-seed*.03)+.004*Math.sin(a*77+seed*.1);
   const radius=r*(shape-.055*t)+jag*Math.sin(Math.PI*t);
   const h=top*(1-t)-depth*t*(.83+.18*Math.sin(a*13+seed));
   vertices.push(x*radius,h,z*radius,x,.11,z,n/N,t);
   if(m<M&&n<N){const i=m*(N+1)+n,j=i+N+1;indices.push(i,j,i+1,i+1,j,j+1)}
  }
 }return {vertices,indices,material:1};
}
function glacierMesh(r,depth){
 const N=208,vertices=[],indices=[];
 const rings=[{r:.89,mode:0,ny:1},{r:.925,mode:.42,ny:.77},{r:.97,mode:1,ny:.38},{r:.995,mode:.60,ny:.20},{r:1.002,mode:-.8,ny:0}];
 for(let m=0;m<rings.length;m++){
  const row=rings[m];
  for(let j=0;j<=N;j++){
   const a=j/N*TAU,x=Math.cos(a),z=Math.sin(a);
   const irregular=val(x*8,z*8,91)*.47+val(x*32,z*32,91)*.34+val(x*90,z*90,91)*.19;
   const crest=(r*.045+r*.15*irregular);
   const height=row.mode<0?-depth:crest*row.mode+(row.mode===0?2:0);
   const radius=r*(row.r+(val(x*72,z*72,143)-.5)*.018*(m?1:.5));
   const radial=(m<2?-1:1)*Math.sqrt(Math.max(0,1-row.ny*row.ny));
   vertices.push(x*radius,height,z*radius,x*radial,row.ny,z*radial,j/N,m/(rings.length-1));
   if(m<rings.length-1&&j<N){const i=m*(N+1)+j,k=i+N+1;indices.push(i,k,i+1,i+1,k,k+1)}
  }
 }return {vertices,indices,material:2}
}
function configureGL(target,canvas,context=null){
   const gl=context||canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL unavailable');
   target.gl=gl;target.program=gl.createProgram();gl.attachShader(target.program,compile(gl,gl.VERTEX_SHADER,VERT));gl.attachShader(target.program,compile(gl,gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(target.program);if(!gl.getProgramParameter(target.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(target.program));
   target.attr={};for(const k of ['aPos','aNormal','aUV'])target.attr[k]=gl.getAttribLocation(target.program,k);
   target.uniform={};for(const k of ['uCenter','uAngle','uTilt','uElevation','uTexture','uRadius','uMask','uSelected','uMaterial','uTerra','uWorld','uTime'])target.uniform[k]=gl.getUniformLocation(target.program,k);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.disable(gl.CULL_FACE);

 return gl;
}
class ReliefAtlas{
 constructor(canvas,layouts,onReady,onFailure,active=()=>true,assets=null){
  this.canvas=canvas;this.layouts=layouts;this.onReady=onReady;this.onFailure=onFailure;this.parts=Array(7).fill(null);this.ready=false;this.failed=false;this.worker=null;
  this.active=active;
  try{
   configureGL(this,canvas);
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.fail(Error('WebGL context lost'))});
   if(typeof Worker==='function'){
    try{this.worker=new Worker('relief-worker.js?v=20261224-atlas4');}catch(e){this.worker=null;}
   }
   const duringIdle=fn=>new Promise((resolve,reject)=>{
    const work=()=>{if(this.failed){resolve();return}if(!this.active()){this.resumeWork=()=>schedule();return}try{resolve(fn())}catch(e){reject(e)}};
    const schedule=()=>{if(typeof requestIdleCallback==='function')requestIdleCallback(work,{timeout:200});else setTimeout(work,16)};
    schedule();
   });
   // GPU uploads and geometry jobs are serialized, not seven competing load callbacks.
   const load=(url,existing)=>new Promise((resolve,reject)=>{
    const im=existing||new Image(),done=()=>resolve(im),fail=()=>reject(Error('Missing atlas asset '+url));
    if(im.naturalWidth){done();return}
    if(im.getAttribute('src')&&im.complete){fail();return}
    im.addEventListener('load',done,{once:true});im.addEventListener('error',fail,{once:true});
    if(!im.getAttribute('src')){im.decoding='async';im.src=url}
   });
   const order=[1,2,0,3,4,5,6];
   this.pendingGeometry=new Map();
   if(this.worker){
    this.worker.onmessage=({data})=>{
     const job=this.pendingGeometry.get(data.i);if(!job)return;this.pendingGeometry.delete(data.i);
     if(data.type==='mesh')job.resolve(data.parts);else job.reject(Error(data.message||'Geometry worker failed'));
    };
    this.worker.onerror=()=>{for(const job of this.pendingGeometry.values())job.reject(Error('Geometry worker unavailable'));this.pendingGeometry.clear();this.worker?.terminate();this.worker=null};
   }
   const build=async(i,elevation)=>{
    const q=layouts[i],depth=32+i*4.5;
    const pixels=imagePixels(elevation);
    if(this.worker){
     try{return await new Promise((resolve,reject)=>{this.pendingGeometry.set(i,{resolve,reject});this.worker.postMessage({type:'mesh',i,r:q.rx,depth,pixels},[pixels.buffer])})}
     catch(e){if(this.failed)throw e;this.worker?.terminate();this.worker=null;}
    }
    // Older browsers retain the exact geometry, one world per idle slice.
    return duringIdle(()=>{const data=imagePixels(elevation),parts=[wallMesh(data,q.rx,depth,17+i*31),topMesh(data,q.rx,17+i*31)];if(i===0)parts.push(glacierMesh(q.rx,depth));return parts;});
   };
   (async()=>{
    for(const i of order){
     if(this.failed)return;
     // Start IO together but only decode/construct one world's mesh at a time.
     const [tex,cliff,elevation]=await Promise.all([load('assets/terrain-'+i+'.webp',assets?.terrains[i]),load('assets/cliff-'+i+'.webp',assets?.cliffs[i]),load('assets/elevation-'+i+'.png')]);
     if(this.failed)return;
     const meshes=await build(i,elevation);if(this.failed)return;
     await duringIdle(()=>{const t=this.texture(tex),c=this.texture(cliff);this.parts[i]=meshes.map(mesh=>this.buffer(mesh,mesh.material===0?t:c));});
    }
    if(this.failed)return;
    this.worker?.terminate();this.worker=null;this.ready=this.parts.every(Boolean);this.onReady?.();
   })().catch(e=>{if(!this.failed)this.fail(e)});
  }catch(e){this.fail(e)}
 }
 resume(){const work=this.resumeWork;this.resumeWork=null;work?.()}
 fail(error){
  if(this.failed)return;this.failed=true;this.ready=false;this.resumeWork=null;
  this.worker?.terminate();this.worker=null;
  for(const job of this.pendingGeometry?.values()||[])job.reject(error);this.pendingGeometry?.clear();
  console.warn('WebGL relief fallback',error.message);this.onFailure?.();this.onReady?.();
 }
 texture(im){
  const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t;
 }
 buffer(mesh,texture){const gl=this.gl,v=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices instanceof Float32Array?mesh.vertices:new Float32Array(mesh.vertices),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices instanceof Uint16Array?mesh.indices:new Uint16Array(mesh.indices),gl.STATIC_DRAW);return{v,i,count:mesh.indices.length,texture,material:mesh.material}}
 draw(worlds,state,current,time=0){
  if(!this.ready||!this.gl)return false;
  const gl=this.gl,u=this.uniform,a=this.attr;
  gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.uniform1f(u.uTime,time);
  for(let i=6;i>=0;i--){
   const q=this.layouts[i],w=worlds[i],s=state[i],tilt=q.ry/q.rx,ct=Math.sqrt(1-tilt*tilt),mask=w.items.reduce((m,b,j)=>m+(b.published?Math.pow(2,j):0),0);
   gl.uniform2f(u.uCenter,q.x,q.y);gl.uniform1f(u.uAngle,s.turn);gl.uniform1f(u.uTilt,tilt);gl.uniform1f(u.uElevation,(this.layouts[6].y-q.y)/ct);gl.uniform1f(u.uRadius,q.rx);gl.uniform1f(u.uMask,mask);gl.uniform1f(u.uSelected,i===current?s.idx:-1);gl.uniform1f(u.uTerra,i===0?1:0);gl.uniform1f(u.uWorld,i);
   for(const p of this.parts[i]){
    gl.uniform1f(u.uMaterial,p.material);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.texture);gl.uniform1i(u.uTexture,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,p.v);gl.enableVertexAttribArray(a.aPos);gl.vertexAttribPointer(a.aPos,3,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(a.aNormal);gl.vertexAttribPointer(a.aNormal,3,gl.FLOAT,false,32,12);gl.enableVertexAttribArray(a.aUV);gl.vertexAttribPointer(a.aUV,2,gl.FLOAT,false,32,24);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.i);gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,0);
   }
  }return true
 }
}
// Software projection of the same elevated mesh for browsers without WebGL.
 // Only the rotated world is rerendered, so other terrain stays cached.
 function softwareFaces(mesh,data,r){
  const v=mesh.vertices,faces=[];
  for(let n=0;n<mesh.indices.length;n+=3){
   const ids=[mesh.indices[n]*8,mesh.indices[n+1]*8,mesh.indices[n+2]*8];
   const p=ids.map(k=>[v[k],v[k+1],v[k+2]]);
   const h=(p[0][1]+p[1][1]+p[2][1])/3;
   if(mesh.material===0&&h<r*.0015)continue;
   const uv=ids.reduce((a,k)=>[a[0]+v[k+6]/3,a[1]+v[k+7]/3],[0,0]);
   const pixel=(clamp(Math.floor(uv[1]*128),0,127)*128+clamp(Math.floor(uv[0]*128),0,127))*4;
   const normal=ids.reduce((a,k)=>[a[0]+v[k+3]/3,a[1]+v[k+4]/3,a[2]+v[k+5]/3],[0,0,0]);
   const len=Math.hypot(...normal)||1;normal.forEach((v,i)=>normal[i]=v/len);
   const cx=(p[0][0]+p[1][0]+p[2][0])/3,cz=(p[0][2]+p[1][2]+p[2][2])/3;
   const angular=(Math.atan2(cz,cx)+TAU)%TAU/STEP,sector=Math.floor(angular),frac=angular-sector,seam=Math.min(frac,1-frac)<.019;
   let col=[data[pixel],data[pixel+1],data[pixel+2]];
   if(mesh.material===2){
    const t=val(uv[0]*94,uv[1]*8,91)*.65+val(uv[0]*165,uv[1]*36,93)*.35;
    col=[65+177*t,117+126*t,146+103*t];
    if(normal[1]>.6)col=col.map((x,i)=>x*.42+[236,247,252][i]*.58);
   }else if(h/r>.19){
    const t=smooth(.19,.225,h/r)*.60;col=col.map((x,i)=>x*(1-t)+[206,217,220][i]*t);
   }
   faces.push({p,h,normal,sector,col,seam,material:mesh.material,uvs:ids.map(k=>[v[k+6],v[k+7]])});
  }return faces;
 }
 class SoftwareReliefAtlas{
  constructor(layouts,onReady){
   this.layouts=layouts;this.faces=Array(7).fill(null);this.images=Array(7).fill(null);this.cache=Array(7).fill(null);
   layouts.forEach((q,i)=>{
    const tex=new Image(),elevation=new Image();let a=false,b=false;const finish=()=>{if(!a||!b)return;try{const data=imagePixels(tex),height=imagePixels(elevation),geo=softwareFaces(topMesh(height,q.rx,17+i*31,34,112),data,q.rx);if(i===0)geo.push(...softwareFaces(glacierMesh(q.rx,32),data,q.rx));this.faces[i]=geo;this.images[i]=tex;onReady?.()}catch(e){console.warn('Software terrain fallback',e)}};tex.onload=()=>{a=true;finish()};elevation.onload=()=>{b=true;finish()};tex.src='assets/terrain-'+i+'.webp';elevation.src='assets/elevation-'+i+'.png';
   });
  }
  draw(ctx,i,turn,w,selected,fast=false){
   if(!this.faces[i])return false;const q=this.layouts[i],mask=w.items.reduce((m,b,j)=>m+(b.published?Math.pow(2,j):0),0),angleKey=Math.round(turn*(fast?45:85))/(fast?45:85),key=angleKey+':'+mask+':'+fast;
   let cached=this.cache[i];
   if(!cached||cached.key!==key){
    const pad=64,ww=Math.ceil(q.rx*2+pad*2),hh=Math.ceil(q.ry*2+pad*2),c=cached?.canvas??(typeof document==='undefined'?new OffscreenCanvas(ww,hh):document.createElement('canvas'));c.width=ww;c.height=hh;const x=c.getContext('2d');
    const originX=q.rx+pad,originY=q.ry+pad,cs=Math.cos(angleKey),sn=Math.sin(angleKey),tilt=q.ry/q.rx,ct=Math.sqrt(1-tilt*tilt),projected=[];
    for(const f of this.faces[i]){
     const pp=f.p.map(([a,h,z])=>{const xx=a*cs-z*sn,zz=a*sn+z*cs;return[originX+xx,originY+zz*tilt-h*ct,zz*ct+h*tilt]});
     // Mesh triangles share one perspective and are painted in correct back-to-front order.
     const depth=(pp[0][2]+pp[1][2]+pp[2][2])/3;
     const [nx,ny,nz]=f.normal,rx=nx*cs-nz*sn,rz=nx*sn+nz*cs,light=Math.max(0,rx*-.57+ny*.82+rz*.39),published=w.items[f.sector]?.published;
     const shade=f.material===2?.54+.63*light:.44+.77*light;
     const rgb=f.col.map((v,k)=>Math.round(clamp(f.seam?[5,9,13][k]:(v*shade*(f.material===2?.98:published?1.19:.90)+(published&&f.material!==2?[35,18,3][k]:0))*(published?1:.40),0,255)));
     projected.push({pp,depth,color:'rgb('+rgb.join(',')+')',ice:f.material===2,uvs:f.uvs,shade,published,seam:f.seam});
    }
    projected.sort((a,b)=>a.depth-b.depth);
    x.lineJoin='round';
    const tex=this.images[i],tw=tex.naturalWidth||tex.width,th=tex.naturalHeight||tex.height;
    function path(f){x.beginPath();x.moveTo(f.pp[0][0],f.pp[0][1]);x.lineTo(f.pp[1][0],f.pp[1][1]);x.lineTo(f.pp[2][0],f.pp[2][1]);x.closePath()}
    for(const f of projected){
     path(f);x.fillStyle=f.color;x.strokeStyle=f.color;x.lineWidth=.55;x.fill();x.stroke();
     if(!f.ice&&!fast&&!f.seam){
      // Affine texture projection of each 3D terrain triangle, preserving ridges, forest and rock detail.
      const [[u0,v0],[u1,v1],[u2,v2]]=f.uvs.map(([u,v])=>[u*tw,v*th]);
      const [[x0,y0],[x1,y1],[x2,y2]]=f.pp;
      const du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0,den=du1*dv2-du2*dv1;
      if(Math.abs(den)>.0001){
       const a=((x1-x0)*dv2-(x2-x0)*dv1)/den,c=(du1*(x2-x0)-du2*(x1-x0))/den;
       const b=((y1-y0)*dv2-(y2-y0)*dv1)/den,d=(du1*(y2-y0)-du2*(y1-y0))/den;
       x.save();path(f);x.clip();x.transform(a,b,c,d,x0-a*u0-c*v0,y0-b*u0-d*v0);
       x.globalAlpha=.82;x.drawImage(tex,0,0);x.restore();
       path(f);x.fillStyle=f.shade<.9?'rgba(5,14,24,'+Math.min(.43,(.9-f.shade)*.56)+')':'rgba(246,236,205,'+Math.min(.17,(f.shade-.9)*.35)+')';x.fill();
       if(f.published){path(f);x.fillStyle='rgba(236,188,102,.18)';x.fill()}else{path(f);x.fillStyle='rgba(3,10,19,.59)';x.fill()}
      }
     }
    }
    cached={canvas:c,key,left:q.x-originX,top:q.y-originY};this.cache[i]=cached;
   }
   ctx.save();ctx.globalAlpha=.96;ctx.drawImage(cached.canvas,cached.left,cached.top);ctx.restore();return true;
  }
 }
 // Geometry functions also run unchanged in the dedicated worker.
 const scope=typeof window==='undefined'?self:window;
 scope.ReliefAtlas=ReliefAtlas;
 scope.SoftwareReliefAtlas=SoftwareReliefAtlas;
 scope.ReliefGeometry={topMesh,wallMesh,glacierMesh,softwareFaces,configureGL};
})();
