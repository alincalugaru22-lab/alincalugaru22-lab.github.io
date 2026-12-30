"""Responsive editorial cards and original illustrated sample regression.
Run from repository root with QA_REPORT=/path/report.json python .github/quality/editorial_browser.py.
External requests, writes to the website and audio/video playback are blocked.
"""
import functools,http.server,json,os,re,threading,traceback
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
ROOT=Path.cwd();REPORT=Path(os.environ['QA_REPORT']);OUT=REPORT.parent;OUT.mkdir(parents=True,exist_ok=True)
ROUTES=[{'path': 'books/index.html', 'cards': 42}, {'path': 'international/de/index.html', 'cards': 3}, {'path': 'international/es/index.html', 'cards': 3}, {'path': 'international/fr/index.html', 'cards': 3}, {'path': 'international/index.html', 'cards': 3}, {'path': 'international/it/index.html', 'cards': 3}, {'path': 'international/pt/index.html', 'cards': 3}, {'path': 'international/ro/index.html', 'cards': 3}, {'path': 'news/index.html', 'cards': 4}, {'path': 'reading/books-about-artificial-intelligence/index.html', 'cards': 4}, {'path': 'reading/books-about-memory-and-identity/index.html', 'cards': 4}, {'path': 'reading/christmas-books/index.html', 'cards': 2}, {'path': 'reading/rabbit-books-for-kids/index.html', 'cards': 4}, {'path': 'reading/science-fiction-about-time-and-fate/index.html', 'cards': 4}, {'path': 'reading/science-fiction-mysteries/index.html', 'cards': 4}, {'path': 'reading/unusual-romantic-comedies/index.html', 'cards': 5}, {'path': 'series/l91-agency/index.html', 'cards': 50}, {'path': 'series/latitude-91/index.html', 'cards': 13}, {'path': 'series/moki-pip/index.html', 'cards': 3}, {'path': 'trailers/index.html', 'cards': 36}]
CARD='main :is(.book-card,.card)>a:first-child:has(>img):has(>:is(h2,h3))'
VIEWPORTS=[(320,640),(360,640),(390,844),(430,932),(1440,900)]
SAMPLES={'moki-pip-the-carrot-map':3,'moki-pip-the-sneezing-wood':1,'moki-pip-the-last-christmas-light':3}
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):self.send_error(405)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}'
def route(r):
 u=urlsplit(r.request.url)
 if not r.request.url.startswith(origin+'/') or r.request.method not in ('GET','HEAD') or re.search(r'\.(?:mp4|webm|mov|mp3|m4a|ogg|wav|aac|flac)(?:$)',u.path,re.I):r.abort();return
 r.continue_()
def context(browser,w,h):
 c=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,locale='en-US',reduced_motion='reduce',has_touch=w<600,is_mobile=w<600,service_workers='block',accept_downloads=False)
 c.set_default_timeout(12000);c.route('**/*',route)
 c.add_init_script("""(()=>{HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('QA media disabled','NotAllowedError'))};if(window.AudioScheduledSourceNode)AudioScheduledSourceNode.prototype.start=function(){}})()""")
 return c
def check(value,message):
 if not value:raise AssertionError(message)
def layout(p):
 return p.evaluate("""s=>({viewport:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,cards:[...document.querySelectorAll(s)].map(a=>{let i=a.querySelector(':scope>img'),h=a.querySelector(':scope>:is(h2,h3)'),c=a.parentElement,br=e=>e.getBoundingClientRect(),b=br(c),im=br(i),title=br(h),style=getComputedStyle(a);return{title:h.textContent.trim(),display:style.display,cardWidth:b.width,titleWidth:title.width,titleHeight:title.height,titleTop:title.top,imageBottom:im.bottom,imageWidth:im.width,loaded:i.complete&&i.naturalWidth>0,overflow:title.right>b.right+1||title.left<b.left-1}})})""",CARD)
def validate_layout(d,n,w,loaded):
 check(len(d['cards'])==n,f'wrong card count {len(d["cards"])} expected {n}')
 check(d['scrollWidth']<=d['viewport']+1,f'horizontal overflow {d["scrollWidth"]}/{d["viewport"]}')
 for c in d['cards']:
  check(not c['overflow'] and c['titleWidth']>=.78*c['cardWidth'] and c['titleWidth']>=.78*c['imageWidth'],f'compressed title: {c}')
  check(c['titleTop']>=c['imageBottom']-1,f'title not below cover: {c}')
  if w<=700:check(c['display']=='block',f'wrong mobile display: {c}')
  if loaded:check(c['loaded'],f'image not loaded: {c["title"]}')
def navigate(p,path):
 response=p.goto(origin+path,wait_until='domcontentloaded',timeout=20000)
 check(response and response.status==200,f'HTTP failure {path}')
def test_cards(p,entry,w,h):
 path='/'+entry['path'].removesuffix('index.html');navigate(p,path)
 p.locator(CARD).first.wait_for(state='visible');before=layout(p);validate_layout(before,entry['cards'],w,False)
 # Decode every cover, including below-fold lazy covers, to reproduce the recorded late reflow.
 p.evaluate("""async s=>{const images=[...document.querySelectorAll(s+' > img')];await Promise.all(images.map(async i=>{i.loading='eager';try{await i.decode()}catch{}}))}""",CARD)
 p.evaluate('() => document.fonts.ready.then(()=>true)');after=layout(p);validate_layout(after,entry['cards'],w,True)
 if entry['path']=='series/moki-pip/index.html':
  p.locator('.book-grid').scroll_into_view_if_needed();p.screenshot(path=str(OUT/f'moki-{w}x{h}.png'),timeout=15000)
 return {'cards':len(after['cards']),'minTitleRatio':round(min(c['titleWidth']/c['cardWidth'] for c in after['cards']),3),'imageLoaded':sum(c['loaded'] for c in after['cards'])}
def test_sample(p,slug,start,w,h):
 navigate(p,'/?read='+slug+'&skiptrailer=1#library-index');expect(p.locator('#sr-counter')).to_have_text('1 / 15')
 for pos in range(1,16):
  expect(p.locator('#sr-counter')).to_have_text(f'{pos} / 15');pic=p.locator('#sr-sheet .sr-picture img');expect(pic).to_be_visible();p.wait_for_function("() => {let i=document.querySelector('#sr-sheet .sr-picture img');return i?.complete&&i.naturalWidth>0}",timeout=12000)
  src=pic.get_attribute('src');check(src and src.endswith(f'/{slug}/{start+pos-1:02}.webp'),f'wrong page {pos}: {src}')
  check(bool(pic.get_attribute('alt').strip()),'missing text alternative')
  dimensions=pic.evaluate("""i=>{const a=i.getBoundingClientRect(),b=i.parentElement.getBoundingClientRect();return {fits:a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1,fit:getComputedStyle(i).objectFit,width:a.width,height:a.height,pictureWidth:b.width,pictureHeight:b.height}}""")
  check(dimensions['fits'] and dimensions['fit']=='contain' and dimensions['width']>=dimensions['pictureWidth']-1 and dimensions['height']>=dimensions['pictureHeight']-1,f'illustration clipped or not contained: {dimensions}')
  if slug=='moki-pip-the-last-christmas-light' and pos in (1,8,15):p.screenshot(path=str(OUT/f'christmas-{w}x{h}-{pos:02}.png'),timeout=12000)
  p.locator('#sr-next').press('Enter')
 expect(p.locator('#sr-counter')).to_have_text('Continue reading');expect(p.locator('.sr-promo')).to_be_visible();check(p.locator('.sr-promo .sr-purchase a').count()>0,'no original purchase link')
 p.locator('#sr-prev').press('Enter');expect(p.locator('#sr-counter')).to_have_text('15 / 15');expect(p.locator('#sr-sheet .sr-picture img')).to_be_visible()
 return {'pages':15,'purchase':True,'back':True}
def test_about_isolation(p,w,h):
 navigate(p,'/')
 if w<=600:
  # On phones the visible entrance is the door. Skip is keyboard-only.
  entry=p.locator('#portal')
  expect(entry).to_have_accessible_name('Enter the garden')
  entry.tap()
 else:
  p.locator('.studio-door' if p.locator('.studio-door').is_visible() else '#skip-intro').click()
 expect(p.locator('#book')).to_have_attribute('data-phase','world')
 expect(p.locator('#book')).to_have_attribute('data-garden-finished','')
 link=p.locator('#world-choices .step--about a');expect(link).to_be_visible(timeout=20000)
 p.wait_for_function("() => {let i=document.querySelector('#petals-poster');return i?.complete&&i.naturalWidth>0}",timeout=20000)
 def layers():
  return p.evaluate("""()=>{const book=document.querySelector('#book'),a=document.querySelector('#about'),g=document.querySelector('#world-scene'),c=document.querySelector('#world-choices'),home=document.querySelector('.bnd-quiet-home'),style=e=>getComputedStyle(e),rect=e=>e.getBoundingClientRect();return {background:style(book).backgroundColor,sceneOpacity:style(g).opacity,sceneVisibility:style(g).visibility,choicesOpacity:style(c).opacity,choicesVisibility:style(c).visibility,top:rect(a).top,homeBottom:rect(home).bottom,homeHeight:rect(home).height,scrollHeight:a.scrollHeight,clientHeight:a.clientHeight,poster:document.querySelector('#petals-poster').naturalWidth}}""")
 before=layers();check(before['sceneVisibility']=='visible' and before['sceneOpacity']=='1' and before['poster']>0,'garden not rendered before About')
 link.click();expect(p.locator('#about')).to_have_attribute('aria-hidden','false');expect(p.locator('.bnd-quiet-home')).to_be_visible()
 d=layers();check(d['sceneOpacity']=='0' and d['sceneVisibility']=='hidden' and d['choicesOpacity']=='0' and d['choicesVisibility']=='hidden','garden layers remain visible under About: '+str(d));check(d['background']=='rgb(15, 27, 42)','editorial home band not opaque navy: '+str(d));check(d['homeHeight']>=44 and d['homeBottom']<=d['top']+1 and d['scrollHeight']>d['clientHeight'],'biography or Home layout changed: '+str(d))
 p.screenshot(path=str(OUT/f'about-isolated-{w}x{h}.png'),timeout=15000)
 # HOME is deliberately the entrance, never the garden. Re-enter through the
 # same real control, then retain the original isolation and second-entry checks.
 p.locator('.bnd-quiet-home').click();expect(p.locator('#about')).to_have_attribute('aria-hidden','true')
 expect(p.locator('#book')).to_have_attribute('data-view','entrance')
 expect(p.locator('#book')).to_have_attribute('data-phase','intro')
 expect(p.locator('#about')).to_be_hidden()
 if w<=600:
  entry=p.locator('#portal');expect(entry).to_have_accessible_name('Enter the garden');entry.tap()
 else:
  p.locator('.studio-door' if p.locator('.studio-door').is_visible() else '#skip-intro').click()
 expect(p.locator('#book')).to_have_attribute('data-phase','world',timeout=20000)
 expect(p.locator('#book')).to_have_attribute('data-garden-finished','',timeout=20000)
 expect(link).to_be_visible(timeout=20000)
 expect(p.locator('#world-return')).to_be_visible()
 expect(p.locator('#library-world')).to_be_hidden()
 after=layers();check(after['sceneOpacity']=='1' and after['sceneVisibility']=='visible' and after['poster']>0,'garden not restored: '+str(after))
 link.click();expect(p.locator('#about')).to_have_attribute('aria-hidden','false');check(layers()['sceneOpacity']=='0','garden visible on second About entry')
 return {'about':'opaque', 'homeToEntrance':True,'gardenRestored':True,'secondEntry':True,'homeHeight':d['homeHeight']}
def test_rotation_invitation(p,w,h):
 navigate(p,'/')
 hint=p.locator('#bnd-rotate-hint')
 expect(p.locator('#book')).to_have_attribute('data-phase','intro')
 if w>=1000:
  expect(hint).to_be_hidden()
  return {'desktopHidden':True}
 expect(hint).to_be_visible()
 expect(hint.locator('.cinematic-caption')).to_contain_text('Discover the cinematic view')
 p.evaluate('() => document.fonts.ready.then(()=>true)')
 bounds=hint.bounding_box()
 check(bounds and bounds['x']>=0 and bounds['x']+bounds['width']<=w+1 and bounds['y']>=0 and bounds['y']+bounds['height']<=h+1,'rotation hint clipped')
 check(hint.evaluate('(el)=>getComputedStyle(el).pointerEvents')=='none','optional hint intercepts taps')
 mood=p.locator('#bnd-mood-inscription')
 expect(mood).to_be_visible()
 m=mood.bounding_box()
 check(m and bounds['y']+bounds['height']<=m['y']+1,'rotation hint overlaps mood control')
 p.screenshot(path=str(OUT/f'cinematic-hint-{w}x{h}.png'),timeout=15000)
 p.set_viewport_size({'width':h,'height':w})
 expect(hint).to_be_hidden()
 p.set_viewport_size({'width':w,'height':h})
 expect(hint).to_be_visible()
 return {'portraitVisible':True,'landscapeHidden':True,'gapPx':round(m['y']-bounds['y']-bounds['height'],2)}
def test_coming_soon_controls(p,w,h):
 # The direct section also opens correctly on mobile, where the studio door
 # is not the desktop navigation. The iframe's motion control must never be
 # covered by the parent's audio control.
 navigate(p,'/#coming-soon')
 iframe=p.locator('#coming-soon-frame-host iframe')
 expect(iframe).to_be_visible(timeout=20000)
 embedded=p.frame_locator('#coming-soon-frame-host iframe')
 motion=embedded.locator('#motion')
 sound=p.locator('#book > .chapter-sound:visible')
 expect(motion).to_be_visible();expect(sound).to_be_visible()
 expect(embedded.locator('html')).to_have_attribute('data-bnd-embedded','')
 # Playwright's bounding boxes are relative to the main viewport, even
 # for elements inside a child frame.
 m=motion.bounding_box();a=sound.bounding_box()
 check(m and a and m['height']>=44 and a['height']>=44,'missing/undersized control')
 overlap=max(0,min(m['x']+m['width'],a['x']+a['width'])-max(m['x'],a['x']))*max(0,min(m['y']+m['height'],a['y']+a['height'])-max(m['y'],a['y']))
 check(overlap==0,f'Coming Soon motion and sound overlap: {m}, {a}')
 check(m['y']>=a['y']+a['height']+4,f'no clear vertical gap: {m}, {a}')
 # A native click must reach the motion control, not the overlaid parent.
 motion.click()
 embedded.get_by_role('button',name='View all forthcoming volumes').click()
 expect(embedded.locator('#programme')).to_be_visible()
 expect(embedded.locator('#programme-content .world-group li')).to_have_count(37)
 embedded.get_by_role('button',name='Close forthcoming volumes').click()
 p.screenshot(path=str(OUT/f'coming-soon-{w}x{h}.png'),timeout=15000)
 # Direct public landing must keep the original standalone top row.
 navigate(p,'/coming-soon/')
 expect(p.locator('#motion')).to_be_visible()
 check(p.locator('html').get_attribute('data-bnd-embedded') is None,'embedded CSS leaked to standalone page')
 home=p.get_by_role('link',name="Home on the author's website").bounding_box()
 standalone=p.locator('#motion').bounding_box()
 check(home and standalone and abs(home['y']-standalone['y'])<=1,'standalone top row shifted')
 return {'overlapPx':overlap,'verticalGapPx':round(m['y']-a['y']-a['height'],2),'forthcoming':37,'standaloneUnchanged':True}
def test_awards_polish(p,w,h):
 # Test the changes without following external store links or sending forms.
 navigate(p,'/books/')
 expect(p.locator('.book-card')).to_have_count(42)
 expect(p.locator('a[href*="amazon.co.jp"]').first).to_contain_text('Amazon.co.jp')
 check(p.locator('.book-card').filter(has_text='NODIA').first.locator('p').first.inner_text()=='English · Science fiction','wrong NODIA genre')
 navigate(p,'/books/the-last-step-the-first-trace/')
 select=p.locator('select[data-amazon-store]').first
 expect(select).to_be_visible()
 select.select_option('fr')
 expect(p.locator('main a[href*="amazon.fr/s?k="]').first).to_contain_text('Find on Amazon.fr')
 select.select_option('original')
 expect(p.locator('main a[href*="amazon.co.jp/dp/"]').first).to_contain_text('Amazon.co.jp')
 navigate(p,'/literary/latitude/terra/#visual-description')
 expect(p.locator('#visual-description')).to_have_attribute('open','')
 expect(p.locator('#visual-description li')).to_have_count(9)
 p.locator('#visual-description summary').press('Enter')
 check(p.locator('#visual-description').get_attribute('open') is None,'visual description toggle failed')
 navigate(p,'/published/gallery/')
 expect(p.locator('#book-count')).to_have_text('42 published titles')
 btn=p.locator('.book-button').first
 expect(btn).to_be_visible()
 check(btn.locator('img').get_attribute('alt')=='','duplicate accessible cover name')
 btn.click()
 expect(p.locator('#buy-link')).to_be_visible()
 p.locator('#amazon-store').select_option('jp')
 expect(p.locator('#buy-link')).to_contain_text('Amazon.co.jp')
 p.locator('#close-book').click()
 check(p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+1'),'gallery overflow')
 return {'catalogue':42,'marketplace':'verified','visualDescription':9,'gallery':'verified'}
rows=[]
def run(browser,w,h,name,fn):
 c=context(browser,w,h);p=c.new_page();row={'name':name,'viewport':f'{w}x{h}','status':'FAIL'};errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 try:
  row.update(fn(p));check(not errors,'page JS error: '+str(errors[:2]));row['status']='PASS'
 except Exception as e:
  row['failure']=str(e)[:1200]
  try:p.screenshot(path=str(OUT/f'failed-{len(rows)}-{w}x{h}.png'),timeout=5000)
  except Exception:pass
 finally:
  c.close();rows.append(row);print(json.dumps(row),flush=True)
with sync_playwright() as pw:
 try:browser=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
 except Exception:browser=pw.chromium.launch(headless=True,args=['--mute-audio'])
 for w,h in VIEWPORTS:
  for entry in ROUTES:run(browser,w,h,entry['path'],lambda p,e=entry:test_cards(p,e,w,h))
 for w,h in [(320,640),(390,844),(1440,900)]:
  for slug,start in SAMPLES.items():run(browser,w,h,'sample:'+slug,lambda p,s=slug,n=start:test_sample(p,s,n,w,h))
 for w,h in VIEWPORTS:run(browser,w,h,"about-garden-isolation",lambda p:test_about_isolation(p,w,h))
 for w,h in [*VIEWPORTS,(844,390)]:run(browser,w,h,"coming-soon-controls",lambda p:test_coming_soon_controls(p,w,h))
 for w,h in [(360,640),(390,844),(844,390),(1440,900)]:run(browser,w,h,"awards-polish",lambda p:test_awards_polish(p,w,h))
 for w,h in VIEWPORTS:run(browser,w,h,"cinematic-invitation",lambda p:test_rotation_invitation(p,w,h))
 browser.close()
server.shutdown();REPORT.write_text(json.dumps(rows,indent=2));check(all(r['status']=='PASS' for r in rows),f'{sum(r["status"]!="PASS" for r in rows)} FAIL')
print('PASS: 100 page/viewport checks, 950 card instances, 9 complete illustrated preview journeys, 5 About garden-isolation journeys, 6 Coming Soon control-layout checks, 4 final-polish viewport checks, 5 cinematic-invitation checks',flush=True)
