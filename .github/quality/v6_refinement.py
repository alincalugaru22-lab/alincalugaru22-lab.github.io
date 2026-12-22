from pathlib import Path
import threading, http.server, re, json, os, shutil, subprocess
from playwright.sync_api import sync_playwright,expect
ROOT=Path.cwd()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def copyfile(self,source,output):
  try:super().copyfile(source,output)
  except (BrokenPipeError,ConnectionResetError):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
books=json.loads((ROOT/'published/reader-data.json').read_text())
manifest=json.loads((ROOT/'published/trailers/manifest.js').read_text().split('Object.freeze(',1)[1].split(');')[0])
assert len(books)==38 and len(manifest)==36
assert set(x['slug'] for x in books)-set(manifest)=={'overpark','utcn'}
for slug in manifest:
 assert (ROOT/'published/trailers'/f'{slug}.mp4').stat().st_size>10000,slug
 watch=(ROOT/'books'/slug/'trailer/index.html').read_text()
 assert f'read={slug}&amp;skiptrailer=1' in watch,slug
 assert 'preload="none"' in watch,slug
for book in books:
 slug=book['slug'];assert (ROOT/'books'/slug/'index.html').exists()
 assert (ROOT/'published/chapters'/f'{slug}.json').exists()
 print('Assets OK:',slug,flush=True)
if shutil.which('ffprobe'):
 for slug in manifest:
  p=ROOT/'published/trailers'/f'{slug}.mp4'
  info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_type,width,height','-of','json',str(p)]))
  assert float(info['format']['duration'])>0 and any(s['codec_type']=='video' for s in info['streams']),slug
  print('Media verified:',slug,round(float(info['format']['duration']),2),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def make(w,h,reduce='no-preference'):
  ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,reduced_motion=reduce)
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  return ctx,p,errors
 # Check every title and trailer page at a representative mobile width.
 ctx,p,errors=make(393,800)
 for path in ['books/']+[f'books/{x["slug"]}/' for x in books]+[f'books/{slug}/trailer/' for slug in manifest]:
  response=p.goto(url+path,wait_until='domcontentloaded')
  assert response.status==200,path
  assert p.locator('h1').count()==1,path
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),(path,'horizontal overflow')
  if path.endswith('/trailer/'):
   clip=p.locator('main video').first
   clip.evaluate("(v) => {v.muted=true;v.preload='auto';v.play().catch(()=>{})}")
   p.wait_for_function("() => {let v=document.querySelector('main video');return v && v.readyState>=2 && v.videoWidth>0 && Number.isFinite(v.duration) && v.currentTime>0}",timeout=15000)
   media=clip.evaluate("(v) => ({duration:v.duration,width:v.videoWidth,height:v.videoHeight})")
   clip.evaluate("(v) => v.pause()")
   print('Playable trailer:',path,media,flush=True)
  print('Mobile page OK',path,flush=True)
 assert not errors,errors
 ctx.close()
 # Additional desktop, compact mobile and tablet widths.
 for w,h in [(320,568),(360,640),(393,800),(768,1024),(1366,768),(844,390)]:
  ctx,p,errors=make(w,h,'reduce')
  for path in ['books/','books/eradyn/','books/eradyn/trailer/','about/','press/','contact/','series/latitude-91/']:
   p.goto(url+path,wait_until='domcontentloaded')
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),(w,path,'horizontal overflow')
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('() => typeof window.openPhysicalReader==="function"')
  p.evaluate('document.querySelector("#skip-intro").hidden=false;document.querySelector("#return-library").hidden=false')
  result=p.evaluate("""() => {let a=[...document.querySelectorAll('#entrance-controls > :not([hidden])')].filter(e=>e.getBoundingClientRect().width>0);let r=a.map(e=>e.getBoundingClientRect());return {n:r.length,overlap:r.some((x,i)=>r.slice(i+1).some(y=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top)),out:r.some(x=>x.left<-.5||x.right>innerWidth+.5||x.top<-.5||x.bottom>innerHeight+.5)}}""")
  assert result['n']>=2 and not result['overlap'] and not result['out'],(w,h,result)
  assert not errors,(w,errors)
  print('Responsive OK',w,h,result,flush=True);ctx.close()
 # Direct reading from a previously watched trailer must not replay it.
 ctx,p,errors=make(393,800)
 p.goto(url+'?read=eradyn&skiptrailer=1&scena=biblioteca#library-world',wait_until='domcontentloaded')
 p.wait_for_selector('#individual-reader[open]',timeout=25000)
 assert p.locator('#bnd-book-trailer[open]').count()==0
 skip=p.locator('#individual-reader .ir-skip')
 if skip.is_visible():skip.click()
 p.wait_for_function('() => document.querySelector("#individual-reader").dataset.readerMode==="chapter"')
 p.wait_for_function('() => !document.querySelector("#individual-reader .ir-next").disabled')
 assert '1–2 / 15' in p.locator('.ir-count').inner_text(),p.locator('.ir-count').inner_text()
 p.locator('#individual-reader .ir-next').click()
 expect(p.locator('#individual-reader .ir-count')).to_contain_text('3–4',timeout=15000)
 layout=p.evaluate("""() => {let r=document.querySelector('#individual-reader'),n=r.querySelector('.ir-nav').getBoundingClientRect(),t=r.querySelector('.ir-top').getBoundingClientRect(),f=r.querySelector('.physical-spread').getBoundingClientRect();return {controlsInside:n.bottom<=innerHeight+1&&n.top>=0&&t.top>=0,paperBetween:(f.top+430/1280*f.height)>=t.bottom-2&&(f.top+1010/1280*f.height)<=n.top+2}}""")
 assert all(layout.values()),layout
 print('ERADYN: direct read, 15 pages, page turn OK',flush=True)
 assert not errors,errors;ctx.close()
 # Original cinematic flow: opening the book still plays the attached official trailer.
 ctx,p,errors=make(393,800)
 p.goto(url+'?scena=catalog#library-index',wait_until='domcontentloaded')
 p.wait_for_function('() => typeof window.openPhysicalReader==="function"')
 p.locator('#book-search').fill('ERADYN',timeout=10000)
 p.locator('#books-results .catalog-title[data-reader-slug="eradyn"]').click(timeout=10000)
 p.wait_for_selector('#bnd-book-trailer[open]',timeout=10000)
 p.wait_for_function('() => document.querySelector("#bnd-book-trailer video").readyState>=2',timeout=12000)
 assert 'eradyn.mp4' in p.locator('#bnd-book-trailer video').get_attribute('src')
 p.locator('#bnd-book-trailer .trailer-skip').click()
 p.wait_for_selector('#individual-reader[open]',timeout=25000)
 print('ERADYN: real trailer and handoff to reader OK',flush=True)
 assert not errors,errors;ctx.close()
 # No video for technical books, and no fabricated action in the reader.
 for slug in ['overpark','utcn']:
  ctx,p,errors=make(320,568,'reduce')
  p.goto(url+f'?read={slug}&scena=biblioteca#library-world',wait_until='domcontentloaded')
  p.wait_for_selector('#individual-reader[open]',timeout=25000)
  assert p.locator('#bnd-book-trailer[open]').count()==0
  assert not p.locator('.bnd-trailer-trigger').is_visible()
  assert not errors,errors
  print('No unavailable trailer control',slug,flush=True);ctx.close()
 b.close()
server.shutdown()
print('V6 refinement verification passed',flush=True)
