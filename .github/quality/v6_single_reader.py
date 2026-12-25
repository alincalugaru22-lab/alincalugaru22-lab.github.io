import json, threading, http.server, re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path.cwd()
FREE_PAGES=15
TOTAL_PAGES=FREE_PAGES+1
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def copyfile(self,source,output):
  try:super().copyfile(source,output)
  except (BrokenPipeError,ConnectionResetError):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
books=json.loads((ROOT/'published/reader-data.json').read_text())
assert len(books)==38 and sum(bool(x.get('google_play')) for x in books)==8
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def make(w,h,reduce='reduce'):
  ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,reduced_motion=reduce,locale='fr-FR')
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE ERROR:',str(e),flush=True)))
  return ctx,p,errors
 def assert_layout(p,slug):
  layout=p.evaluate("""() => {let r=document.querySelector('#individual-reader'),h=r.querySelector('.sr-reading-header').getBoundingClientRect(),b=r.querySelector('#sr-book').getBoundingClientRect(),n=r.querySelector('.sr-navigation').getBoundingClientRect(),c=r.querySelector('#sr-sheet .sr-copy');return {width:b.width,height:b.height,valid:Math.abs(b.width-innerWidth)<2&&b.top>=h.bottom-1&&b.bottom<=n.top+1&&n.bottom<=innerHeight+1,overflow:c?c.scrollHeight-c.clientHeight:0,head:h.bottom,nav:n.bottom,viewport:innerHeight}}""")
  assert layout['valid'] and layout['overflow']<=2,(slug,layout)
 def check(p,book):
  slug=book['slug']
  print('Testing:',slug,flush=True)
  p.goto(url+f'?read={slug}&skiptrailer=1&scena=biblioteca#library-world',wait_until='domcontentloaded')
  p.wait_for_selector('#individual-reader[open][data-reader-mode="chapter"]',timeout=25000)
  expect(p.locator('#sr-counter')).to_have_text(f'1 / {TOTAL_PAGES}')
  assert_layout(p,slug)
  assert p.locator('#sr-sheet').inner_text().strip() or p.locator('#sr-sheet img').count(),slug
  for i in range(2,TOTAL_PAGES+1):
   p.locator('#sr-next').click();expect(p.locator('#sr-counter')).to_have_text(f'{i} / {TOTAL_PAGES}',timeout=12000)
   if i<TOTAL_PAGES:assert_layout(p,slug)
  img=p.locator('#sr-sheet .sr-promo img')
  p.wait_for_function("() => {const i=document.querySelector('#sr-sheet .sr-promo img');return i&&i.complete&&i.naturalWidth>0}",timeout=12000)
  assert img.get_attribute('src').endswith(f'{slug}.webp'),slug
  links=p.locator('#sr-sheet .sr-purchase a').evaluate_all('(a)=>a.map(x=>x.href)')
  assert any('amazon.' in l for l in links),slug
  if book.get('google_play'):assert book['google_play'] in links,slug
  assert p.locator('#sr-next').is_disabled()
  p.locator('#sr-prev').click();expect(p.locator('#sr-counter')).to_have_text(f'{FREE_PAGES} / {TOTAL_PAGES}')
  p.locator('#sr-replay').click();expect(p.locator('#individual-reader')).not_to_be_visible()
  print('All fifteen pages and purchase verified:',slug,flush=True)
 ctx,p,errors=make(393,800)
 for book in books:check(p,book)
 assert not errors,errors;ctx.close()
 for w,h in [(320,568),(844,390),(1366,768)]:
  ctx,p,errors=make(w,h)
  for slug in ['eradyn','overpark','moki-pip-the-carrot-map','moki-pip-the-last-christmas-light']:
   check(p,next(x for x in books if x['slug']==slug))
  assert not errors,errors;ctx.close()
 ctx,p,errors=make(393,800,'no-preference')
 p.goto(url+'?read=eradyn&skiptrailer=1&scena=biblioteca#library-world',wait_until='domcontentloaded')
 p.wait_for_selector('#individual-reader[open][data-reader-mode="chapter"]',timeout=25000)
 timing=p.locator('#sr-film').evaluate('(v)=>({time:v.currentTime,rate:v.playbackRate,paused:v.paused})')
 assert 4.48<=timing['time']<=4.75 and timing['rate']==1.125 and timing['paused'],timing
 p.locator('#sr-next').click();expect(p.locator('#sr-counter')).to_have_text(f'2 / {TOTAL_PAGES}',timeout=12000)
 assert p.locator('#sr-book').get_attribute('data-paper-engine') in ('canvas','webgl')
 p.locator('#sr-prev').click();expect(p.locator('#sr-counter')).to_have_text(f'1 / {TOTAL_PAGES}',timeout=12000)
 assert not errors,errors;print('Original film handoff and original paper engine:',timing,flush=True)
 ctx.close();browser.close()
server.shutdown()
print('V6 single-page reader validation passed',flush=True)
