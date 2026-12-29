/* Continuous, aperiodic temporal reconstruction of 24 actual frames (last 2 s).
   No video looping, no reverse playback, no scene resets or fabricated objects. */
(()=>{'use strict';
 let c=document.querySelector('[data-continuous-motion]');if(!c)return;
 const kind=c.dataset.continuousMotion, motion=matchMedia('(prefers-reduced-motion: reduce)');
 const cols=4,rows=6,fw=896,fh=504,overlap=6,period=18;
 let active=window.parent===window, started=false, loaded=false, raf=0,last=0,elapsed=0,paint=null,ctx2=null;
 // A standalone Moki page owns its lifecycle; atlas is enabled by its parent.
 if(kind==='moki')active=true;
 const toggle=kind==='latitude'&&document.getElementById('background-motion'),label=document.getElementById('background-motion-label');
 let preference=null;try{preference=localStorage.getItem('bnd-latitude-background-motion')}catch{}
 const permitted=()=>kind==='latitude'&&preference!==null?preference==='on':!motion.matches&&!navigator.connection?.saveData;
 function updateToggle(){if(!toggle)return;const on=permitted();toggle.setAttribute('aria-pressed',String(on));label.textContent='Animation: '+(on?'On':'Off');document.body.dataset.backgroundAnimation=on?'on':'off'}
 if(toggle){toggle.addEventListener('click',()=>{preference=permitted()?'off':'on';try{localStorage.setItem('bnd-latitude-background-motion',preference)}catch{}updateToggle();sync()});updateToggle();}
 const visible=()=>active&&!document.hidden&&permitted()&&!document.documentElement.hasAttribute('data-portal-continuity');
 const image=new Image();image.decoding='async';image.fetchPriority='low';
 function size(){const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  const scale=Math.min(1,1152/Math.max(w,h),Math.sqrt(650000/(w*h)));const x=Math.max(2,Math.round(w*scale)),y=Math.max(2,Math.round(h*scale));if(c.width!==x||c.height!==y){c.width=x;c.height=y;}
 }
 function vertex(){return 'attribute vec2 a;varying vec2 uv;void main(){gl_Position=vec4(a,0.,1.);uv=vec2((a.x+1.)*.5,(1.-a.y)*.5);}'}
 const fragment=`precision highp float;
 varying vec2 uv;uniform sampler2D frames;uniform float clock;uniform float aspect;uniform float mode;
 vec3 one(float n,vec2 p){n=clamp(n,0.,23.);vec2 tile=vec2(mod(n,4.),floor(n/4.));p=clamp(p,vec2(.001,.002),vec2(.999,.998));return texture2D(frames,(tile+p)/vec2(4.,6.)).rgb;}
 vec3 at(float n,vec2 p){float i=floor(n);return mix(one(i,p),one(min(i+1.,23.),p),fract(n));}
 void main(){vec2 fit=vec2(min(1.,aspect/1.7777778),min(1.,1.7777778/aspect));vec2 p=(uv-.5)*fit+.5;
  float t=clock;float drift=.72*sin(t*.71)+.92*sin(t*.371)+.36*sin(t*.117);
  // The flow rate and its local phase evolve independently: there is no common restart.
  float localPhase=.62*sin(p.x*3.1+p.y*2.9+t*.233)+.46*cos(p.y*4.4-t*.173);
  if(mode>0.5){vec2 q=(p-.5)*vec2(1.7777778,1.);float r=length(q);float ang=(.16*sin(t*.17)+.29*sin(t*.071))*exp(-r*r*5.);float sn=sin(ang),cs=cos(ang);q=mat2(cs,-sn,sn,cs)*q;p=q/vec2(1.7777778,1.)+.5;localPhase*=1.8;}
  float k=mod(t*12.+drift+localPhase,18.);vec3 rgb;
  if(k<6.){float a=smoothstep(0.,6.,k);rgb=mix(at(18.+k,p),at(k,p),a);}else{rgb=at(k,p);}
  gl_FragColor=vec4(rgb,1.);
 }`;
 function webgl(){const gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});if(!gl)return false;
  if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<Math.max(image.width,image.height)){gl.getExtension('WEBGL_lose_context')?.loseContext();return false;}
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex()));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  const clock=gl.getUniformLocation(program,'clock'),aspect=gl.getUniformLocation(program,'aspect');gl.uniform1i(gl.getUniformLocation(program,'frames'),0);gl.uniform1f(gl.getUniformLocation(program,'mode'),kind==='latitude'?1:0);
  paint=t=>{gl.viewport(0,0,c.width,c.height);gl.uniform1f(clock,t);gl.uniform1f(aspect,c.width/c.height);gl.drawArrays(gl.TRIANGLES,0,3);};
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();c.removeAttribute('data-rendering');c.removeAttribute('data-ready');},{once:true});
  return true;
 }
 function fallback(){// If GPU allocation fails, replace its locked canvas with an equivalent 2D canvas.
  const fresh=c.cloneNode(false);c.replaceWith(fresh);c=fresh;ctx2=c.getContext('2d',{alpha:false});if(!ctx2)return false;
  function draw(n,alpha){const i=Math.max(0,Math.min(23,n|0)),ratio=Math.max(c.width/fw,c.height/fh),w=fw*ratio,h=fh*ratio;ctx2.globalAlpha=alpha;ctx2.drawImage(image,(i%cols)*fw,Math.floor(i/cols)*fh,fw,fh,(c.width-w)/2,(c.height-h)/2,w,h);}
  function at(n,a){const i=Math.floor(n),f=n-i;draw(i,a*(1-f));if(f>0)draw(i+1,a*f);}
  paint=t=>{const p=((t*12+.72*Math.sin(t*.71)+.92*Math.sin(t*.371))%period+period)%period;const k=Math.max(0,Math.min(1,p/overlap)),a=k*k*(3-2*k);ctx2.globalAlpha=1;if(p<overlap){draw(18+Math.floor(p),1);at(p,a);}else{draw(Math.floor(p),1);at(p+0.001,1);}ctx2.globalAlpha=1;};return true;
 }
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
 function frame(now){raf=0;if(!visible()||!paint)return;if(!last)last=now-34;const dt=now-last;if(dt>=32){elapsed+=Math.min(.10,dt/1000);last=now;size();paint(elapsed);c.setAttribute('data-ready','');}raf=requestAnimationFrame(frame);}
 function sync(){updateToggle();if(!visible()){stop();if(!permitted())c.removeAttribute('data-ready');return;}if(!started){started=true;image.src=c.dataset.frames;}if(loaded&&paint&&!raf){last=0;raf=requestAnimationFrame(frame);}}
 image.onload=()=>{loaded=true;if(image.width!==cols*fw||image.height!==rows*fh)return;try{if(!webgl()&&!fallback())return;}catch(e){try{if(!fallback())return;}catch{return;}}c.setAttribute('data-rendering','');sync();};
 image.onerror=()=>{c.removeAttribute('data-ready');};
 window.addEventListener('message',e=>{if(kind==='latitude'&&e.origin===location.origin&&e.source===window.parent&&e.data?.type==='v6:latitude:active'){active=e.data.active===true;sync();}});
 document.addEventListener('bnd:continuity:mode',sync);document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);navigator.connection?.addEventListener?.('change',sync);
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',sync);sync();
})();
