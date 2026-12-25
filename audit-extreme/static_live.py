"""Non-destructive source lint and production HTTP parity. No media content downloaded, no forms submitted."""
from pathlib import Path
from urllib.parse import urljoin,urlsplit,unquote
from collections import Counter,defaultdict
import re, json,subprocess,sys,hashlib,urllib.request,urllib.error,concurrent.futures,os,time
from lxml import html,etree
ROOT=Path.cwd();OUT=Path(os.environ.get('QA_OUT','audit-out'));OUT.mkdir(parents=True,exist_ok=True)
HOST='alinalexcalugaru.com';ORIGIN='https://'+HOST+'/'
htmlpaths=sorted(p for p in ROOT.rglob('*.html') if '.git' not in p.parts)
def public(p):return '/'+str(p.relative_to(ROOT)).removesuffix('index.html') if p.name=='index.html' else '/'+str(p.relative_to(ROOT))
docs={str(p.relative_to(ROOT)):html.fromstring(p.read_bytes()) for p in htmlpaths}
ids={k:set(v.xpath('//@id')) for k,v in docs.items()}
source_issues=[];external=Counter();pageinfo=[];refs=set();cssrefs=set();jsrefs=set();jsonrefs=set();link_count=0
def issue(path,kind,detail):source_issues.append({'path':path,'kind':kind,'detail':str(detail)[:220]})
def resolve(value,base):
 try:u=urlsplit(urljoin(ORIGIN+base.lstrip('/'),value))
 except ValueError:return None,None
 if u.scheme not in ('http','https') or u.netloc.lower() not in (HOST,'www.'+HOST):return None,u
 p=unquote(u.path).lstrip('/')
 if not p or p.endswith('/'):p+='index.html'
 elif (ROOT/p).is_dir():p+='/index.html'
 return p,u
def examine(value,base,tag,attr,filename):
 global link_count
 if not value or value.startswith(('data:','blob:','javascript:','mailto:','tel:')):return
 p,u=resolve(value,base)
 if p is None:
  if u and u.netloc:external[u.netloc]+=1
  return
 link_count+=1
 if not (ROOT/p).is_file():
  issue(filename,'missing-local-reference',f'{tag}[{attr}] {value} -> {p}');return
 if tag=='a' and u.fragment and p in ids and unquote(u.fragment) not in ids[p]:
  issue(filename,'missing-fragment',f'{value} -> {p}#{u.fragment}')
 if attr!='href' or tag in ('link','iframe'):refs.add(p)
 if p.endswith('.css'):cssrefs.add(p)
 if p.endswith('.js'):jsrefs.add(p)
 if p.endswith('.json'):jsonrefs.add(p)
for filename,d in docs.items():
 path=ROOT/filename;url=public(path);h1=d.xpath('//h1');title=' '.join(d.xpath('//title/text()')).strip();desc=d.xpath('//meta[translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="description"]/@content');canon=d.xpath('//link[@rel="canonical"]/@href');lang=d.xpath('/html/@lang');count=Counter(d.xpath('//@id'));dups=[k for k,v in count.items() if v>1];schema=[]
 for s in d.xpath('//script[@type="application/ld+json"]'):
  try:schema.append(json.loads(s.text or ''))
  except Exception as e:issue(filename,'invalid-jsonld',e)
 if len(h1)!=1:issue(filename,'h1-count',len(h1))
 if not title:issue(filename,'title-missing','')
 if not lang:issue(filename,'lang-missing','')
 if not desc:issue(filename,'meta-description-missing','')
 if dups:issue(filename,'duplicate-id',dups)
 if len(canon)>1:issue(filename,'multiple-canonical',canon)
 for e in d.xpath('//*[@src or @href or @poster or @data-src or @data-poster or @srcset or @data-srcset]'):
  for attr in ['src','href','poster','data-src','data-poster']:
   v=e.get(attr)
   if v is not None:examine(v,url,e.tag,attr,filename)
  for attr in ['srcset','data-srcset']:
   for v in (e.get(attr) or '').split(','):
    v=v.strip().split()
    if v:examine(v[0],url,e.tag,attr,filename)
 noalt=[e.get('src') or e.get('data-src') or '' for e in d.xpath('//img[not(@alt)]')]
 if noalt:issue(filename,'missing-img-alt',noalt)
 for e in d.xpath('//a[@target="_blank"]'):
  if not {'noopener','noreferrer'}&set((e.get('rel') or '').split()):issue(filename,'blank-link-without-noopener',e.get('href'))
 for i,s in enumerate(d.xpath('//script[not(@src) and (not(@type) or @type="module" or @type="text/javascript")]')):
  if not (s.text or '').strip():continue
  t=subprocess.run(['node','--check','--input-type=module' if s.get('type')=='module' else '--input-type=commonjs'],input=s.text.encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE)
  if t.returncode:issue(filename,'inline-js-syntax',f'inline {i} {t.stderr.decode(errors="replace")[-200:]}')
 pageinfo.append({'path':url,'title':title,'lang':lang[0] if lang else '', 'h1':len(h1),'canonical':canon,'schema_blocks':len(schema),'description_length':len(desc[0]) if desc else 0,'html_bytes':path.stat().st_size})
for filename in sorted(cssrefs):
 s=(ROOT/filename).read_text(errors='replace')
 for m in re.finditer(r'url\(\s*[\'"]?([^\)\'"\s]+)[\'"]?\s*\)',s):
  v=m.group(1)
  if v and not v.startswith(('#','data:','blob:')):examine(v,'/'+filename,'css','url',filename)
syntax=[]
for p in sorted(ROOT.rglob('*.js')):
 if '.git' in p.parts:continue
 r=subprocess.run(['node','--check',str(p)],stdout=subprocess.PIPE,stderr=subprocess.PIPE);syntax.append({'path':str(p.relative_to(ROOT)),'ok':r.returncode==0})
 if r.returncode:issue(str(p.relative_to(ROOT)),'js-syntax',r.stderr.decode(errors='replace')[-200:])
jsdata=[]
for p in sorted(ROOT.rglob('*.json')):
 if '.git' in p.parts:continue
 try:json.loads(p.read_bytes());jsdata.append({'path':str(p.relative_to(ROOT)),'ok':True})
 except Exception as e:jsdata.append({'path':str(p.relative_to(ROOT)),'ok':False});issue(str(p.relative_to(ROOT)),'json-syntax',e)
sitemap=[v.text for v in etree.parse(str(ROOT/'sitemap.xml')).xpath('//*[local-name()="loc"]')]
sitemapset=set(sitemap);titles=defaultdict(list)
for row in pageinfo:
 if ORIGIN.rstrip('/')+row['path'] in sitemapset:
  titles[row['title']].append(row['path'])
  if row['canonical']!=[ORIGIN.rstrip('/')+row['path']]:issue(row['path'],'canonical-not-self',row['canonical'])
for t,paths in titles.items():
 if len(paths)>1:issue('sitemap','duplicate-title',paths)
report={'html_files':len(htmlpaths),'sitemap_count':len(sitemap),'local_reference_checks':link_count,'js_files':len(syntax),'json_files':len(jsdata),'css_referenced':len(cssrefs),'source_issues':source_issues,'pages':pageinfo,'external_hosts':dict(external),'js_syntax':syntax,'json_syntax':jsdata}
(OUT/'static.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print('STATIC',len(htmlpaths),'pages',link_count,'references',len(source_issues),'flagged',flush=True)
if os.environ.get('AUDIT_LIVE')!='1':sys.exit(0)
# HTML, all referenced CSS/JS, chapter JSON, and live headers; media HEAD only.
# No external domain connections and no mutating request.
live_paths={str(p.relative_to(ROOT)) for p in htmlpaths}|cssrefs|jsrefs|jsonrefs|{str(p.relative_to(ROOT)) for p in (ROOT/'published/chapters').glob('*.json')}|{'sitemap.xml','robots.txt'}
media={str(p.relative_to(ROOT)) for p in ROOT.rglob('*.mp4') if '.git' not in p.parts}
headernames=['content-type','content-length','cache-control','content-security-policy','strict-transport-security','x-content-type-options','referrer-policy','permissions-policy','x-frame-options','access-control-allow-origin','server','age','cf-cache-status']
class NoExternal(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  if urlsplit(newurl).netloc not in (HOST,'www.'+HOST):raise ValueError('external redirect')
  return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=urllib.request.build_opener(NoExternal)
def probe(path,head=False):
 p=ROOT/path;u=ORIGIN.rstrip('/')+public(p) if p.name=='index.html' else ORIGIN+path;method='HEAD' if head else 'GET'
 try:
  with opener.open(urllib.request.Request(u,method=method,headers={'User-Agent':'BOOKS NEVER DIE owner QA (read-only)','Accept-Encoding':'identity'}),timeout=15) as res:
   final=res.geturl();hdr={k:res.headers.get(k) for k in headernames if res.headers.get(k) is not None};body=None if head else res.read(5_000_000);sha=None if head else hashlib.sha256(body).hexdigest();match=None if head else body==p.read_bytes()
   return {'path':path,'url':u,'final':final,'method':method,'status':res.status,'bytes':len(body) if body is not None else None,'localMatch':match,'sha256':sha,'headers':hdr}
 except Exception as e:return {'path':path,'url':u,'method':method,'error':str(e)[:200]}
jobs=[(p,False) for p in sorted(live_paths)]+[(p,True) for p in sorted(media)]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:rows=list(ex.map(lambda t:probe(*t),jobs))
(OUT/'live-http.json').write_text(json.dumps(rows,indent=2))
print('LIVE',len(rows),'requests',sum(x.get('status')==200 for x in rows),'HTTP 200',sum(x.get('localMatch') is True for x in rows),'byte identical',flush=True)
