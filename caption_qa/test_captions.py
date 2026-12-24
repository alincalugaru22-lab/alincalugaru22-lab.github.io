#!/usr/bin/env python3
"""Localhost-only browser regression for caption controls; no media playback."""
from pathlib import Path
import functools,http.server,json,re,threading,os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
ROOT=Path.cwd()
CAP_DIR=ROOT/'published/trailers/captions'
manifest=(ROOT/'published/trailers/caption-manifest.js').read_text()
entries=json.loads(re.search(r'Object\.freeze\((\{.*\})\);',manifest).group(1));assert entries
all_titles=json.loads(re.search(r'Object\.freeze\((\{.*\})\);',(ROOT/'published/trailers/manifest.js').read_text()).group(1));assert set(entries)<=set(all_titles)
uncaptioned=next((x for x in all_titles if x not in entries),None)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/__caption_test__':
   body=('<!doctype html><html><head><link rel="stylesheet" href="/published/trailers/book-trailer.css"><link rel="stylesheet" href="/published/trailers/caption-controls.css"></head><body>'+''.join(f'<a href="#" data-trailer-slug="{k}">{k}</a><br>' for k in all_titles)+''.join(f'<script src="/published/trailers/{f}"></script>' for f in ['manifest.js','caption-manifest.js','caption-controls.js','book-trailer.js'])+'</body></html>').encode()
   self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body);return
  if Path(path).suffix.lower() in {'.mp4','.mp3','.m4a','.ogg','.wav','.webm','.mov'}:self.send_error(403);return
  return super().do_GET()
 extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.vtt':'text/vtt'}
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}'

def check_track(page,selector,slug):
 track=page.locator(selector.replace(':visible','')+' > track[data-bnd-caption-track]');expect(track).to_have_count(1);expect(track).to_have_attribute('data-bnd-caption-track',slug)
 button=page.locator('.bnd-caption-toggle:visible');expect(button).to_have_count(1)
 if button.get_attribute('aria-pressed')!='true':button.click()
 expect(button).to_have_attribute('aria-pressed','true')
 page.wait_for_function("(id)=>document.querySelector(id.replace(':visible','')+' > track').readyState===2",arg=selector,timeout=10000)
 n=track.evaluate('(t)=>t.track.cues.length');assert n>0
 assert track.evaluate('(t)=>Array.from(t.track.cues).every((c,i,a)=>c.endTime>c.startTime&&(!i||c.startTime>=a[i-1].endTime))')
 assert track.evaluate('(t)=>t.track.mode')=='showing'
 button.click();expect(button).to_have_attribute('aria-pressed','false');assert track.evaluate('(t)=>t.track.mode')=='disabled'
 # A native controls menu changing the same TextTrack is mirrored.
 track.evaluate('(t)=>{t.track.mode="showing"}');expect(button).to_have_attribute('aria-pressed','true')
 button.click();expect(button).to_have_attribute('aria-pressed','false')
 return n

def main():
 results=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--mute-audio'])
  for profile,width,height in [('mobile',390,844),('desktop',1440,900)]:
   context=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
   context.add_init_script("Object.defineProperty(HTMLMediaElement.prototype,'play',{configurable:true,value(){return Promise.reject(new DOMException('QA media disabled','AbortError'))}})")
   def route(r):
    url=r.request.url
    if not url.startswith(origin+'/') or (r.request.resource_type=='media' and not urlsplit(url).path.endswith('.vtt')) or re.search(r'\.(mp4|mp3|m4a|ogg|wav|webm|mov)(?:\?|$)',url,re.I):r.abort()
    else:r.continue_()
   context.route('**/*',route)
   page=context.new_page()
   for slug in entries:
    page.goto(origin+f'/books/{slug}/trailer/',wait_until='domcontentloaded');expect(page.locator('video:visible')).to_be_visible()
    n=check_track(page,'video:visible',slug);expect(page.locator('details.bnd-caption-transcript summary')).to_be_visible();page.locator('details.bnd-caption-transcript summary').click();assert page.locator('details.bnd-caption-transcript').get_attribute('open') is not None
    assert page.locator('.bnd-caption-toggle').bounding_box()['height']>=44
    results.append({'profile':profile,'case':'static:'+slug,'cues':n})
   page.goto(origin+'/__caption_test__',wait_until='domcontentloaded')
   dialog=page.locator('#bnd-book-trailer');first=next(iter(entries))
   for slug in list(entries)[:2]+([uncaptioned] if uncaptioned else [])+[first]:
    page.locator(f'a[data-trailer-slug="{slug}"]').click();expect(dialog).to_be_visible()
    if slug in entries:
     n=check_track(page,'#bnd-book-trailer video',slug)
    else:
     expect(dialog.locator('video track')).to_have_count(0);expect(dialog.locator('.bnd-caption-toggle')).to_have_count(0);n=0
    dialog.locator('button.trailer-skip').click();expect(dialog).not_to_be_visible();expect(dialog.locator('track')).to_have_count(0);expect(dialog.locator('.bnd-caption-toggle')).to_have_count(0)
    results.append({'profile':profile,'case':'modal:'+slug,'cues':n})
   # Failure path: a missing VTT never interrupts reading/playback.
   page.route(re.compile(r'/captions/[^?]+\.vtt(?:\?.*)?$'),lambda r:r.fulfill(status=404,body='missing'))
   page.locator(f'a[data-trailer-slug="{first}"]').click();expect(dialog).to_be_visible();btn=dialog.locator('.bnd-caption-toggle');btn.click();expect(btn).to_be_disabled(timeout=10000);dialog.locator('.trailer-skip').click();expect(dialog).not_to_be_visible();results.append({'profile':profile,'case':'vtt-error-fallback'})
   context.close()
  browser.close()
 print(json.dumps(results));print(f'PASS {len(results)} caption browser checks')
if __name__=='__main__':
 try: main()
 finally:server.shutdown()
