import os, sys, json, threading, functools, http.server, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd()
REPORT=Path(os.environ.get("RUNNER_TEMP","/tmp"))/"atlas-report"
REPORT.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/literary/latitude/atlas/"
with sync_playwright() as p:
 for mode in ["desktop","mobile","fallback"]:
  flags=["--no-sandbox","--disable-dev-shm-usage","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
  if mode=="fallback":flags.append("--disable-webgl")
  browser=p.chromium.launch(headless=True,args=flags)
  mobile=mode!="desktop"
  page=browser.new_page(viewport={"width":393,"height":852} if mobile else {"width":1440,"height":900},is_mobile=mobile,has_touch=mobile,device_scale_factor=2 if mobile else 1)
  errors=[]
  page.on("pageerror",lambda e: errors.append(str(e)))
  page.on("response",lambda r: errors.append(f"{r.status} {r.url}") if r.status>=400 else None)
  page.add_init_script("""window.__qa={tasks:[],cls:0,lcp:0};for(const type of ['longtask','layout-shift','largest-contentful-paint'])try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(type==='longtask')__qa.tasks.push(e.duration);else if(type==='layout-shift'&&!e.hadRecentInput)__qa.cls+=e.value;else if(type==='largest-contentful-paint')__qa.lcp=e.startTime}}).observe({type,buffered:true})}catch(e){}""")
  if mobile:page.context.new_cdp_session(page).send("Emulation.setCPUThrottlingRate",{"rate":4})
  page.goto(url,wait_until="domcontentloaded",timeout=90000)
  page.wait_for_selector('#atlas-viewport[data-render-mode="poster"]',state="attached",timeout=60000)
  page.locator('#atlas-poster').evaluate('(im)=>im.decode()')
  page.wait_for_timeout(3000)
  page.screenshot(path=str(REPORT/f"{mode}.png"),timeout=60000,animations="disabled")
  metric=page.evaluate("""()=>({mode:document.querySelector('#atlas-viewport').dataset.renderMode,progress:document.querySelector('#progress-label').textContent,res:document.querySelector('#live-cone').width,cls:__qa.cls,lcp:__qa.lcp,tbtApprox:__qa.tasks.reduce((n,t)=>n+Math.max(0,t-50),0),maxTask:Math.max(0,...__qa.tasks)})""")
  assert metric['res']==1, metric
  assert page.locator('#ring-poster').count()==1
  assert page.locator('#atlas-poster').evaluate('(im)=>im.naturalWidth>0')
  assert not page.evaluate("""()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/assets/weather-')||e.name.includes('/assets/terrain-'))""")
  assert page.locator('#worlds button').count()==7
  assert metric['progress']=='11 / 50 volumes published'
  page.locator('#worlds button',has_text='VAELORA').click()
  assert page.locator('#continent-title').inner_text()=='Karveth'
  page.locator('#next').click()
  assert page.locator('#continent-title').inner_text()=='Atherion'
  page.locator('#prev').click()
  assert page.locator('#continent-title').inner_text()=='Karveth'
  page.locator('#focus-btn').click()
  assert page.locator('#atlas-viewport').evaluate("(el)=>el.classList.contains('focused')")
  page.locator('#focus-btn').click()
  page.locator('#worlds button',has_text='TERRA').click()
  assert page.locator('#volume-status').inner_text()=='COMING SOON'
  assert not page.locator('#read-link').is_visible()
  page.locator('#full-collection summary').click()
  assert page.locator('#full-collection li').count()==50
  page.locator('#full-collection li button',has_text='Zirat').click()
  assert page.locator('#continent-title').inner_text()=='Zirat'
  page.locator('#cover').scroll_into_view_if_needed(); page.locator('#cover').evaluate('(im)=>im.decode()'); assert page.locator('#cover').evaluate('(im)=>im.naturalWidth>0')
  # Test pointer rotation on the small world ring.
  page.locator('#ring').scroll_into_view_if_needed();r=page.locator('#ring').bounding_box();page.mouse.move(r['x']+r['width']*.45,r['y']+r['height']*.5);page.mouse.down();page.mouse.move(r['x']+r['width']*.7,r['y']+r['height']*.5,steps=6);page.mouse.up()
  assert page.locator('#continent-title').inner_text()!='Zirat'
  page.locator('#atlas-viewport').scroll_into_view_if_needed()
  page.wait_for_selector('#atlas-viewport[data-render-mode="webgl"],#atlas-viewport[data-render-mode="software-worker"]',state='attached',timeout=60000)
  final_mode=page.locator('#atlas-viewport').get_attribute('data-render-mode')
  assert page.locator('#live-cone').evaluate('(c)=>c.width>1')
  if mode=='fallback': assert final_mode=='software-worker'
  if final_mode=='software-worker': page.wait_for_selector('#atlas-viewport[data-software-details]',state='attached',timeout=60000)
  page.screenshot(path=str(REPORT/f'{mode}-interactive.png'),timeout=60000,animations='disabled')
  print(json.dumps({"mode":mode,"metrics":metric,"errors":errors,"tests":"PASS"},ensure_ascii=False),flush=True)
  assert not errors,errors
  browser.close()
server.shutdown()
