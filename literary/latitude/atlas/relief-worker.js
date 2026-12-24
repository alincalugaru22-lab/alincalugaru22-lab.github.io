'use strict';
importScripts('relief.js?v=20261224-atlas');
const {topMesh,wallMesh,glacierMesh,softwareFaces}=self.ReliefGeometry;
let software=null,layouts=null;
const pixelsOf=im=>{const c=new OffscreenCanvas(128,128),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,128,128);return ctx.getImageData(0,0,128,128).data};
const load=async path=>{const res=await fetch(path);if(!res.ok)throw Error('Missing atlas asset '+path);return createImageBitmap(await res.blob())};
self.onmessage=async({data:d})=>{
 try{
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
 }catch(e){self.postMessage({type:'error',i:d.i,key:d.key,message:String(e.message||e)})}
};
