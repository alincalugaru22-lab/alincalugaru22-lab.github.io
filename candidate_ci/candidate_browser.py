#!/usr/bin/env python3
"""Read-only, poster-only candidate QA. No content logs, traces, or captures."""
from __future__ import annotations

import argparse
import collections
import functools
import http.server
import json
import re
import sys
import threading
import time
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit

# Deliberately allow known source/data/static image/font formats only.
# An audio/video request is denied even if it is mislabeled by extension.
STATIC = {
    ".html", ".htm", ".js", ".mjs", ".css", ".json", ".webmanifest",
    ".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".avif", ".ico",
    ".woff", ".woff2", ".ttf", ".otf", ".xml", ".txt",
}
MEDIA = {
    ".mp4", ".webm", ".mov", ".m4v", ".m3u8", ".mpd", ".mp3", ".wav",
    ".ogg", ".oga", ".ogv", ".m4a", ".aac", ".flac", ".opus", ".aiff",
    ".aif", ".mid", ".midi", ".wma", ".wmv", ".mkv", ".ts", ".m4s",
    ".mka", ".weba", ".mpeg", ".mpg", ".avi", ".3gp", ".3g2", ".caf", ".au",
}
MEDIA_DIR = re.compile(r"(?:^|/)(?:audio|music|sound|sounds|soundtracks?)(?:/|$)", re.I)
COUNTER = re.compile(r"^\s*(\d+)\s*/\s*(\d+)\s*$")
SLUG = "the-spark-code"
REQUIRED = (
    "index.html", "assets/core.js", "assets/experience.js",
    "assets/story-by-mood.js", "published/reader-data.json",
    f"published/chapters/{SLUG}.json",
    "entrance/door-poster-planar-v43.webp",
    "garden/petals-mobile.webp", "garden/petals-desktop.webp",
)
PROFILES = {
    "mobile390": dict(viewport={"width": 390, "height": 844},
                      device_scale_factor=2, is_mobile=True, has_touch=True),
    "desktop1440": dict(viewport={"width": 1440, "height": 900},
                        device_scale_factor=1, is_mobile=False, has_touch=False),
}
# Browser is muted as a final defense. This pre-document guard also prevents
# inline/data/blob media or WebAudio from starting, without replacing posters.
MEDIA_GUARD = """
(() => {
  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true, writable: true,
    value: function () {
      return Promise.reject(new DOMException("Media disabled by QA", "NotAllowedError"));
    }
  });
  const node = globalThis.AudioScheduledSourceNode;
  if (node) Object.defineProperty(node.prototype, "start", {
    configurable: true, writable: true, value: function () {}
  });
})();
"""


def path_kind(path: str) -> str:
    """Classify a URL path before any file open. Never inspect media bytes."""
    try:
        path = unquote(path, errors="strict")
    except (UnicodeError, ValueError):
        return "denied"
    if not path.startswith("/") or "\\" in path or "\x00" in path:
        return "denied"
    if any(part in {".", ".."} for part in path.split("/")):
        return "denied"
    suffix = PurePosixPath(path).suffix.lower()
    if suffix in MEDIA or MEDIA_DIR.search(path):
        return "media"
    if path.endswith("/") or suffix in STATIC:
        return "static"
    # Permit extensionless routes only as directory index pages.
    if not suffix:
        return "static"
    return "denied"


class StaticOnlyHandler(http.server.SimpleHTTPRequestHandler):
    """Loopback-only GET/HEAD; no directory listing, traversal, or media."""
    def log_message(self, *_args):
        pass

    def send_head(self):
        try:
            parsed = urlsplit(self.path)
            if parsed.scheme or parsed.netloc or path_kind(parsed.path) != "static":
                self.send_error(403)
                return None
            root = Path(self.directory).resolve()
            target = (root / unquote(parsed.path).lstrip("/")).resolve()
            if target.is_dir():
                target = (target / "index.html").resolve()
            if (not target.is_relative_to(root) or target.suffix.lower() not in STATIC
                    or path_kind("/" + target.relative_to(root).as_posix()) != "static"):
                self.send_error(403)
                return None
            if not target.is_file():
                self.send_error(404)
                return None
            # Only known validated file paths reach SimpleHTTPRequestHandler.
            # Its ordinary directory handling is bypassed.
            self.path = "/" + target.relative_to(root).as_posix()
            return super().send_head()
        except (OSError, ValueError):
            self.send_error(403)
            return None

    def list_directory(self, _path):
        self.send_error(403)
        return None


class LocalServer:
    def __init__(self, root: Path):
        handler = functools.partial(StaticOnlyHandler, directory=str(root))
        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.server.daemon_threads = True
        self.origin = f"http://127.0.0.1:{self.server.server_port}"
        self.worker = threading.Thread(target=self.server.serve_forever, daemon=True)

    def __enter__(self):
        self.worker.start()
        return self.origin

    def __exit__(self, *_args):
        self.server.shutdown()
        self.server.server_close()
        self.worker.join(timeout=3)


class Stats:
    def __init__(self, origin):
        self.origin = origin
        self.counts = collections.Counter()
        self.unexpected_http = collections.Counter()
        self.unexpected_failed = collections.Counter()

    def classify(self, request):
        if request.resource_type == "media":
            return "media"
        try:
            parsed = urlsplit(request.url)
        except ValueError:
            return "blocked_other"
        if path_kind(parsed.path) == "media":
            return "media"
        if f"{parsed.scheme}://{parsed.netloc}" != self.origin:
            return "external"
        if request.method not in {"GET", "HEAD"} or path_kind(parsed.path) != "static":
            return "blocked_other"
        return "local"

    def route(self, route):
        kind = self.classify(route.request)
        if kind != "local":
            self.counts[f"blocked_{kind}"] += 1
            route.abort("blockedbyclient")
        else:
            route.continue_()

    def response(self, response):
        kind = self.classify(response.request)
        if kind != "local":
            # A response to a blocked request is a safety gate failure.
            self.counts["unexpected_nonlocal_or_media_response"] += 1
        elif response.status >= 400:
            self.unexpected_http[f"{response.status}:{response.request.resource_type}"] += 1

    def failed(self, request):
        if self.classify(request) == "local":
            # Same-document navigation can cancel stale asset loads normally.
            if request.failure == "net::ERR_ABORTED":
                self.counts["local_cancelled"] += 1
            else:
                self.unexpected_failed[request.resource_type] += 1

    def page_error(self, _error):
        # Do not log exception text or stack: they can contain page content.
        self.counts["page_errors"] += 1

    def reject_socket(self, socket):
        self.counts["blocked_websocket"] += 1
        socket.close(code=1008, reason="QA network policy")

    def snapshot(self):
        return {
            "network_counts": dict(sorted(self.counts.items())),
            "unexpected_http": dict(sorted(self.unexpected_http.items())),
            "unexpected_failed": dict(sorted(self.unexpected_failed.items())),
        }

    def clean(self):
        return not (
            self.counts["page_errors"] or self.counts["unexpected_nonlocal_or_media_response"]
            or self.unexpected_http or self.unexpected_failed
        )


def require(ok, label):
    if not ok:
        raise AssertionError(label)


def visit(page, origin, path="/"):
    response = page.goto(origin + path, wait_until="domcontentloaded", timeout=25000)
    require(response is not None and response.ok, "localhost_document_http")
    require(urlsplit(page.url).netloc == urlsplit(origin).netloc, "localhost_only")


def ready_reader(page, expect, ending=False):
    dialog = page.locator("#individual-reader")
    expect(dialog).to_have_attribute("open", "")
    expect(page.locator("#sr-reader")).to_be_visible()
    expect(page.locator("#sr-opening")).to_be_hidden()
    expect(page.locator("#sr-sheet")).to_be_visible()
    expect(page.locator("#sr-counter")).to_have_text("Continue reading" if ending else COUNTER)
    require(dialog.evaluate("(el) => el.matches(':modal')"), "reader_is_modal")
    return dialog


def counter(page):
    # Only numbers are extracted; never read the book title, chapter or sheet text.
    match = COUNTER.fullmatch(page.locator("#sr-counter").inner_text())
    require(match is not None, "counter_format")
    n, total = map(int, match.groups())
    require(1 <= n <= total and total >= 2, "counter_bounds")
    return n, total


def assert_counter(page, expect, n, total):
    expect(page.locator("#sr-counter")).to_have_text(
        re.compile(rf"^\s*{n}\s*/\s*{total}\s*$")
    )
    expect(page.locator("#sr-counter")).to_have_attribute(
        "aria-label", f"Page {n} / {total}"
    )


def test_skip(page, origin, expect, mark):
    visit(page, origin)
    expect(page.locator("#book")).to_have_attribute("data-phase", "intro")
    studio = page.locator(".studio-door").is_visible()
    skip = page.locator(".studio-door" if studio else "#skip-intro")
    expect(skip).to_be_visible()
    expect(skip).to_be_enabled()
    mark("skip_ready")
    # Verify a real decoded visual poster (not video) at the entrance.
    page.wait_for_function(
        """desktop => {const image = document.querySelector(desktop ? '#bnd-studio-plane > img' : '#entrance-fallback');
        return image?.complete && image.naturalWidth > 0 &&
          new URL(image.currentSrc).pathname === (desktop ? '/entrance/studio-gemini.webp' : '/entrance/door-poster-planar-v43.webp');}""",
        arg=studio
    )
    if not studio and page.viewport_size["width"] <= 600:
        # Phones reveal the skip control when reached from the keyboard.
        for _ in range(12):
            page.keyboard.press("Tab")
            if skip.evaluate("e => e.matches(':focus-visible')"):
                break
        expect(skip).to_be_focused()
        require(skip.evaluate("e => e.getBoundingClientRect().width >= 44"),
                "keyboard_skip_revealed")
        page.keyboard.press("Enter")
    else:
        skip.click()
    expect(page.locator("#book")).to_have_attribute("data-phase", "world")
    expect(page.locator("#world-choices")).to_be_visible()
    expect(page.locator("#library-step")).to_be_visible(timeout=20000)
    expect(skip).to_be_hidden()
    expect(page.locator("#book")).to_have_attribute("data-garden-finished", "")
    page.wait_for_function(
        """() => {const im=document.querySelector('#petals-poster');
        return im instanceof HTMLImageElement && im.complete && im.naturalWidth>0;}""",
        timeout=20000,
    )
    mark("skip_to_garden_poster")


def trap(page, dialog, backwards=False):
    """Native dialog focus must never land in an underlying page control."""
    count = dialog.evaluate("""d => [...d.querySelectorAll(
      'button, a[href], input, select, textarea, [tabindex]'
    )].filter(e => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length &&
      getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]')).length""")
    require(1 <= count <= 200, "modal_focusable_controls")
    for _ in range(count + 2):
        page.keyboard.press("Shift+Tab" if backwards else "Tab")
        require(dialog.evaluate("d => d.contains(document.activeElement)"),
                "modal_focus_escaped_or_body_boundary")



def test_mood(page, origin, expect, mark):
    visit(page, origin)
    inscription = page.locator("#bnd-mood-inscription")
    studio = page.locator(".studio-door").is_visible()
    trigger = page.locator('.studio-target[data-mood="calm"]') if studio else inscription
    dialog = page.locator("#bnd-mood-dialog")
    expect(trigger).to_be_visible()
    expect(trigger).to_be_enabled()
    trigger.click()
    expect(dialog).to_be_visible()
    expect(dialog).to_have_attribute("open", "")
    if studio:
        expect(dialog).to_have_attribute("data-theme","calm")
        expect(dialog).to_have_attribute("data-screen","experience")
        dialog.locator(".bnd-mood-back").click()
    expect(dialog).to_have_attribute("data-screen", "choose")
    expect(inscription).to_have_attribute("aria-expanded", "true")
    expect(page.locator('.bnd-mood-choice[data-mood="calm"]' if studio else '#bnd-mood-title')).to_be_focused()
    require(dialog.evaluate("d => d.matches(':modal')"), "mood_is_modal")
    trap(page, dialog)
    trap(page, dialog, backwards=True)
    mark("mood_bidirectional_focus_containment")
    choice = dialog.locator('button[data-mood="romance"]')
    choice.click()
    expect(dialog).to_have_attribute("data-screen", "experience")
    expect(page.locator("#bnd-mood-feeling")).to_be_focused()
    expect(dialog.locator(".bnd-mood-book").first).to_be_visible(timeout=20000)
    # Cover, action and shelf highlight must always point to the same preview.
    featured = dialog.locator(".bnd-mood-featured")
    read = dialog.locator(".bnd-mood-quote-open")
    another = dialog.locator("#bnd-mood-recommendation button")
    # The featured reading recommendation is now visible in every scene.
    expect(featured).to_be_visible(timeout=20000)
    first = featured.get_attribute("href")
    for step in range(2):
        if step:
            another.click()
            expect(another).to_be_focused()
            expect(featured).not_to_have_attribute("href", first)
        target = featured.get_attribute("href")
        expect(read).to_have_attribute("href", target)
        expect(dialog.locator('.bnd-mood-book[aria-current="true"]')).to_have_attribute("href", target)
    mark("mood_recommendation_sync")
    # Back restores the initiating mood selection. Never extract book/quote text.
    dialog.locator(".bnd-mood-back").click()
    expect(dialog).to_have_attribute("data-screen", "choose")
    expect(choice).to_be_focused()
    mark("mood_selection_back_focus")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    expect(inscription).to_have_attribute("aria-expanded", "false")
    expect(trigger).to_be_focused()
    mark("mood_escape_focus_restore")


def test_reader(page, origin, expect, mark):
    visit(page, origin, f"/?read={SLUG}&skiptrailer=1#library-index")
    dialog = ready_reader(page, expect)
    expect(page.locator("#sr-book")).to_be_focused()
    start, total = counter(page)
    require(start == 1, "reader_initial_page")
    assert_counter(page, expect, start, total)
    prev, nxt = page.locator("#sr-prev"), page.locator("#sr-next")
    expect(prev).to_be_disabled()
    expect(nxt).to_be_enabled()
    mark("reader_counter_initial")
    # Activate Next with the keyboard; verify counter AND retained focus.
    nxt.focus()
    expect(nxt).to_be_focused()
    nxt.press("Enter")
    assert_counter(page, expect, start + 1, total)
    expect(nxt).to_be_focused()
    expect(prev).to_be_enabled()
    mark("reader_next_counter_and_focus")
    # Switching to the illustrations must not reset the reading bookmark.
    mode = page.locator("#sr-mode")
    mode.click()
    expect(dialog).to_have_attribute("data-reader-mode", "art")
    mode.click()
    expect(dialog).to_have_attribute("data-reader-mode", "chapter")
    assert_counter(page, expect, start + 1, total)
    expect(page.locator("#sr-book")).to_be_focused()
    mark("reader_art_restores_page")
    page.keyboard.press("ArrowLeft")
    assert_counter(page, expect, start, total)
    expect(prev).to_be_disabled()
    mark("reader_keyboard_previous")
    focus = page.locator("#sr-focus")
    expect(focus).to_have_attribute("aria-pressed", "false")
    focus.click()
    expect(focus).to_have_attribute("aria-pressed", "true")
    require(dialog.evaluate("d => d.hasAttribute('data-reading-focus')"),
            "reader_focus_mode")
    expect(focus).to_be_focused()
    counter(page)  # Repagination can legitimately change total.
    focus.click()
    expect(focus).to_have_attribute("aria-pressed", "false")
    require(not dialog.evaluate("d => d.hasAttribute('data-reading-focus')"),
            "reader_focus_mode_exit")
    expect(focus).to_be_focused()
    counter(page)
    mark("reader_focus_mode_toggle")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    mark("reader_escape_dialog_closed")
    page.wait_for_function("""() => {
      const q = new URLSearchParams(location.search);
      return !q.has('read') && !q.has('skiptrailer');
    }""")
    mark("reader_deep_link_close_cleanup")


def open_catalogue_sample(page, expect, slug):
    cover = page.locator(f'#books-results a.catalog-cover[data-reader-slug="{slug}"]')
    expect(cover).to_be_visible(timeout=20000)
    if page.viewport_size["width"] <= 600:
        # Wait for the enhanced gallery. Mobile opens book details first.
        expect(cover).to_have_attribute("aria-haspopup", "dialog")
        cover.click()
        sheet = page.locator("dialog.bnd-book-sheet[open]")
        expect(sheet).to_be_visible()
        require(sheet.evaluate("d => d.matches(':modal')"), "details_modal")
        page.wait_for_function("(s) => history.state?.bndBookDetail === s", arg=slug)
        sheet.locator(f'a.bnd-read-choice[data-reader-slug="{slug}"]').click()
    else:
        cover.click()
    return cover


def expect_catalogue_return(page, expect, slug, cover):
    if page.viewport_size["width"] <= 600:
        sheet = page.locator("dialog.bnd-book-sheet[open]")
        expect(sheet).to_be_visible()
        expect(sheet.locator(f'a.bnd-read-choice[data-reader-slug="{slug}"]')).to_be_focused()
        page.keyboard.press("Escape")
        expect(sheet).to_be_hidden()
        page.wait_for_function("() => !history.state?.bndBookDetail")
    expect(cover).to_be_focused()


def test_history(page, origin, expect, mark):
    # Direct catalog route; click the actual on-page link so the application,
    # not the test, creates its history entry.
    visit(page, origin, "/#library-index")
    expect(page.locator("#book")).to_have_attribute("data-phase", "world")
    expect(page.locator("#library-index")).to_have_attribute("aria-hidden", "false")
    link = open_catalogue_sample(page, expect, SLUG)
    dialog = ready_reader(page, expect)
    page.wait_for_function(
        "(slug) => history.state?.bndReader === slug && history.state.bndReaderHash === location.hash",
        arg=SLUG,
    )
    mark("reader_click_history_entry")
    page.go_back(wait_until="commit", timeout=15000)
    expect(dialog).to_be_hidden()
    page.wait_for_function("() => !history.state?.bndReader")
    require(urlsplit(page.url).fragment == "library-index", "history_back_catalog")
    mark("reader_back_closes")
    page.go_forward(wait_until="commit", timeout=15000)
    ready_reader(page, expect)
    page.wait_for_function("(slug) => history.state?.bndReader === slug", arg=SLUG)
    mark("reader_forward_reopens")
    page.locator("#sr-replay").click()
    expect(dialog).to_be_hidden()
    page.wait_for_function("() => !history.state?.bndReader")
    expect(link).to_be_visible()
    expect_catalogue_return(page, expect, SLUG, link)
    mark("reader_books_returns_catalog")
    if page.viewport_size["width"] <= 600:
        # A plain tap to dismiss details must also return to the cover after
        # the browser has finished restoring same-document history.
        link.tap()
        sheet = page.locator("dialog.bnd-book-sheet[open]")
        sheet.locator(".bnd-detail-close").tap()
        expect(sheet).to_be_hidden()
        page.wait_for_function("() => !history.state?.bndBookDetail")
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))")
        expect(link).to_be_focused()
        mark("details_touch_returns_focus")


SERIES_A="moki-pip-the-carrot-map"
SERIES_B="moki-pip-the-sneezing-wood"

def wait_slug(page,expect,slug,ending=False):
    page.wait_for_function("(slug) => history.state?.bndReader === slug",arg=slug)
    return ready_reader(page,expect,ending)

def series_path(page,origin,expect,mark,direct):
    if direct:
        visit(page,origin,f"/?read={SERIES_A}&skiptrailer=1#library-world")
    else:
        visit(page,origin,"/#library-index")
        open_catalogue_sample(page, expect, SERIES_A)
    dialog=wait_slug(page,expect,SERIES_A)
    n,total=counter(page)
    assert_counter(page,expect,1,total)
    for i in [2,3]:
        page.locator('#sr-next').press('Enter')
        assert_counter(page,expect,i,total)
    page.locator('#sr-volume-next').click()
    wait_slug(page,expect,SERIES_B)
    _,total_b=counter(page)
    assert_counter(page,expect,1,total_b)
    page.locator('#sr-next').press('Enter')
    assert_counter(page,expect,2,total_b)
    mark('series_next_volume_position')
    page.go_back(wait_until='commit',timeout=15000)
    wait_slug(page,expect,SERIES_A)
    assert_counter(page,expect,3,total)
    mark('series_browser_back_restores_previous_page')
    page.go_forward(wait_until='commit',timeout=15000)
    wait_slug(page,expect,SERIES_B)
    assert_counter(page,expect,2,total_b)
    mark('series_browser_forward_restores_next_page')
    page.locator('#sr-replay').click()
    expect(dialog).to_be_hidden()
    page.wait_for_function("() => !history.state?.bndReader && !new URLSearchParams(location.search).has('read')")
    require(urlsplit(page.url).fragment==('library-world' if direct else 'library-index'),'series_exit_scene')
    mark('series_books_returns_to_original_scene')

def test_series_history(page,origin,expect,mark):
    series_path(page,origin,expect,mark,False)

def test_series_deep_link(page,origin,expect,mark):
    series_path(page,origin,expect,mark,True)

def test_all_readers(page,origin,expect,mark):
    # Only public catalogue slugs; no content logged, screenshots or recordings.
    data=page.request.get(origin+'/published/reader-data.json').json()
    require(isinstance(data,list) and len(data)==42,'catalogue_42_entries')
    for i,entry in enumerate(data):
        slug=entry.get('slug','')
        require(bool(re.fullmatch(r'[a-z0-9-]+',slug)),'catalogue_slug_valid')
        visit(page,origin,f'/?read={slug}&skiptrailer=1#library-index')
        dialog=ready_reader(page,expect)
        n,total=counter(page)
        desktop=dialog.evaluate("d=>d.hasAttribute('data-desktop-pagination')")
        require(n==1 and (total>=15 if desktop else total==15),'fifteen_content_pages')
        for current in range(1,total+1):
            assert_counter(page,expect,current,total)
            if desktop:
                require(page.evaluate("""() => {
                    const c=document.querySelector('#sr-sheet .sr-copy');
                    return !c || c.scrollHeight<=c.clientHeight+1;
                }"""),'desktop_text_fits_without_scroll')
            page.wait_for_function("""() => {
               const s=document.getElementById('sr-sheet');
               const im=s.querySelector('.sr-picture img');
               return im ? im.complete && im.naturalWidth>0 : (s.innerText||'').trim().length>0;
            }""")
            page.locator('#sr-next').press('Enter')
        expect(page.locator('#sr-counter')).to_have_text('Continue reading')
        expect(page.locator('#sr-sheet .sr-promo')).to_be_visible()
        require(page.locator('#sr-sheet a[data-amazon-original-edition]').count()>0,'purchase_original_link_present')
        expect(page.locator('#sr-next')).to_be_disabled()
        mark(f'catalogue_book_{i+1}_all_pages')
        page.locator('#sr-replay').click()
        expect(dialog).to_be_hidden()
        page.wait_for_function("() => !history.state?.bndReader")


def advance_to_promo(page,expect):
    n,total=counter(page)
    while n<total:
        page.locator('#sr-next').press('Enter')
        n+=1
        assert_counter(page,expect,n,total)
    page.locator('#sr-next').press('Enter')
    expect(page.locator('#sr-counter')).to_have_text('Continue reading')
    expect(page.locator('#sr-sheet .sr-promo')).to_be_visible()
    return total

def discover_path(page,origin,expect,mark,direct):
    if direct:
        visit(page,origin,f'/?read={SLUG}&skiptrailer=1#library-index')
        link=None
    else:
        visit(page,origin,'/#library-index')
        link = open_catalogue_sample(page, expect, SLUG)
    dialog=wait_slug(page,expect,SLUG)
    total=advance_to_promo(page,expect)
    related=page.locator('#sr-sheet .bnd-related-links a').first
    href=related.get_attribute('href') or ''
    slug=href.strip('/').split('/')[-1]
    require(bool(re.fullmatch(r'[a-z0-9-]+',slug)) and slug!=SLUG,'discover_related_slug')
    related.click()
    wait_slug(page,expect,slug)
    _,target_total=counter(page)
    assert_counter(page,expect,1,target_total)
    page.go_back(wait_until='commit',timeout=15000)
    wait_slug(page,expect,SLUG,ending=True)
    expect(page.locator('#sr-counter')).to_have_attribute('aria-label','Continue reading')
    expect(page.locator('#sr-sheet .sr-promo')).to_be_visible()
    page.go_forward(wait_until='commit',timeout=15000)
    wait_slug(page,expect,slug)
    assert_counter(page,expect,1,target_total)
    page.locator('#sr-replay').click()
    expect(dialog).to_be_hidden()
    page.wait_for_function("() => !history.state?.bndReader && !new URLSearchParams(location.search).has('read')")
    if link is not None:
        expect_catalogue_return(page, expect, SLUG, link)
    mark('discover_history_back_forward_and_exit')

def test_discover_history(page,origin,expect,mark):
    discover_path(page,origin,expect,mark,False)

def test_discover_deep_link(page,origin,expect,mark):
    discover_path(page,origin,expect,mark,True)

def test_series_race(page,origin,expect,mark):
    # Delay only the second chapter's already-authorized local request. This
    # makes the loading gap deterministic without bypassing the network policy.
    page.add_init_script("""(() => {const real=window.fetch;
      window.fetch=function(input,...args){const url=String(input?.url||input);
      if(url.includes('/published/chapters/moki-pip-the-sneezing-wood.json'))
       return new Promise(resolve=>setTimeout(resolve,900)).then(()=>real.call(this,input,...args));
      return real.call(this,input,...args);};})();""")
    visit(page,origin,'/#library-index')
    open_catalogue_sample(page, expect, SERIES_A)
    dialog=wait_slug(page,expect,SERIES_A)
    page.locator('#sr-volume-next').click()
    expect(dialog).to_be_hidden()
    if page.viewport_size["width"] <= 600:
        # The modal makes the catalogue inert. Try reopening the first
        # volume via its still-active sample link during the volume switch.
        page.locator(f'dialog.bnd-book-sheet[open] a.bnd-read-choice[data-reader-slug="{SERIES_A}"]').click()
    else:
        page.locator(f'#books-results a.catalog-cover[data-reader-slug="{SLUG}"]').click()
    wait_slug(page,expect,SERIES_B)
    require(page.evaluate('() => history.state.bndReaderDepth===2'),'series_one_history_entry')
    mark('series_loading_ignores_competing_activation')

def test_repeated_turn(page,origin,expect,mark):
    visit(page,origin,f'/?read={SERIES_A}&skiptrailer=1#library-index')
    wait_slug(page,expect,SERIES_A)
    _,total=counter(page)
    page.locator('#sr-volume-next').click()
    wait_slug(page,expect,SERIES_B)
    page.locator('#sr-volume-prev').click()
    wait_slug(page,expect,SERIES_A)
    assert_counter(page,expect,1,total)
    page.locator('#sr-next').press('Enter')
    expect(page.locator('#sr-book')).to_have_class(re.compile(r'\bsr-turning\b'))
    page.evaluate('history.go(-2)')
    page.wait_for_function('() => history.state?.bndReaderDepth===1')
    wait_slug(page,expect,SERIES_A)
    assert_counter(page,expect,1,total)
    page.wait_for_timeout(900)
    assert_counter(page,expect,1,total)
    require(page.evaluate('() => history.state.bndReaderPage===0'),'old_entry_not_mutated')
    mark('repeated_volume_back_cancels_active_turn')


TESTS = {"skip_intro": test_skip, "mood": test_mood,
         "reader": test_reader, "reader_animated": test_reader, "reader_history": test_history,
         "series_history":test_series_history,"series_deep_link":test_series_deep_link,
         "all_42_readers":test_all_readers, "discover_history":test_discover_history,
         "discover_deep_link":test_discover_deep_link,"series_race":test_series_race,
         "repeated_turn":test_repeated_turn}


def run_case(browser, profile, options, case, test, origin, expect):
    stats = Stats(origin)
    result = {"viewport": profile, "case": case, "status": "FAIL", "checks": []}
    started = time.monotonic()
    ctx = None
    try:
        # Fresh storage for every case; no storage export, screenshots, traces,
        # record_video_dir, downloads, browser console logging or text snapshots.
        ctx = browser.new_context(**options, locale="en-US", timezone_id="UTC",
                                  reduced_motion="no-preference" if case in {"reader_animated","repeated_turn"} else "reduce",
                                  service_workers="block",
                                  accept_downloads=False)
        ctx.set_default_timeout(12000)
        ctx.route("**/*", stats.route)
        ctx.route_web_socket("**/*", stats.reject_socket)
        ctx.add_init_script(MEDIA_GUARD)
        ctx.on("response", stats.response)
        ctx.on("requestfailed", stats.failed)
        page = ctx.new_page()
        page.on("pageerror", stats.page_error)
        result["stage"] = "case_started"
        def mark(label):
            result["checks"].append(label)
            result["stage"] = label
        test(page, origin, expect, mark)
        result["stage"] = "assertions_complete"
        result["status"] = "PASS" if stats.clean() else "FAIL"
        if not stats.clean():
            result["failure"] = "unexpected_page_or_network_failure"
    except Exception as error:
        # The exception message/stack may contain book text or user content.
        result["failure"] = type(error).__name__
        if isinstance(error, AssertionError) and len(error.args) == 1:
            # Only emit our own fixed snake_case codes, never an assertion's
            # Playwright DOM text/snapshot or other exception detail.
            label = error.args[0]
            if isinstance(label, str) and re.fullmatch(r"[a-z0-9_]{1,80}", label):
                result["assertion"] = label
    finally:
        if ctx is not None:
            try:
                ctx.close()
            except Exception:
                result["status"] = "FAIL"
                result.setdefault("failure", "ContextCloseError")
        if not stats.clean():
            result["status"] = "FAIL"
        result.update(stats.snapshot())
        result["elapsed_ms"] = round((time.monotonic() - started) * 1000)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    root = args.root.resolve()
    report = {"schema": 1, "mode": "localhost-poster-only-keyboard-regression",
              "status": "FAIL", "cases": []}
    try:
        # An absent asset is a setup failure, not a skipped/pass test.
        missing = [p for p in REQUIRED if not (root / p).is_file()]
        if missing:
            report["setup_failure"] = "missing_required_files"
            report["missing_required_files"] = missing
            return 1, report, args.report
        from playwright.sync_api import sync_playwright, expect
        expect.set_options(timeout=12000)
        with LocalServer(root) as origin, sync_playwright() as p:
            with_browser = p.chromium.launch(headless=True, args=[
                "--mute-audio", "--disable-background-networking",
                "--disable-default-apps", "--disable-sync",
            ])
            try:
                report["chromium_version"] = with_browser.version
                for name, options in PROFILES.items():
                    for case, test in TESTS.items():
                        outcome = run_case(with_browser, name, options, case, test, origin, expect)
                        report["cases"].append(outcome)
                        # Fixed test identifiers and booleans only; no page content.
                        print(f"{name} {case}: {outcome['status']}", flush=True)
            finally:
                with_browser.close()
        report["status"] = "PASS" if (
            len(report["cases"]) == len(PROFILES) * len(TESTS)
            and all(c["status"] == "PASS" for c in report["cases"])
        ) else "FAIL"
    except Exception as error:
        report["setup_failure"] = type(error).__name__
    return (0 if report["status"] == "PASS" else 1), report, args.report


if __name__ == "__main__":
    code, report, destination = main()
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print("Candidate QA:", report["status"], flush=True)
    sys.exit(code)
