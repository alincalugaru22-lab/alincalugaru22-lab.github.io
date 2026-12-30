"""Synchronize static public counters and validate book/atlas/SEO coverage.

Run from repository root: python3 .github/quality/catalog_seo.py --write
CI runs the default read-only check. Book pages, reader content and assets are
never created from guesses; missing publication artifacts are reported.
"""
import argparse
from datetime import date, datetime
import json
from html import unescape
from urllib.parse import urljoin
import re
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
BASE = "https://alinalexcalugaru.com"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--write", action="store_true", help="Update deterministic count text only")
args = parser.parse_args()
errors = []

def read(path):
    return (ROOT / path).read_text(encoding="utf-8")

def data(path):
    return json.loads(read(path))

def require(ok, message):
    if not ok:
        errors.append(message)

def schema(path):
    nodes = []
    for raw in re.findall(r'<script\b[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', read(path), re.S):
        doc = json.loads(raw)
        nodes.extend(doc.get("@graph", [doc]) if isinstance(doc, dict) else doc)
    return nodes

def linked_books(html):
    return {f"{BASE}/books/{slug}/" for slug in re.findall(r'href="(?:\./|/)?books/([a-z0-9-]+)/"', html)}

def urls(path):
    return linked_books(read(path))

def book_url(slug):
    return f"{BASE}/books/{slug}/"

catalog = data("published/catalog.json")
reader = data("published/reader-data.json")
chapter_index = data("published/chapter-index.json")
collection = data("literary/latitude/atlas/collection.json")
slugs = {b["slug"] for b in catalog}
published = [b for b in collection["books"] if b["published"]]
series_slugs = {b["slug"] for b in published}
total, series_total, series_live = len(catalog), collection["volumeCount"], len(published)
future = series_total - series_live
require(total == len(slugs), "Duplicate catalogue slugs")
require(len(reader) == total and {b["slug"] for b in reader} == slugs, "Reader catalogue differs from public catalogue")
catalog_by_slug = {b["slug"]: b for b in catalog}
for book in reader:
    canonical = catalog_by_slug.get(book["slug"], {})
    require(all(book.get(field) == canonical.get(field) for field in ("title", "url", "genre")), f"Reader metadata differs from catalogue: {book['slug']}")
for name in series_slugs:
    require(catalog_by_slug.get(name, {}).get("genre") == "English · Science fiction", f"Latitude 91° inconsistent genre: {name}")
forthcoming = data("coming-soon/forthcoming.json")
atlas_forthcoming = [b for b in collection["books"] if not b["published"]]
require(len(forthcoming) == future and [{k: b.get(k) for k in ("slug", "title", "volume", "world", "published")} for b in forthcoming] == [{k: b.get(k) for k in ("slug", "title", "volume", "world", "published")} for b in atlas_forthcoming], "Coming Soon data differs from unpublished atlas volumes")

catalog_by_slug = {b["slug"]: b for b in catalog}
for book in reader:
    canonical = catalog_by_slug.get(book["slug"], {})
    require(all(book.get(field) == canonical.get(field) for field in ("title", "url", "genre")), f"Reader metadata differs from catalogue: {book['slug']}")
for name in series_slugs:
    require(catalog_by_slug.get(name, {}).get("genre") == "English · Science fiction", f"Latitude 91° inconsistent genre: {name}")
forthcoming = data("coming-soon/forthcoming.json")
atlas_forthcoming = [b for b in collection["books"] if not b["published"]]
require(len(forthcoming) == future and [{k: b.get(k) for k in ("slug", "title", "volume", "world", "published")} for b in forthcoming] == [{k: b.get(k) for k in ("slug", "title", "volume", "world", "published")} for b in atlas_forthcoming], "Coming Soon data differs from unpublished atlas volumes")

require(set(chapter_index) == slugs, "Chapter index differs from public catalogue")
require(collection["publishedCount"] == series_live and len(collection["books"]) == series_total, "Atlas counts differ from atlas books")
require(len(series_slugs) == series_live and series_slugs <= slugs, "Published atlas titles missing from catalogue")
expected = {book_url(slug) for slug in slugs}
series_expected = {book_url(slug) for slug in series_slugs}
image_entries = {entry.findtext("{*}loc"): {image.findtext("{*}loc") for image in entry.findall("{*}image")} for entry in ET.fromstring(read("sitemap-images.xml")).findall("{*}url")}
for slug in sorted(slugs):
    page = f"books/{slug}/index.html"
    chapter = f"published/chapters/{slug}.json"
    require((ROOT / page).is_file(), f"Missing page: {page}")
    if (ROOT / page).is_file():
        html = read(page)
        url = book_url(slug)
        book = next((n for n in schema(page) if n.get("@type") == "Book" and n.get("@id") == url + "#book"), {})
        require(f'<link rel="canonical" href="{url}">' in html and book.get("url") == url, f"Missing book canonical/schema: {slug}")
        robots = re.search(r'<meta name="robots" content="([^"]+)">', html)
        require(robots is not None and "noindex" not in robots[1].lower() and "index" in robots[1].lower().split(","), f"Book not explicitly indexable: {slug}")
        require(book.get("image") in image_entries.get(url, set()), f"Cover differs from image sitemap: {slug}")
        if slug in series_slugs:
            require(book.get("genre") == ["Science fiction"], f"Series book structured genre differs: {slug}")

        if slug in series_slugs:
            require(book.get("genre") == ["Science fiction"], f"Series book structured genre differs: {slug}")

        blocks = re.findall(r'<blockquote\b[^>]*>(.*?)</blockquote>', html, re.S)
        paragraphs = re.findall(r'<p\b[^>]*>(.*?)</p>', blocks[0], re.S) if len(blocks) == 1 else []
        excerpt = "\n\n".join(" ".join(unescape(re.sub(r'<[^>]+>', '', part)).split()) for part in paragraphs)
        fragment = book.get("hasPart", {})
        require(bool(excerpt) and fragment.get("text") == excerpt and fragment.get("isAccessibleForFree") is True, f"Opening excerpt schema differs from visible text: {slug}")
        targets = {urljoin(BASE + "/", unescape(h)) for h in re.findall(r'href="([^"]*\?read=' + re.escape(slug) + r'(?:&[^"]*)?)"', html)}
        action = book.get("potentialAction", {})
        require(len(targets) == 1 and action.get("@type") == "ReadAction" and action.get("target") in targets, f"Free reader action differs from visible link: {slug}")
    require((ROOT / chapter).is_file(), f"Missing chapter: {chapter}")
    if (ROOT / chapter).is_file():
        pages = data(chapter).get("pages", [])
        require(bool(pages) and all(isinstance(p, str) and p.strip() for p in pages), f"Empty chapter: {slug}")

# Synchronize count phrases only; never invent missing book pages or descriptions.
def update(path, replacements):
    old = read(path)
    new = old
    for pattern, replacement, minimum in replacements:
        new, count = re.subn(pattern, replacement, new, flags=re.I)
        require(count >= minimum, f"{path}: counter marker missing: {pattern}")
    if new != old:
        if args.write:
            (ROOT / path).write_text(new, encoding="utf-8")
        else:
            errors.append(f"{path}: stale publication counters (run --write)")

update("index.html", [
    (r'(data-bnd-catalog-total>)\d+(</span>)', rf'\g<1>{total}\2', 1),
    (r'(id="book-result"[^>]*>)\d+ titles', rf'\g<1>{total} titles', 1),
    (r'Browse all \d+ published titles', f'Browse all {total} published titles', 1),
    (r'Latitude 91° · \d+ published / \d+ planned', f'Latitude 91° · {series_live} published / {series_total} planned', 1),
    (r'(data-bnd-static-series>)[^<]+(</p>)', rf'\g<1>LATITUDE 91°: {series_live} published volumes of {series_total} planned; {future} forthcoming.\2', 1),
    (r'(?:Eleven|\d+) are published; \d+ are forthcoming', f'{series_live} are published; {future} are forthcoming', 1),
])
update("published/gallery/index.html", [(r'(id="book-count"[^>]*>)\d+ published titles', rf'\g<1>{total} published titles', 1)])
require(re.search(r'data-gallery-src="/published/gallery/(?:\?[^"]*)?"', read("index.html")) is not None, "Homepage does not mount approved published gallery")
require("fetch('/published/reader-data.json'" in read("published/gallery/gallery.js"), "3D gallery must read from the canonical live catalogue")
child_slugs = {b["slug"] for b in catalog if "children's" in b.get("genre", "").lower().replace("’", "'")}
children = len(child_slugs)
general = total - children
update("books/index.html", [
    (r'Browse \d+ books by', f'Browse {total} books by', 1),
    (r'(?:Thirty-eight|\d+) titles, from', f'{total} titles, from', 1),
    (r'(Children’s books \()\d+(\))', rf'\g<1>{children}\2', 1),
    (r'(General readership \()\d+(\))', rf'\g<1>{general}\2', 1),
])
for section_id, members in [("childrens-books", child_slugs), ("general-books", slugs - child_slugs)]:
    section = re.search(r'<section\b[^>]*id="' + section_id + r'"[^>]*>.*?</section>', read("books/index.html"), re.S)
    require(section is not None and linked_books(section[0]) == {book_url(slug) for slug in members}, f"Catalogue section mismatch: {section_id}")
for path, pattern, replacement in [
    ("genres/index.html", r'Browse all \d+ books', f'Browse all {total} books'),
    ("genres/fr/index.html", r'Voir les \d+ titres', f'Voir les {total} titres'),
    ("genres/ro/index.html", r'Vezi toate cele \d+ de titluri', f'Vezi toate cele {total} de titluri'),
]:
    markers = re.findall(r'<li><a href="(/genres/[a-z-]+/)"[^>]*>[^<]+</a>\s*\(\d+\)</li>', read(path))
    require(len(markers) == 7 and len(set(markers)) == 7, f"Genre count markers missing or duplicated: {path}")
    changes = [(pattern, replacement, 1)]
    for link in markers:
        genre_books = urls(link.lstrip("/") + "index.html")
        require(bool(genre_books) and genre_books <= expected, f"Invalid genre links: {link}")
        changes.append((r'(<a href="' + re.escape(link) + r'"[^>]*>[^<]+</a>\s*\()\d+(\))', rf'\g<1>{len(genre_books)}\2', 1))
    update(path, changes)
update("coming-soon/index.html", [
    (r'Latitude 91° · \d+ published / \d+ planned', f'Latitude 91° · {series_live} published / {series_total} planned', 1),
    (r'(?:Eleven|\d+) books are published; the remaining \d+ are forthcoming', f'{series_live} books are published; the remaining {future} are forthcoming', 1),
])
update("series/latitude-91/index.html", [
    (r'Explore the (?:eleven|\d+) published Latitude 91° books', f'Explore the {series_live} published Latitude 91° books', 1),
    (r'(?:Eleven|\d+) are published; \d+ are forthcoming', f'{series_live} are published; {future} are forthcoming', 1),
])
update("series/latitude-91/fr/index.html", [
    (r'(?:onze|\d+) livres publiés', f'{series_live} livres publiés', 1),
    (r'(?:Onze|\d+) sont actuellement publiés\s*; les \d+ autres', f'{series_live} sont actuellement publiés ; les {future} autres', 1),
])
require(urls("books/index.html") == expected, "Static catalogue links do not match catalogue")
require(urls("series/latitude-91/index.html") == series_expected, "English series links differ from atlas")
require(urls("series/latitude-91/fr/index.html") == series_expected, "French series links differ from atlas")
require({n.get("url") for n in schema("index.html") if n.get("@type") == "Book"} == expected, "Homepage Book schema differs from catalogue")
for node in schema("index.html"):
    if node.get("@type") == "Book" and node.get("url") in series_expected:
        require(node.get("genre") == ["Science fiction"], f"Homepage Latitude structured genre differs: {node.get('url')}")

for path, wanted in [("books/index.html", expected), ("series/latitude-91/index.html", series_expected)]:
    items = next(n["mainEntity"] for n in schema(path) if n.get("@type") == "CollectionPage")
    require(items.get("numberOfItems") == len(wanted), f"{path}: ItemList count mismatch")
    require({n["url"] for n in items["itemListElement"]} == wanted, f"{path}: ItemList URLs mismatch")
for path in ["sitemap.xml", "sitemap-images.xml", "sitemap-videos.xml"]:
    root = ET.fromstring(read(path))
    entries = [e.find("{*}loc").text for e in root.findall("{*}url")]
    require(len(entries) == len(set(entries)), f"{path}: duplicate URLs")
    if path != "sitemap-videos.xml":
        require(expected <= set(entries), f"{path}: missing book URLs")
# Google VideoObject requires a full ISO 8601 date-time with a timezone.
# The video sitemap permits a calendar date, which must agree with the
# calendar date in the structured data. Never invent publication days.
video_date_pattern = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})")
def video_datetime(value):
    if not isinstance(value, str) or not video_date_pattern.fullmatch(value):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed if parsed.utcoffset() is not None else None
    except ValueError:
        return None

video_root = ET.fromstring(read("sitemap-videos.xml"))
video_urls = set()
video_count = 0
for entry in video_root.findall("{*}url"):
    url = entry.findtext("{*}loc", "")
    if not url.startswith(BASE + "/") or not url.endswith("/"):
        require(False, f"Invalid video sitemap page URL: {url}")
        continue
    page = url[len(BASE) + 1:] + "index.html"
    video_urls.add(url)
    require((ROOT / page).is_file(), f"Missing video page: {page}")
    if not (ROOT / page).is_file():
        continue
    objects = [node for node in schema(page) if node.get("@type") == "VideoObject"]
    require(len(objects) == 1, f"{page}: expected exactly one VideoObject")
    if len(objects) != 1:
        continue
    video_count += 1
    uploaded = video_datetime(objects[0].get("uploadDate"))
    require(uploaded is not None, f"{page}: invalid VideoObject uploadDate or missing timezone")
    videos = entry.findall("{*}video")
    require(len(videos) == 1, f"{page}: expected exactly one sitemap video")
    if len(videos) != 1:
        continue
    published_on = videos[0].findtext("{*}publication_date", "")
    try:
        sitemap_date = date.fromisoformat(published_on) if re.fullmatch(r"\d{4}-\d{2}-\d{2}", published_on) else None
        if sitemap_date is None:
            sitemap_datetime = video_datetime(published_on)
            sitemap_date = sitemap_datetime.date() if sitemap_datetime else None
    except ValueError:
        sitemap_date = None
    require(sitemap_date is not None, f"{page}: invalid sitemap publication_date")
    require(uploaded is not None and sitemap_date == uploaded.date(), f"{page}: VideoObject and sitemap publication dates disagree")
for page in ROOT.glob("books/*/trailer/index.html"):
    relative = page.relative_to(ROOT).as_posix()
    if any(node.get("@type") == "VideoObject" for node in schema(relative)):
        require(f"{BASE}/{relative.removesuffix('index.html')}" in video_urls, f"{relative}: missing video sitemap entry")
print(f"VideoObject uploadDate checks: {video_count} video pages.")
print(f"Catalogue: {total}; Latitude 91°: {series_live}/{series_total} published, {future} forthcoming.")
if errors:
    for error in errors:
        print("ERROR:", error)
    raise SystemExit(1)
print("Static catalogue, chapter files, schema, atlas and sitemaps agree.")
