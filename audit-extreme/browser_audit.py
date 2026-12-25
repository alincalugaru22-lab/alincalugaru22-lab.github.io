"""Read-only render matrix with local production checkout. External requests blocked."""
import os,sys,json,time,functools,threading,http.server,re,mimetypes,traceback
from pathlib import Path
from urllib.parse import urlsplit,unquote
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright
ROOT=Path.cwd();OUT=Path(os.environ['QA_OUT']);OUT.mkdir(parents=True,exist_ok=True)
MODE=os.environ.get('QA_PROFILE','mobile390')
W,H={'mobile390':(390,844),'desktop1440':(1440,900),'small320':(320,640)}[MODE]
JOURNEY=os.environ.get('QA_JOURNEY')=='1'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):self.send_error(405)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start();ORIGIN='http://127.0.0.1:'+str(server.server_port)
MEDIA=re.compile(r'\.(mp4|webm|mov|mp3|wav|m4a|ogg|aac|flac|opus|m3u8)(?:$)',re.I)
GUARD="""(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')return Promise.reject(new DOMException('QA audio blocked','NotAllowedError'));this.muted=true;this.defaultMuted=true;return play.call(this)};if(window.AudioScheduledSourceNode)AudioScheduledSourceNode.prototype.start=function(){};window.addEventListener('volumechange',e=>{if(e.target instanceof HTMLMediaElement&&!e.target.muted)e.target.muted=true},true);
window.__qaVitals={lcp:0,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__qaVitals.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__qaVitals.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}
})()"""
METRICS="""()=>{let visible=e=>e.getClientRects().length&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&!e.closest('[inert],[aria-hidden=true]');let box=e=>{let b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};let label=e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('title')||e.getAttribute('name')||e.getAttribute('alt')||e.querySelector('img')?.alt||'').trim().slice(0,100);let controls=[...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter(e=>visible(e)&&!e.disabled);let imgs=[...document.images].filter(visible);return {title:document.title,href:location.pathname+location.hash,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,visibleH1:[...document.querySelectorAll('h1')].filter(visible).length,controls:controls.length,targetsUnder24:controls.filter(e=>{let b=box(e);return Math.min(b[2],b[3])<24}).map(e=>({label:label(e),box:box(e),tag:e.tagName})),targetsUnder44:controls.filter(e=>{let b=box(e);return Math.min(b[2],b[3])<44}).length,nameless:controls.filter(e=>!label(e)&&!e.getAttribute('aria-labelledby')&&!e.labels?.length).map(e=>({tag:e.tagName,box:box(e),id:e.id})),images:imgs.length,failedImages:imgs.filter(e=>e.currentSrc&&e.complete&&!e.naturalWidth).map(e=>new URL(e.currentSrc).pathname),overflowCandidates:[...document.querySelectorAll('main *,body>header *,body>footer *')].filter(visible).filter(e=>{let b=box(e);return b[2]>0&&(b[0]+b[2]>innerWidth+3||b[0]<-3)&&getComputedStyle(e).position!=='fixed'}).slice(0,15).map(e=>({tag:e.tagName,id:e.id,box:box(e),label:label(e)})),vitals:window.__qaVitals,domNodes:document.querySelectorAll('*').length}}"""
def router(r):
 u=urlsplit(r.request.url)
 if r.request.method not in ('GET','HEAD'):r.abort();return
 if u.hostname not in ('127.0.0.1','alinalexcalugaru.com','www.alinalexcalugaru.com'):r.abort();return
 if MEDIA.search(u.path) and (not JOURNEY or not u.path.lower().endswith(('.mp4','.webm'))):r.abort();return
 if u.hostname=='127.0.0.1':r.continue_();return
 p=(ROOT/unquote(u.path).lstrip('/')).resolve()
 if p.is_dir():p=p/'index.html'
 if not p.is_relative_to(ROOT) or not p.is_file():r.fulfill(status=404,body='Not found');return
 r.fulfill(path=str(p),content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
def context(browser,record=False):
 kw=dict(viewport={'width':W,'height':H},device_scale_factor=1,is_mobile=W<600,has_touch=W<600,locale='en-US',reduced_motion='no-preference')
 if record:kw.update(record_video_dir=str(OUT/'recordings'),record_video_size={'width':W,'height':H})
 c=browser.new_context(**kw);c.add_init_script(GUARD);c.route('**/*',router);return c
def safe_slug(s):return re.sub(r'[^a-zA-Z0-9._-]+','_',s).strip('_') or 'home'
def shot(p,name):p.screenshot(path=str(OUT/(safe_slug(name)+'.jpg')),type='jpeg',quality=72,timeout=10000)
def load(p,path):
 p.goto(ORIGIN+path,wait_until='domcontentloaded',timeout=20000);p.wait_for_timeout(250)
 try:p.evaluate("Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))])")
 except:pass
def counters(p):
 errors=[];bad=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:230]))
 p.on('response',lambda r:bad.append({'path':urlsplit(r.url).path,'status':r.status}) if r.status>=400 and urlsplit(r.url).hostname in ('127.0.0.1','alinalexcalugaru.com') else None)
 return errors,bad
def read_routes():
 urls=[urlsplit(e.text).path for e in ET.parse(ROOT/'sitemap.xml').getroot().iter() if e.tag.endswith('}loc')]
 extra=['/literary/latitude/atlas/','/coming-soon/','/author-experience/','/library/','/library-preview/','/404.html']
 return list(dict.fromkeys(urls+[x for x in extra if (ROOT/x.lstrip('/')).exists()]))
def axe(p):
 path=os.environ.get('AXE_PATH')
 if not path or not Path(path).exists():return None
 p.add_script_tag(path=path)
 return p.evaluate("""async()=>{if(!window.axe)return null;let x=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']});return x.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,nodes:v.nodes.slice(0,8).map(n=>({target:n.target,summary:n.failureSummary?.slice(0,300)}))}))}""")
def static(browser):
 c=context(browser);rows=[]
 for path in read_routes():
  p=c.new_page();errs,bad=counters(p);row={'route':path}
  try:
   load(p,path)
   # Force decode only visible images; no speculative loading of hidden SPA chapters.
   p.evaluate("""async()=>{const imgs=[...document.images].filter(e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getClientRects().length&&!e.closest('[inert],[aria-hidden=true]'));for(const i of imgs)if(i.currentSrc||i.getAttribute('src'))i.loading='eager';await Promise.race([Promise.allSettled(imgs.filter(i=>i.currentSrc||i.getAttribute('src')).map(i=>i.decode())),new Promise(r=>setTimeout(r,1800))])}""")
   row.update(p.evaluate(METRICS));shot(p,path)
   try:row['axe']=axe(p)
   except Exception as e:row['axeError']=str(e)[:180]
   row['status']='rendered'
  except Exception as e:row.update(status='error',error=str(e)[:300])
  row['jsErrors']=errs;row['httpErrors']=bad
  rows.append(row);p.close()
  (OUT/'routes.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
  print(MODE,path,row['status'],flush=True)
 c.close()
def journey(browser):
 c=context(browser,True);p=c.new_page();errs,bad=counters(p);rows=[]
 def step(name,fn):
  t=time.monotonic();row={'step':name}
  try:
   data=fn();row.update(status='PASS',data=data)
  except Exception as e:row.update(status='FAIL',error=str(e)[:900])
  row['elapsedMs']=round((time.monotonic()-t)*1000)
  try:shot(p,'journey-'+name)
  except Exception as e:row['screenshotError']=str(e)[:150]
  rows.append(row);(OUT/'journey.json').write_text(json.dumps({'steps':rows,'jsErrors':errs,'httpErrors':bad},indent=2,ensure_ascii=False))
  print(MODE,name,row['status'],flush=True)
 def state():
  return p.evaluate("""()=>({hash:location.hash,phase:document.querySelector('#book')?.dataset.phase,view:document.querySelector('#book')?.dataset.view,video:[...document.querySelectorAll('video')].filter(e=>e.currentSrc).map(v=>({id:v.id,file:new URL(v.currentSrc).pathname,time:v.currentTime,ready:v.readyState,paused:v.paused,error:v.error?.code})),layers:['world-scene','world-choices'].map(id=>{const e=document.getElementById(id);return e?{id,opacity:getComputedStyle(e).opacity,visibility:getComputedStyle(e).visibility}:null})})""")
 def enter():
  load(p,'/');p.locator('#portal').wait_for(state='visible',timeout=15000);p.wait_for_timeout(800);shot(p,'door-before')
  t=time.monotonic();p.locator('#portal').click(timeout=15000)
  samples=[]
  for i in range(72):
   p.wait_for_timeout(250)
   s=state();samples.append({'ms':round((time.monotonic()-t)*1000),**s})
   if i%4==0:shot(p,'entrance-second-'+str(i//4))
   if s['phase']=='world' and p.locator('#library-step').is_visible():break
  (OUT/'entrance-timeline.json').write_text(json.dumps(samples,indent=2))
  p.locator('#library-step').wait_for(state='visible',timeout=8000)
  return {'gardenMs':round((time.monotonic()-t)*1000),'state':state()}
 def scene(link,target):
  p.locator(link).click(timeout=10000);p.locator(target+'[aria-hidden=false]').wait_for(state='visible',timeout=12000);p.wait_for_timeout(300)
  return {'state':state(),'metrics':p.evaluate(METRICS)}
 def garden():
  home=p.locator('.bnd-quiet-home:visible')
  if home.count():home.first.click(timeout=8000)
  else:p.locator('a[href="#book"]:visible').first.click(timeout=8000)
  p.locator('#library-step').wait_for(state='visible',timeout=12000)
  return state()
 def contact():
  # Synthetic transport ONLY: browser route fulfills locally, no actual delivery.
  received=[]
  def reply(r):
   received.append(r.request.method)
   r.fulfill(status=200,content_type='application/json',body='{"success":true,"message":"QA mocked"}',headers={'Access-Control-Allow-Origin':'*'})
  p.route('https://api.web3forms.com/**',reply)
  f=p.locator('#aac-contact-contact-form')
  submit=f.locator('button[type=submit]')
  if not submit.is_enabled():raise AssertionError('Submit disabled')
  submit.click();p.wait_for_timeout(250);empty=f.locator('[role=status]').inner_text()
  f.locator('[name=name]').fill('QA Synthetic')
  f.locator('[name=email]').fill('qa@example.invalid')
  f.locator('[name=message]').fill('Synthetic browser audit, not a real letter.')
  submit.click();p.wait_for_timeout(1000)
  return {'emptyValidation':empty,'mockRequests':received,'status':f.locator('[role=status]').inner_text(),'messageRetained':bool(f.locator('[name=message]').input_value())}
 def atlas():
  p.locator('.literary-page--latitude').click(timeout=12000)
  f=p.frame_locator('#latitude-atlas-frame');f.locator('#worlds button').first.wait_for(timeout=20000)
  worlds=f.locator('#worlds button');worldrows=[]
  for i in range(worlds.count()):
   worlds.nth(i).click(timeout=7000);f.locator('#pieces button').first.wait_for(timeout=6000)
   pieces=f.locator('#pieces button');cols=[]
   for j in range(pieces.count()):
    pieces.nth(j).click(timeout=7000);p.wait_for_timeout(80)
    cols.append({'title':f.locator('#continent-title').inner_text(),'volume':f.locator('#volume-label').inner_text(),'status':f.locator('#volume-status').inner_text()})
   worldrows.append({'world':worlds.nth(i).inner_text(),'continents':cols})
   shot(p,'atlas-world-'+str(i))
  return {'worlds':worldrows,'total':sum(len(x['continents']) for x in worldrows)}
 def deep(path,target):
  load(p,path);p.locator(target).wait_for(state='visible',timeout=15000);return state()
 step('door-through-garden',enter)
 step('about-from-garden',lambda:scene('#world-choices .step--about a','#about'))
 step('about-return-to-garden',garden)
 step('contact-from-garden',lambda:scene('#world-choices .step--contact a','#contact'))
 step('contact-validation-and-mocked-submit',contact)
 step('contact-return-to-garden',garden)
 step('library-from-garden',lambda:scene('#library-step','#library-world'))
 step('literary-universe',lambda:scene('.book-choice--universe','#literary-universe'))
 step('atlas-all-continents',atlas)
 step('coming-soon',lambda:deep('/#coming-soon','#coming-soon'))
 step('published-books',lambda:deep('/#library','#library'))
 step('catalog-search',lambda:catalog_search(p))
 step('mood',lambda:mood(p))
 # Each trailer page is rendered in the matrix; exercise native local visual playback on every title.
 for file in sorted(ROOT.glob('books/*/trailer/index.html')):
  path='/'+str(file.relative_to(ROOT)).removesuffix('index.html')
  def play(path=path):
   load(p,path);v=p.locator('video').first;v.wait_for(state='visible',timeout=10000)
   v.evaluate("v=>{v.muted=true;v.play().catch(()=>{})}")
   p.wait_for_function("()=>{const v=document.querySelector('video');return v&&(v.currentTime>0.15||v.error)}",timeout=12000)
   result=v.evaluate("v=>({src:new URL(v.currentSrc).pathname,time:v.currentTime,ready:v.readyState,error:v.error?.code,dimensions:[v.videoWidth,v.videoHeight]})")
   if result['error'] or result['time']<=0:raise AssertionError(str(result))
   v.evaluate('v=>v.pause()');return result
  step('trailer-'+file.parent.parent.name,play)
 # Separate cold navigation lab, not field CWV.
 def lab():
  c2=context(browser);q=c2.new_page();dev=c2.new_cdp_session(q);dev.send('Network.enable');dev.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':200000,'uploadThroughput':93750});dev.send('Emulation.setCPUThrottlingRate',{'rate':4})
  t=time.monotonic();q.goto(ORIGIN+'/',wait_until='domcontentloaded',timeout=60000);q.wait_for_timeout(5000)
  d=q.evaluate("""()=>({vitals:window.__qaVitals,nav:performance.getEntriesByType('navigation')[0]?.toJSON(),resources:performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,duration:e.duration})),dom:document.querySelectorAll('*').length})""");shot(q,'lab-cold-home');c2.close();return d
 step('lab-cold-4x-cpu-1.6mbps',lab)
 c.close()
def catalog_search(p):
 load(p,'/#library-index')
 f=p.locator('#book-search');f.wait_for(state='visible',timeout=10000)
 f.fill('Nodia');p.wait_for_timeout(300);a=p.locator('#book-result').inner_text();f.fill('zzzz-no-title');p.wait_for_timeout(300);b=p.locator('#book-result').inner_text();f.fill('');p.wait_for_timeout(250)
 return {'Nodia':a,'none':b,'reset':p.locator('#book-result').inner_text()}
def mood(p):
 load(p,'/');p.locator('#bnd-mood-inscription').click(timeout=10000);d=p.locator('#bnd-mood-dialog');d.wait_for(state='visible',timeout=8000)
 return {'buttons':d.locator('button:visible').all_inner_texts(),'metrics':p.evaluate(METRICS)}
with sync_playwright() as pw:
 try:browser=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
 except:browser=pw.chromium.launch(headless=True,args=['--mute-audio'])
 if JOURNEY:journey(browser)
 else:static(browser)
 browser.close()
server.shutdown()
