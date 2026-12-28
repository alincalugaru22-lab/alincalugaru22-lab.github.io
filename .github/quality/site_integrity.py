"""Read-only technical SEO and local-link regression checks for public HTML.

Run from any directory with Python 3; no network, dependency or media change.
"""
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET
import json
import re

ROOT = Path(__file__).resolve().parents[2]
BASE = 'https://alinalexcalugaru.com'
LOCAL_HOST = urlsplit(BASE).netloc
LINK_ATTRS = ('href', 'src', 'poster', 'data-src', 'data-poster', 'data-cover-poster',
              'data-cover-src', 'data-studio-src', 'data-gallery-src', 'srcset', 'data-srcset')
SOCIAL = ('og:title', 'og:description', 'og:image', 'og:url', 'og:type',
          'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image',
          'og:image:alt', 'og:image:width', 'og:image:height', 'twitter:image:alt')
errors = []

def check(condition, message):
    if not condition:
        errors.append(message)

def url_of(path):
    return BASE + '/' + path.removesuffix('index.html') if path.endswith('index.html') else BASE + '/' + path

def local_path(url):
    path = unquote(urlsplit(url).path).lstrip('/')
    if not path:
        return 'index.html'
    if (ROOT / path).is_file():
        return path
    candidate = path.rstrip('/') + '/index.html'
    return candidate if (ROOT / candidate).is_file() else None

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.url = url_of(path)
        self.ids = Counter()
        self.anchors = set()
        self.tags = Counter()
        self.meta = defaultdict(list)
        self.canonicals = []
        self.alternates = []
        self.links = []
        self.title = []
        self.in_title = False
        self.jsonld = None
        self.lang = ''
        self.feed((ROOT / path).read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, raw):
        attrs = dict(raw)
        self.tags[tag] += 1
        if attrs.get('id'):
            self.ids[attrs['id']] += 1
            self.anchors.add(attrs['id'])
        if tag == 'a' and attrs.get('name'):
            self.anchors.add(attrs['name'])
        if tag == 'html':
            self.lang = attrs.get('lang', '')
        if tag == 'title':
            self.in_title = True
        if tag == 'meta':
            key = attrs.get('property') or attrs.get('name')
            if key:
                self.meta[key.lower()].append(attrs.get('content', ''))
        if tag == 'link':
            if attrs.get('rel') == 'canonical':
                self.canonicals.append(attrs.get('href', ''))
            if attrs.get('hreflang'):
                self.alternates.append((attrs['hreflang'], attrs.get('href', '')))
        if tag == 'img':
            check('alt' in attrs, f'{self.path}: image missing alt attribute: {attrs.get("src", attrs.get("data-src", ""))}')
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.jsonld = []
        for attr in LINK_ATTRS:
            value = attrs.get(attr)
            if not value:
                continue
            values = [value]
            if 'srcset' in attr and not value.startswith('data:'):
                values = [part.split()[0] for part in value.split(',') if part.strip()]
            self.links.extend((tag, attr, item) for item in values)

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)
        if self.jsonld is not None:
            self.jsonld.append(data)

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'script' and self.jsonld is not None:
            try:
                json.loads(''.join(self.jsonld))
            except ValueError as exc:
                errors.append(f'{self.path}: invalid JSON-LD: {exc}')
            self.jsonld = None

paths = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*.html')
               if not any(part.startswith('.') for part in p.relative_to(ROOT).parts))
pages = {path: Page(path) for path in paths}
page_urls = {page.url: page for page in pages.values()}
sitemap = [entry.findtext('{*}loc') for entry in ET.parse(ROOT / 'sitemap.xml').getroot().findall('{*}url')]
check(len(sitemap) == len(set(sitemap)), 'sitemap.xml: duplicate URLs')
check(set(sitemap) <= set(page_urls), 'sitemap.xml: missing HTML pages')
titles, descriptions = defaultdict(list), defaultdict(list)
linked_pages = set()
link_count = 0
for page in pages.values():
    for id_, count in page.ids.items():
        check(count == 1, f'{page.path}: duplicate id {id_}')
    for tag, attr, value in page.links:
        if value.startswith(('data:', 'javascript:', 'mailto:', 'tel:', 'blob:')):
            continue
        resolved = urljoin(page.url, value)
        u = urlsplit(resolved)
        if u.netloc != LOCAL_HOST or u.path.startswith('/.well-known/'):
            continue
        link_count += 1
        target = local_path(resolved)
        check(target is not None, f'{page.path}: missing local {attr}: {value}')
        if target in pages:
            if tag == 'a':
                linked_pages.add(pages[target].url)
            if u.fragment and u.fragment != 'top':
                check(unquote(u.fragment) in pages[target].anchors, f'{page.path}: missing fragment {value}')
    if page.url not in sitemap:
        continue
    check(page.canonicals == [page.url], f'{page.path}: canonical differs from sitemap URL')
    check(not any('noindex' in directive.lower() for directive in page.meta['robots']), f'{page.path}: sitemap page is noindex')
    check(page.tags['h1'] == 1, f'{page.path}: expected exactly one H1')
    check(bool(page.lang and page.meta['viewport']), f'{page.path}: missing language or viewport')
    title = ' '.join(''.join(page.title).split())
    desc = page.meta['description']
    check(page.tags['title'] == 1 and bool(title), f'{page.path}: missing or duplicate title')
    check(len(desc) == 1 and bool(desc[0].strip()), f'{page.path}: missing or duplicate description')
    titles[title].append(page.path)
    if desc:
        descriptions[desc[0]].append(page.path)
    for key in SOCIAL:
        check(len(page.meta[key]) == 1 and bool(page.meta[key][0].strip()), f'{page.path}: missing or duplicate {key}')
    check(page.meta['og:url'] == [page.url], f'{page.path}: og:url differs from canonical')
    for lang, href in page.alternates:
        target = page_urls.get(href)
        check(target is not None and page.url in [h for _, h in target.alternates], f'{page.path}: nonreciprocal hreflang {lang}: {href}')
for label, values in [('title', titles), ('description', descriptions)]:
    for text, where in values.items():
        check(len(where) == 1, f'Duplicate {label}: {", ".join(where)}')
for url in set(sitemap) - linked_pages - {BASE + '/'}:
    errors.append(f'Orphan sitemap URL: {url}')
reader = json.loads((ROOT / 'published/reader-data.json').read_text(encoding='utf-8'))
for book in reader:
    page = pages.get(f'books/{book["slug"]}/index.html')
    asins = set(re.findall(r'/dp/([A-Z0-9]{10})', json.dumps(book)))
    links = set(re.findall(r'/dp/([A-Z0-9]{10})', json.dumps(page.links))) if page else set()
    check(bool(asins) and asins <= links, f'{book["slug"]}: reader Amazon ASINs differ from book page')
if errors:
    print('\n'.join(f'ERROR: {error}' for error in errors))
    raise SystemExit(1)
print(f'Integrity: {len(pages)} HTML pages, {len(sitemap)} indexable URLs, {link_count} local references, {len(reader)} Amazon catalogue records. All checks passed.')
