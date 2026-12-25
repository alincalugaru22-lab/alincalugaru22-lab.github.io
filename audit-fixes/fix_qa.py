"""Production candidate QA: controlled local Chromium, no real mail or audio."""
import json,os,sys,threading,functools,http.server,re,time,statistics
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
ROOT=Path.cwd()
OUT=Path(os.environ['QA_OUT']);OUT.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):self.send_error(405)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
ORIGIN=f'http://127.0.0.1:{server.server_port}'
AUDIO=re.compile(r'\.(mp3|wav|m4a|ogg|aac|flac|opus)(?:$)',re.I)
MEDIA=re.compile(r'\.(mp4|webm|mov)(?:$)',re.I)
GUARD="""(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO')return Promise.reject(new DOMException('QA audio blocked','NotAllowedError'));this.muted=true;this.defaultMuted=true;return play.call(this)};if(window.AudioScheduledSourceNode)AudioScheduledSourceNode.prototype.start=function(){};window.addEventListener('volumechange',e=>{if(e.target instanceof HTMLMediaElement&&!e.target.muted)e.target.muted=true},true);
window.__qa={lcp:0,lcpEntries:[],shifts:[]};try{new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__qa.lcp=e.startTime;window.__qa.lcpEntries.push({t:e.startTime,url:e.url?.split('/').pop(),node:e.element?.id||e.element?.className,size:e.size})}}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__qa.shifts.push({t:e.startTime,value:e.value,sources:e.sources.map(s=>({node:s.node?.id||s.node?.className||s.node?.tagName,previous:s.previousRect.toJSON(),current:s.currentRect.toJSON()}))})}).observe({type:'layout-shift',buffered:true})}catch{}
})()"""
def context(browser,w,h,media=False,reduced=False):
 c=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=w<600,has_touch=w<600,locale='en-US',reduced_motion='reduce' if reduced else 'no-preference')
 c.add_init_script(GUARD)
 def router(r):
  u=urlsplit(r.request.url)
  if u.hostname!='127.0.0.1' or r.request.method not in ('GET','HEAD') or AUDIO.search(u.path) or (not media and MEDIA.search(u.path)):r.abort();return
  r.continue_()
 c.route('**/*',router);return c
def session_cls(shifts):
 score=0;curr=0;first=prev=None
 for e in shifts:
  t=e['t']
  if first is None or t-prev>=1000 or t-first>=5000:first=t;curr=0
  curr+=e['value'];score=max(score,curr);prev=t
 return score
def perf(browser,w,h):
 result=[]
 for i in range(3):
  c=context(browser,w,h);p=c.new_page();dev=c.new_cdp_session(p)
  dev.send('Network.enable');dev.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':200000,'uploadThroughput':93750});dev.send('Emulation.setCPUThrottlingRate',{'rate':4})
  p.goto(ORIGIN+'/',wait_until='domcontentloaded',timeout=65000);p.wait_for_timeout(5000)
  d=p.evaluate("""()=>({vitals:window.__qa,nav:performance.getEntriesByType('navigation')[0]?.toJSON(),resources:performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,duration:e.duration})),geometry:document.querySelector('#bnd-old-frame').getBoundingClientRect().toJSON()})""")
  d['clsSession']=session_cls(d['vitals']['shifts']);d['totalShift']=sum(x['value'] for x in d['vitals']['shifts']);d['totalTransfer']=sum(x['transfer'] for x in d['resources'])+d['nav']['transferSize'];result.append(d)
  p.screenshot(path=str(OUT/f'cold-{w}-{i+1}.jpg'),type='jpeg',quality=80)
  c.close()
  print(w,i+1,d['vitals']['lcp'],d['clsSession'],d['totalTransfer'],flush=True)
  (OUT/'perf.json').write_text(json.dumps(result,indent=2))
 return result
def load(p,path):
 p.goto(ORIGIN+path,wait_until='domcontentloaded',timeout=25000);p.wait_for_timeout(250)
def axe(p):
 p.add_script_tag(path=os.environ['AXE_PATH'])
 return p.evaluate("""async()=>{let x=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']});return x.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,nodes:v.nodes.map(n=>n.target)}))}""")
def assert_(v,m):
 if not v:raise AssertionError(m)
def targeted(browser,w,h):
 c=context(browser,w,h,media=True);p=c.new_page();steps=[];errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 def run(name,fn):
  try:data=fn();steps.append({'name':name,'status':'PASS','data':data})
  except Exception as e:steps.append({'name':name,'status':'FAIL','error':str(e)[:800]})
  (OUT/'targeted.json').write_text(json.dumps({'steps':steps,'jsErrors':errs},indent=2,ensure_ascii=False));print(name,steps[-1]['status'],steps[-1].get('error',''),flush=True)
 def layout():
  load(p,'/')
  p.locator('#portal').wait_for(state='visible',timeout=10000)
  d=p.evaluate("""()=>({frame:document.querySelector('#bnd-old-frame').getBoundingClientRect().toJSON(),w:innerWidth,h:innerHeight,poster:document.querySelector('#entrance-fallback').naturalWidth})""")
  assert_(d['frame']['height']>0 and d['poster']>0,str(d))
  p.screenshot(path=str(OUT/'door-before.jpg'),type='jpeg',quality=84);return d
 run('intro-geometry',layout)
 def transition():
  p.locator('#portal').click(timeout=15000);p.locator('#book[data-phase="opening"]').wait_for(state="attached",timeout=15000)
  d=p.evaluate("""()=>({old:getComputedStyle(document.querySelector('#bnd-old-door')).display,opacity:getComputedStyle(document.querySelector('#opening-film')).opacity,time:document.querySelector('#opening-film').currentTime,ready:document.querySelector('#opening-film').readyState})""")
  assert_(d['old']=='none' and d['opacity']=='1' and d['ready']>=2,str(d))
  p.screenshot(path=str(OUT/'door-first-decoded.jpg'),type='jpeg',quality=84)
  p.locator('#book[data-garden-home][data-petals-visible]').wait_for(state='attached',timeout=30000);p.locator('#library-step').wait_for(state='visible',timeout=10000);p.screenshot(path=str(OUT/'garden.jpg'),type='jpeg',quality=84)
  return d
 run('clean-cut-and-garden',transition)
 def isolated(section,existing=None):
  c2=context(browser,w,h,media=False,reduced=True) if existing is None else None
  q=c2.new_page() if c2 else existing
  if c2:q.on('pageerror',lambda e:errs.append(str(e)))
  try:
   if existing is None:
    load(q,'/');q.locator('#skip-intro').click(timeout=15000)
    q.locator('#book[data-phase="world"][data-garden-finished]').wait_for(state='attached',timeout=20000)
   link=q.locator('#world-choices .step--'+section+' a');link.click(timeout=20000)
   q.locator('#'+section+'[aria-hidden=false]').wait_for(state='visible',timeout=10000)
   d=q.evaluate("""id=>{const b=document.querySelector('#book'),s=document.querySelector('#'+id),g=document.querySelector('#world-scene'),c=document.querySelector('#world-choices'),h=document.querySelector('.bnd-quiet-home');return {sceneVisibility:getComputedStyle(g).visibility,sceneOpacity:getComputedStyle(g).opacity,choicesVisibility:getComputedStyle(c).visibility,choicesOpacity:getComputedStyle(c).opacity,background:getComputedStyle(b).backgroundColor,top:s.getBoundingClientRect().top,homeBottom:h.getBoundingClientRect().bottom,width:s.clientWidth}}""",section)
   assert_(d['sceneVisibility']=='hidden' and d['sceneOpacity']=='0' and d['choicesVisibility']=='hidden' and d['choicesOpacity']=='0' and d['top']>=d['homeBottom']-1,str(d))
   q.screenshot(path=str(OUT/('isolated-'+section+('-motion' if existing else '')+'.jpg')),type='jpeg',quality=84)
   q.locator('.bnd-quiet-home').click()
   try:
    q.locator('#'+section+'[aria-hidden=true]').wait_for(state='attached',timeout=10000)
    q.locator('#book[data-phase="world"][data-view="scene"][data-garden-home]').wait_for(state='attached',timeout=12000)
    link.wait_for(state='visible',timeout=20000)
   except Exception as e:
    state=q.evaluate("""()=>({hash:location.hash,book:[...document.querySelector('#book').attributes].map(a=>[a.name,a.value]),garden:document.querySelector('#world-choices').hidden,library:document.querySelector('#library-step').getBoundingClientRect().toJSON()})""")
    raise AssertionError(str(e)[:250]+' '+str(state))
   assert_(q.evaluate("getComputedStyle(document.querySelector('#world-scene')).visibility")=='visible','garden not restored')
   link.click(timeout=12000);q.locator('#'+section+'[aria-hidden=false]').wait_for(state='attached',timeout=10000)
   d['gardenRestored']=True;d['secondEntry']=True
   return d
  finally:
   if c2:c2.close()
 if steps[-1]['status']=='PASS':run('contact-motion-return',lambda:isolated('contact',p))
 for section in ['contact','about']:run(section+'-isolated-then-return',lambda section=section:isolated(section))
 def form():
  load(p,'/contact/');f=p.locator('#aac-contact-contact-form');f.locator('button[type=submit]').wait_for(state='visible',timeout=10000)
  r={'requests':0};mode={'status':429}
  def response(route):
   r['requests']+=1
   if mode['status']==0:route.abort()
   else:route.fulfill(status=mode['status'],content_type='application/json',body=json.dumps({'success':mode['status']==200}),headers={'Access-Control-Allow-Origin':'*'})
  p.route('https://api.web3forms.com/**',response)
  f.locator('button[type=submit]').click();assert_('enter your name' in f.locator('[role=status]').inner_text().lower(),'validation')
  for name,value in [('name','QA Synthetic'),('email','qa@example.invalid'),('message','Synthetic audit only, no real letter.')]:f.locator('[name='+name+']').fill(value)
  statuses=[]
  for status in [429,500,0,200]:
   mode['status']=status;f.locator('button[type=submit]').click()
   p.locator('#aac-contact-contact-form[aria-busy="false"]').wait_for(state="attached",timeout=10000)
   msg=f.locator('[role=status]').inner_text();retained=bool(f.locator('[name=message]').input_value())
   assert_((status==200 and 'has been sent' in msg and not retained) or (status!=200 and 'has been sent' not in msg and retained),str([status,msg,retained]))
   statuses.append({'mockStatus':status,'message':msg,'letterRetained':retained})
  p.unroute('https://api.web3forms.com/**',response);return statuses
 run('contact-mocked-failures-success',form)
 def catalog():
  load(p,'/books/');p.locator('#childrens-books .book-card img').first.wait_for(state='visible')
  d=p.evaluate("""()=>({firstCoverY:document.querySelector('#childrens-books .book-card img').getBoundingClientRect().top,books:document.querySelectorAll('.book-grid .book-card').length,scrollWidth:document.documentElement.scrollWidth,width:innerWidth,utility:[...document.querySelectorAll('.catalogue-utility-actions a')].map(e=>e.getBoundingClientRect().height)})""")
  assert_(d['books']==38 and d['scrollWidth']<=d['width']+1 and all(n>=44 for n in d['utility']),str(d))
  p.screenshot(path=str(OUT/'catalogue.jpg'),type='jpeg',quality=84);return d
 run('catalogue-layout',catalog)
 for route in ['/about/','/newsletter/','/books/']:
  def accessible(route=route):
   load(p,route);d=axe(p);p.screenshot(path=str(OUT/('axe-'+route.strip('/')+'.jpg')),type='jpeg',quality=80)
   assert_(not d,str(d));return d
  run('axe-'+route,accessible)
 def universe():
  load(p,'/#library-world');p.locator('.book-choice--universe').wait_for(state='visible',timeout=15000);p.locator('.book-choice--universe').click()
  p.locator('#literary-universe[aria-hidden=false]').wait_for(state='visible',timeout=15000)
  p.screenshot(path=str(OUT/'universe-turn.jpg'),type='jpeg',quality=84)
  p.wait_for_timeout(3800)
  p.screenshot(path=str(OUT/'universe-open.jpg'),type='jpeg',quality=84)
  d=p.evaluate("""()=>({seam:getComputedStyle(document.querySelector('.literary-turn'),'::before').maskImage,desk:getComputedStyle(document.querySelector('.literary-desk')).maskImage,spread:getComputedStyle(document.querySelector('.literary-spread')).maskImage,latitude:document.querySelector('.literary-page--latitude').getBoundingClientRect().toJSON(),moki:document.querySelector('.literary-page--moki').getBoundingClientRect().toJSON()})""")
  assert_(d['latitude']['width']>0 and d['moki']['width']>0,str(d))
  if 1.2<=w/h<=2:assert_(d['seam'].count('linear-gradient')==1 and d['spread'].count('linear-gradient')==1,str(d))
  p.locator('.literary-page--latitude').click(timeout=12000);p.frame_locator('#latitude-atlas-frame').locator('#worlds button').first.wait_for(timeout=20000)
  return d
 run('literary-turn-atlas',universe)
 c.close()
 assert_(all(s['status']=='PASS' for s in steps) and not errs, str([s for s in steps if s['status']=='FAIL'])+str(errs))
with sync_playwright() as pw:
 try:browser=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio'])
 except:browser=pw.chromium.launch(headless=True,args=['--mute-audio'])
 w,h=map(int,os.environ.get('QA_VIEW','390x844').split('x'))
 if os.environ.get('QA_MODE')=='perf':perf(browser,w,h)
 else:targeted(browser,w,h)
 browser.close()
server.shutdown()
