    (() => {
      for (const scene of document.querySelectorAll('.library-scene')) {
      // Lettering planes measured on the supplied 864 × 1536 portrait composition.
      const originalPlanes = {
        universe: [[60,1060],[193,1055],[179,1192],[33,1201]],
        published: [[270,1068],[420,1072],[427,1180],[253,1177]],
        books: [[450,1073],[601,1070],[622,1177],[449,1180]],
        soon: [[673,1063],[782,1065],[821,1180],[700,1183]]
      };
      const videoPlanes = {
        universe: [[48,922],[114,918],[115,1010],[31,1018]],
        published: [[153,924],[228,923],[236,998],[144,1001]],
        books: [[246,923],[309,923],[331,997],[246,997]],
        soon: [[338,916],[395,913],[434,994],[366,999]]
      };
      const isVideo = scene.dataset.layout === 'video';
      const planes = isVideo ? videoPlanes : originalPlanes;
      const refW = isVideo ? 720 : 864;
      const refH = isVideo ? 1280 : 1536;
      const labels = Array.from(scene.querySelectorAll('[data-plane]'));
      function fit() {
        const {width,height,left,top} = scene.getBoundingClientRect();
        if (!width || !height) return;
        for (const label of labels) {
          const parent = label.closest('.catalogue-book')?.getBoundingClientRect();
          const dx=parent ? parent.left-left : 0, dy=parent ? parent.top-top : 0;
          const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = planes[label.dataset.plane].map(([x,y])=>[x*width/refW-dx,y*height/refH-dy]);
          const w=(Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x3,y2-y3))/2;
          const h=(Math.hypot(x3-x0,y3-y0)+Math.hypot(x2-x1,y2-y1))/2;
          const a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,det=a*e-b*d;
          if (!det) continue;
          const g=(c*e-b*f)/det,k=(a*f-c*d)/det;
          const matrix=[(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+k*x3)/h,(y3-y0+k*y3)/h,0,k/h,0,0,1,0,x0,y0,0,1];
          label.style.width=w+'px';
          label.style.height=h+'px';
          label.style.transform='matrix3d('+matrix.join(',')+')';
          label.classList.add('is-projected');
        }
      }
      fit();
      new ResizeObserver(fit).observe(scene);
      }
    })();
