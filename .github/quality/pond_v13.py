import http.server, threading, functools, pathlib, json, os
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd()
OUT=pathlib.Path('/tmp/pond-qa-v13')
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
INSPECT="""() => {const w=document.querySelector('#library-world'), scene=w.querySelector('.library-scene');const props=e=>({src:e.currentSrc,opacity:getComputedStyle(e).opacity,visibility:getComputedStyle(e).visibility,display:getComputedStyle(e).display,time:e.currentTime,ready:e.readyState,active:e.hasAttribute('data-tail-active')});return {shelf:w.hasAttribute('data-shelf'),sceneBg:getComputedStyle(scene).backgroundImage,worldBg:getComputedStyle(w).backgroundImage,prevScene:getComputedStyle(document.querySelector('#world-scene')).display,cover:[...w.querySelectorAll('.bench-book:not([inert])')].map(e=>e.getAttribute('aria-label')),film:props(w.querySelector('#library-film')),tail:props(w.querySelector('#library-tail'))}}"""
reports=[]
def check(page,w,h):
    page.wait_for_selector('#library-world[aria-hidden="false"]',timeout=20000)
    if w >= 1000:
        page.wait_for_selector('#library-tail[data-tail-active]',state='attached',timeout=20000)
        page.wait_for_timeout(300)
        state=page.evaluate(INSPECT)
        assert state['shelf'] and state['prevScene']=='none',state
        assert state['film']['opacity']=='0' and state['film']['visibility']=='hidden',state
        assert state['tail']['opacity']=='1' and state['tail']['visibility']=='visible' and state['tail']['src'].endswith('bench-pond-v13.mp4'),state
        assert 'bench-pond-v13.webp' in state['sceneBg'],state
        reports.append({'w':w,'h':h,**state})
        print('PASS',w,h,json.dumps(state),flush=True)
        page.screenshot(path=str(OUT/f'{w}x{h}-a.jpg'),type='jpeg',quality=90)
        page.wait_for_timeout(2800)
        state2=page.evaluate(INSPECT)
        assert state2['tail']['time']!=state['tail']['time'],state2
        page.screenshot(path=str(OUT/f'{w}x{h}-b.jpg'),type='jpeg',quality=90)
    else:
        state=page.evaluate(INSPECT)
        assert not state['shelf'],state
        assert 'pond-v13' not in state['tail']['src'] and 'pond-v13' not in state['film']['src'],state
        reports.append({'w':w,'h':h,**state})
        print('PASS',w,h,json.dumps(state),flush=True)
        page.screenshot(path=str(OUT/f'{w}x{h}-mobile.jpg'),type='jpeg',quality=90)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--mute-audio'])
    for w,h in [(1280,720),(1366,936),(1920,1080),(390,844)]:
        context=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1)
        context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
        page=context.new_page()
        page.goto(origin+'/?v=pond13#library-world',wait_until='domcontentloaded')
        check(page,w,h)
        context.close()
    # Continuous playback proof through two complete loop boundaries.
    context=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=1,record_video_dir=str(OUT),record_video_size={'width':1280,'height':720})
    context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
    page=context.new_page()
    page.goto(origin+'/?v=pond13#library-world',wait_until='domcontentloaded')
    page.wait_for_selector("#library-world[aria-hidden=false]",timeout=20000)
    page.wait_for_selector('#library-tail[data-tail-active]',state='attached',timeout=20000)
    page.locator('.bench-auto').click()
    state=page.evaluate(INSPECT)
    assert state['cover'][0]=='Read sample — The Spark Code',state
    samples=[]
    for i in range(40):
        page.wait_for_timeout(500)
        s=page.evaluate(INSPECT)
        assert s['film']['visibility']=='hidden' and s['tail']['opacity']=='1' and s['tail']['src'].endswith('bench-pond-v13.mp4'),s
        samples.append(s['tail']['time'])
    wraps=sum(a>b for a,b in zip(samples,samples[1:]))
    assert wraps>=2,samples
    assert page.evaluate('document.querySelector("#library-tail").duration')==8.5
    print('PASS 20s continuous playback, seams',wraps,'samples',samples,flush=True)
    reports.append({'loop_samples':samples,'seams':wraps})
    video=page.video
    context.close()
    video.save_as(str(OUT/'desktop-motion.webm'))
    browser.close()
(OUT/'report.json').write_text(json.dumps(reports,indent=2))
server.shutdown()
