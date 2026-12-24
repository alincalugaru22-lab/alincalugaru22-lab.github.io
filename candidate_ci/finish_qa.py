"""Public-site candidate only: local browser QA, no external traffic or audio."""
import argparse,contextlib,functools,http.server,json,re,threading,time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
ROOT=Path.cwd()
REPORT=Path(__import__('os').environ['QA_REPORT'])
OUT=REPORT.parent;OUT.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):self.send_error(405)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
allowed_video={'/entrance/door-ambient-planar-v43.mp4','/entrance/door-v6-lettered.mp4','/garden/arrival-3s-desktop.mp4','/garden/arrival-3s-mobile.mp4','/garden/v6-nature-desktop.mp4','/garden/v6-nature-mobile.mp4'}
def route(r):
 u=urlsplit(r.request.url)
 if not r.request.url.startswith(origin+'/'):r.abort();return
 if r.request.method not in ('GET','HEAD'):r.abort();return
 if re.search(r'\.(?:mp4|webm|mov|mp3|m4a|ogg|wav|aac|flac)(?:$)',u.path,re.I) and u.path not in allowed_video:r.abort();return
 r.continue_()
def context(browser,w,h,motion='reduce'):
 c=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,locale='en-US',reduced_motion=motion,has_touch=w<600,is_mobile=w<600,service_workers='block',accept_downloads=False)
 c.set_default_timeout(12000);c.route('**/*',route)
 c.add_init_script("""(() => {const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')return Promise.reject(new DOMException('QA audio disabled','NotAllowedError'));this.muted=true;return play.call(this)};if(window.AudioScheduledSourceNode)AudioScheduledSourceNode.prototype.start=function(){};})()""")
 return c
def check(v,label):
 if not v:raise AssertionError(label)
def navigate(p,path):p.goto(origin+path,wait_until='domcontentloaded',timeout=20000)
def snap(p,name):p.screenshot(path=str(OUT/(name+'.png')),animations='allow',timeout=12000)
def home(p,w,h):
 result=[]
 for section,param in [('about','autor'),('contact','contact')]:
  navigate(p,'/?scena='+param)
  expect(p.locator('#'+section)).to_have_attribute('aria-hidden','false')
  expect(p.locator('.bnd-quiet-home')).to_be_visible()
  d=p.evaluate("""s=>{const a=document.querySelector('.bnd-quiet-home').getBoundingClientRect(),b=document.getElementById(s).getBoundingClientRect();return {homeBottom:a.bottom,sectionTop:b.top,homeHeight:a.height,sectionHeight:b.height}}""",section)
  check(d['homeHeight']>=44,'home_touch_target');check(d['homeBottom']<=d['sectionTop']+1,'home_overlaps_section');check(d['sectionHeight']>0,'editorial_section_not_visible')
  snap(p,f'{section}-{w}x{h}')
  p.locator('.bnd-quiet-home').click()
  expect(p.locator('#book')).to_have_attribute('data-phase','world')
  expect(p.locator('#book')).to_have_attribute('data-view','scene')
  check(p.evaluate('location.hash')=='#book','home_hash')
  result.append({'section':section,**d,'returns_to_garden':True})
 return result
def published(p):
 navigate(p,'/#library');expect(p.locator('#library')).to_have_attribute('data-book-state','open')
 expect(p.locator('#published-count')).to_have_text('1 / 38')
 p.locator('#published-next').click();expect(p.locator('#published-count')).to_have_text('2 / 38')
 p.locator('#library a[href="#library-world"]').click();expect(p.locator('#library-world')).to_have_attribute('aria-hidden','false')
 p.locator('#library-world a[href="#library"]').click();expect(p.locator('#library')).to_have_attribute('aria-hidden','false')
 expect(p.locator('#library')).to_have_attribute('data-book-state','open')
 expect(p.locator('#published-count')).to_have_text('2 / 38')
 return {'preserved_position':2,'returns_open':True}
def genre(p):
 navigate(p,'/#library-index')
 expect(p.locator('#library-index')).to_have_attribute('aria-hidden','false')
 p.locator('#book-genre').select_option('Speculative fiction')
 count=p.locator('#books-results li:not([hidden])').count()
 check(count==12,'speculative_count')
 p.locator('#book-genre').select_option('')
 check(p.locator('#books-results li:not([hidden])').count()==38,'all_titles_count')
 return {'speculative':count,'all':38}
def promo(p,w,h):
 navigate(p,'/?read=vareth&skiptrailer=1#library-index')
 expect(p.locator('#sr-counter')).to_have_text('1 / 16')
 for n in range(2,17):
  p.locator('#sr-next').press('Enter');expect(p.locator('#sr-counter')).to_have_text(f'{n} / 16')
 expect(p.locator('.sr-promo')).to_be_visible()
 snap(p,f'promo-{w}x{h}')
 d=p.evaluate("""()=>{const p=document.querySelector('.sr-promo'),r=p.getBoundingClientRect(),items=[...p.querySelectorAll('button[data-bnd-save-slug],.bnd-share-book')];return {client:p.clientHeight,scroll:p.scrollHeight,actions:items.map(e=>{let b=e.getBoundingClientRect();return {height:b.height,visible:b.bottom<=r.bottom+1&&b.top>=r.top-1}})}}""")
 check(len(d['actions'])==2,'missing_save_share')
 check(all(x['height']>=44 for x in d['actions']),'save_share_touch_target')
 if h>=844:check(all(x['visible'] for x in d['actions']),'save_share_not_visible_initially')
 else:
  p.locator('.sr-promo button[data-bnd-save-slug]').scroll_into_view_if_needed()
  check(p.locator('.sr-promo button[data-bnd-save-slug]').is_visible(),'save_scroll')
 return d
def motion(p,w,h):
 navigate(p,'/');expect(p.locator('#portal')).to_be_visible()
 p.wait_for_function("() => (document.getElementById('film')?.readyState ?? 0)>=2",timeout=12000)
 snap(p,f'entry-before-{w}x{h}')
 p.locator('#portal').click()
 p.wait_for_function("() => document.getElementById('book')?.dataset.phase==='opening'",timeout=12000)
 p.wait_for_function("() => document.getElementById('opening-film')?.currentTime>.08",timeout=4000)
 snap(p,f'entry-handoff-{w}x{h}')
 p.wait_for_function("() => document.getElementById('opening-film')?.currentTime>=6",timeout=12000)
 snap(p,f'entry-light-{w}x{h}')
 p.wait_for_function("() => document.getElementById('book')?.dataset.phase==='world'",timeout=7000)
 t=p.locator('#opening-film').evaluate('(v)=>v.currentTime')
 check(8.35<=t<9.5,'opening_duration')
 p.wait_for_function("() => document.getElementById('book')?.hasAttribute('data-petals-visible')",timeout=12000)
 snap(p,f'garden-{w}x{h}')
 return {'film_seconds':round(t,3),'garden_reached':True}
results=[]
def run(browser,name,w,h,test,normal=False):
 c=context(browser,w,h,'no-preference' if normal else 'reduce');p=c.new_page();errors=[]
 p.on('pageerror',lambda e: errors.append(type(e).__name__))
 row={'test':name,'viewport':f'{w}x{h}','status':'FAIL'}
 try:
  row['data']=test(p,w,h) if name in ('home','promo','motion') else test(p)
  check(not errors,'browser_page_error')
  row['status']='PASS'
 except Exception as e:
  row['failure']=str(e)[:1000]
  if name=='motion':
   with contextlib.suppress(Exception):
    row['state']=p.evaluate("""()=>({phase:document.getElementById('book')?.dataset.phase,video:[...document.querySelectorAll('#film,#opening-film,#world-film')].map(v=>({id:v.id,ready:v.readyState,time:v.currentTime,paused:v.paused,error:v.error?.code,src:v.currentSrc}))})""")
   with contextlib.suppress(Exception):snap(p,f'motion-failure-{w}x{h}')
 finally:
  c.close();results.append(row);print(json.dumps(row),flush=True)
with sync_playwright() as pw:
 try:browser=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--autoplay-policy=no-user-gesture-required'])
 except Exception:browser=pw.chromium.launch(headless=True,args=['--mute-audio','--autoplay-policy=no-user-gesture-required'])
 for w,h in [(390,844),(1440,900)]:
  run(browser,'motion',w,h,motion,True)
 browser.close()
server.shutdown()
REPORT.write_text(json.dumps(results,indent=2))
raise SystemExit(0 if all(r['status']=='PASS' for r in results) else 1)
