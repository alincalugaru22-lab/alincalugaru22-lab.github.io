'use strict';
importScripts('relief.js?v=20261224-atlas6');
const {topMesh,wallMesh,glacierMesh,softwareFaces,configureGL}=self.ReliefGeometry;
let software=null,layouts=null,gpu=null;
const pixelsOf=im=>{const c=new OffscreenCanvas(128,128),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,128,128);return ctx.getImageData(0,0,128,128).data};
const load=async path=>{const res=await fetch(path);if(!res.ok)throw Error('Missing atlas asset '+path);return createImageBitmap(await res.blob())};
self.onmessage=async({data:d})=>{
 try{
  if(d.type==='gpu-init'){
   const canvas=new OffscreenCanvas(d.width,d.height);
   gpu=Object.create(self.ReliefAtlas.prototype);gpu.canvas=canvas;gpu.layouts=d.layouts;gpu.parts=Array(7).fill(null);gpu.ready=false;
   const context=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
   if(!context)throw Error('WebGL unavailable');
   const ext=context.getExtension('WEBGL_debug_renderer_info'),renderer=ext?context.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
   // CPU-emulated WebGL competes with the UI for CPU. Prefer the original
   // software projection worker on these devices, not a second GPU renderer.
   if(/swiftshader|llvmpipe|software renderer/i.test(renderer)){self.postMessage({type:'gpu-software'});return}
   const gl=configureGL(gpu,canvas,context);
   canvas.addEventListener?.('webglcontextlost',event=>{event.preventDefault();self.postMessage({type:'gpu-error',message:'WebGL context lost'})});
   for(const i of [1,2,0,3,4,5,6]){
    const [tex,cliff,ele]=await Promise.all([load('assets/terrain-'+i+'.webp'),load('assets/cliff-'+i+'.webp'),load('assets/elevation-'+i+'.png')]);
    const q=d.layouts[i],depth=32+i*4.5,data=pixelsOf(ele),t=gpu.texture(tex),c=gpu.texture(cliff);ele.close();tex.close();cliff.close();
    const parts=[wallMesh(data,q.rx,depth,17+i*31),topMesh(data,q.rx,17+i*31)];if(i===0)parts.push(glacierMesh(q.rx,depth));
    gpu.parts[i]=parts.map(mesh=>gpu.buffer(mesh,mesh.material===0?t:c));
   }
   gpu.ready=true;self.postMessage({type:'gpu-ready',software:false});return;
  }
  if(d.type==='gpu-draw'){
   if(!gpu?.ready)throw Error('GPU not ready');
   if(gpu.canvas.width!==d.width||gpu.canvas.height!==d.height){gpu.canvas.width=d.width;gpu.canvas.height=d.height}
   gpu.draw(d.worlds,d.state,d.current,d.time);
   const bitmap=gpu.canvas.transferToImageBitmap();
   self.postMessage({type:'gpu-frame',id:d.id,bitmap},[bitmap]);return;
  }
  if(d.type==='mesh'){
   const parts=[wallMesh(d.pixels,d.r,d.depth,17+d.i*31),topMesh(d.pixels,d.r,17+d.i*31)];
   if(d.i===0)parts.push(glacierMesh(d.r,d.depth));
   const typed=parts.map(p=>({material:p.material,vertices:new Float32Array(p.vertices),indices:new Uint16Array(p.indices)}));
   self.postMessage({type:'mesh',i:d.i,parts:typed},typed.flatMap(p=>[p.vertices.buffer,p.indices.buffer]));return;
  }
  if(d.type==='software-init'){
   layouts=d.layouts;software=Object.create(self.SoftwareReliefAtlas.prototype);
   software.layouts=layouts;software.faces=Array(7).fill(null);software.images=Array(7).fill(null);software.cache=Array(7).fill(null);return;
  }
  if(d.type==='software'){
   const i=d.i,q=layouts[i];
   if(!software.faces[i]){
    const [tex,ele]=await Promise.all([load('assets/terrain-'+i+'.webp'),load('assets/elevation-'+i+'.png')]);
    const colors=pixelsOf(tex),height=pixelsOf(ele);ele.close();
    const geo=softwareFaces(topMesh(height,q.rx,17+i*31,34,112),colors,q.rx);
    if(i===0)geo.push(...softwareFaces(glacierMesh(q.rx,32),colors,q.rx));software.faces[i]=geo;software.images[i]=tex;
   }
   // The original software renderer caches a tightly cropped, projected world.
   // Render into that cache; copy its bitmap rather than clone thousands of faces.
   const noop={save(){},restore(){},drawImage(){},globalAlpha:1};
   software.draw(noop,i,d.turn,{items:d.items},false,false);
   const item=software.cache[i],bitmap=await createImageBitmap(item.canvas);
   self.postMessage({type:'software',i,key:d.key,bitmap,left:item.left,top:item.top},[bitmap]);
  }
 }catch(e){self.postMessage({type:d.type.startsWith('gpu-')?'gpu-error':'error',i:d.i,key:d.key,message:String(e.message||e)})}
};
