/* Native 720 × 1280 source registration. Quads are measured in the actual
   frames, TL TR BR BL. Occluding leaf edge is measured independently. */
window.GardenBookTrack=(()=>{
 const cover=[
 [0,184,432,532,432,532,998,184,998],
 [1,184,432,532,432,532,998,184,998],
 [1.25,184,432,530,430,530,1003,184,998],
 [1.5,184,432,516,429,516,1010,182,998],
 [1.75,184,432,495,429,496,1017,182,998],
 [2,184,432,470,426,470,1023,182,998],
 [2.25,184,432,430,424,431,1027,180,998],
 [2.5,182,432,374,424,376,1030,180,998],
 [2.75,186,432,307,420,310,1035,184,998],
 [3,202,430,237,420,240,1036,200,998],
 [3.08,210,432,214,419,217,1036,210,998]
 ];
 const right=[
 [0,200,442,522,442,522,986,200,986],
 [2.25,200,442,522,442,522,986,200,986],
 [2.5,198,442,522,442,522,986,198,986],
 [2.75,190,442,532,442,532,986,190,986],
 [3,210,442,550,442,550,986,210,986],
 [3.25,234,442,576,442,576,986,234,986],
 [3.5,268,442,608,442,608,986,268,986],
 [3.75,306,442,642,442,642,982,306,982],
 [4,332,442,670,442,670,982,332,982],
 [4.25,350,442,688,442,688,978,350,978],
 [4.5,360,445,696,445,696,976,360,976]
 ];
 const occluder=[
 [0,532,532],[1.25,530,530],[1.5,516,516],[1.75,496,496],
 [2,470,470],[2.25,430,431],[2.5,374,376],[2.67,510,504],
 [2.75,506,499],[3,482,470],[3.25,420,410],[3.5,312,306],
 [3.6,280,280],[3.75,306,306],[4.5,360,360]
 ];
 const left=[
 [3.53,268,442,272,442,272,986,268,986],
 [3.6,238,427,282,443,282,986,236,1009],
 [3.75,166,418,306,442,306,982,164,1008],
 [4,60,422,332,442,332,982,58,994],
 [4.25,20,440,350,442,350,978,20,980],
 [4.5,24,445,360,445,360,976,24,976]
 ];
 function value(frames,t){let a=frames[0],b=frames.at(-1);for(let i=1;i<frames.length;i++)if(t<=frames[i][0]){a=frames[i-1];b=frames[i];break}const k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]||1)));return a.slice(1).map((v,i)=>v+(b[i+1]-v)*k)}
 const quad=(v)=>[[v[0]/720,v[1]/1280],[v[2]/720,v[3]/1280],[v[4]/720,v[5]/1280],[v[6]/720,v[7]/1280]];
 function render(scene,jacket,leaves,t){
   const f=value(cover,t);jacket.style.visibility=t<3.08?'visible':'hidden';
   if(t<3.08)SurfaceTrack.project(jacket,quad(f),scene);
   const r=value(right,t),o=value(occluder,t);
   const clamp=x=>Math.max(0,Math.min(100,x));
   const a=clamp((o[0]-r[0])/(r[2]-r[0])*100),b=clamp((o[1]-r[6])/(r[4]-r[6])*100);
   leaves[1].style.visibility=t>=1.35?'visible':'hidden';
   leaves[1].style.clipPath='polygon('+a+'% 0,100% 0,100% 100%,'+b+'% 100%)';
   SurfaceTrack.project(leaves[1],quad(r),scene);
   leaves[0].style.visibility=t>=3.53?'visible':'hidden';
   if(t>=3.53)SurfaceTrack.project(leaves[0],quad(value(left,t)),scene);
 }
 function clear(jacket,leaves){jacket.style.visibility='hidden';for(const el of leaves){el.style.visibility='';el.style.transform='';el.style.clipPath=''}}
 return {render,clear};
})();
