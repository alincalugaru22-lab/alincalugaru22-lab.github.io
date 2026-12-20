(() => {
  const stage = document.querySelector('.stage');
  const film = document.querySelector('#world-film');
  if (!stage || !film) return;
  // Coordinates from the dry paper surfaces in the 720 × 1280 source.
  // Leave the wet outer edge out of the three link planes.
  const sourcePlanes = {
    library:[[140,978],[479,1004],[432,1140],[54,1110]],
    about:[[230,830],[504,845],[462,931],[165,914]],
    contact:[[332,711],[548,728],[510,785],[269,766]],
    // Left: the four lines now use the full safe writing area of the page.
    // Right: preserve the left anchors; lower the right edge slightly.
    'quote-left':[[388,501],[506,495],[452,612],[324,617]],
    'quote-right':[[541,515],[655,519],[616,616],[500,610]],
  };
  const quads=Object.fromEntries(Object.entries(sourcePlanes).map(([name, corners])=>
    [name,corners.map(([x,y])=>[x/720,y/1280])]));
  // Solve the projective transform for four sampled corners. x and y are already in stage pixels.
  function projectPlane(plane, points, surface) {
    const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=points;
    const W=surface?.[0]??(Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x3,y2-y3))/2;
    const H=surface?.[1]??(Math.hypot(x3-x0,y3-y0)+Math.hypot(x2-x1,y2-y1))/2;
    const xA=x1-x2,xB=x3-x2,xC=x0-x1+x2-x3;
    const yA=y1-y2,yB=y3-y2,yC=y0-y1+y2-y3;
    const det=xA*yB-xB*yA;
    if(Math.abs(det)<.01||W<1||H<1)return;
    const g=(xC*yB-xB*yC)/det, k=(xA*yC-xC*yA)/det;
    const matrix=[(x1-x0+g*x1)/W,(y1-y0+g*y1)/W,0,g/W,
      (x3-x0+k*x3)/H,(y3-y0+k*y3)/H,0,k/H,0,0,1,0,x0,y0,0,1];
    if(!surface){plane.style.width=W+'px';plane.style.height=H+'px';}
    plane.style.transform='matrix3d('+matrix.map(n=>n.toFixed(surface ? 12 : 7)).join(',')+')';
    if(!plane.classList.contains('is-projected'))plane.classList.add('is-projected');
  }
  const staticPlanes=Object.entries(quads).map(([key,corners])=>{
    const selector=key.startsWith('quote-')?'.quote-plane--'+key.slice(6):'.step--'+key;
    return [document.querySelector(selector),corners];
  });
  const magic=document.querySelector('.motto-magic');
  const paper=document.querySelector('.papyrus-note');
  // The opening inscription is part of the video pixels. HTML supplies the
  // selectable intro quote and semantic text, with no second playback clock.
  const introQuad=[397,287,1003,191,1432,510,770,667];
  const cropOffset=652;
  const paperSurface=[1080*.29,1080*.245];
  let paperW=0,paperH=0;
  function paintPaper() {
    if(!paperW||!paperH)return;
    const sx=stage.clientWidth/(540*4),sy=stage.clientHeight/(960*4);
    const points=Array.from({length:4},(_,i)=>[
      introQuad[2*i]*sx,(introQuad[2*i+1]+cropOffset*4)*sy]);
    projectPlane(paper,points,[paperW,paperH]);
  }
  function project() {
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const cover=Math.max(w/720,h/1280);
    const dx=(w-720*cover)/2,dy=(h-1280*cover)/2;
    // Pin the light and dust to the source book, using the same object-fit
    // crop as the video and the two independently projected text planes.
    if(magic){magic.style.left=dx+'px';magic.style.top=dy+'px';magic.style.width=(720*cover)+'px';magic.style.height=(1280*cover)+'px';}
    for(const [plane,corners] of staticPlanes){
      if(plane)projectPlane(plane,corners.map(([x,y])=>[dx+x*720*cover,dy+y*1280*cover]));
    }
    if(!paper)return;
    [paperW,paperH]=paperSurface;
    paper.style.width=paperW+'px';paper.style.height=paperH+'px';
    paper.style.setProperty('--papyrus-size',(paperW*.145)+'px');
    paintPaper();
  }
  project();
  new ResizeObserver(project).observe(stage);
  const search=document.querySelector('#book-search'), genre=document.querySelector('#book-genre'), lang=document.querySelector('#book-lang');
  const count=document.querySelector('#book-result'), items=[...document.querySelectorAll('#books-results li')];
  const clean=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
  if(search&&genre&&lang&&count){
    const filter=()=>{
      const q=clean(search.value);
      let visible=0;
      for(const row of items){
        const shown=(!q||clean(row.textContent).includes(q))&&(!genre.value||row.dataset.genre.split('|').includes(genre.value))&&(!lang.value||row.dataset.lang===lang.value);
        row.hidden=!shown;if(shown)visible++;
      }
      count.textContent=visible===0?'No titles match your filters.':visible+' '+(visible===1?'title':'titles');
    };
    search.addEventListener('input',filter);
    genre.addEventListener('change',filter);lang.addEventListener('change',filter);
    filter();
  }

  const form=document.querySelector('#contact-draft');
  const state=document.querySelector('#draft-status');
  const makeDraft=()=>{
    const fields=new FormData(form);
    return 'To: Alin Alex Călugăru\nSubject: '+fields.get('topic')+'\nReply email: '+fields.get('email')+'\n\n'+fields.get('message').trim()+'\n\n'+fields.get('name').trim()+'\n';
  };
  if(form&&state){
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(!form.reportValidity())return;
      try{await navigator.clipboard.writeText(makeDraft());state.textContent='Draft copied. No message was sent.';}
      catch{state.textContent='Copy is unavailable here. Choose Download draft instead.';}
    });
    document.querySelector('#draft-download').addEventListener('click',()=>{
      if(!form.reportValidity())return;
      const u=URL.createObjectURL(new Blob([makeDraft()],{type:'text/plain;charset=utf-8'}));
      const a=document.createElement('a');a.href=u;a.download='message-for-alin-alex-calugaru.txt';document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(u),1500);state.textContent='Draft downloaded. No message was sent.';
    });
  }
})();
