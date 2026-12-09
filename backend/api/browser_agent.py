"""
Browser Agent
A real Chromium browser (Playwright) that the AI drives while the user watches.

- Runs Playwright's sync API on ONE dedicated thread (avoids Windows event-loop issues).
- read_page() turns the page into a compact, numbered list of form fields, buttons and links
  so a small local model can "understand" the form.
- Every action highlights the element first so the user can see what is happening.
- Submitting/paying/confirming is NEVER done directly: it becomes a pending action that
  the user must approve.
"""

import base64
import logging
import re
import threading
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, Optional
from urllib.parse import quote_plus, urljoin, urlparse

from datetime import datetime

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response

logger = logging.getLogger(__name__)
router = APIRouter()

VIEWPORT = {"width": 1280, "height": 800}

# Clicking any of these needs the user's permission first.
IMPORTANT_WORDS = re.compile(
    r"\b(submit|send|pay|payment|confirm|place order|buy|purchase|register|sign ?up|apply|"
    r"delete|remove|book|checkout|proceed|finish|file complaint|lodge|"
    r"जमा|भेजें|सबमिट|भुगतान|पुष्टि)\b", re.I)

# JS that tags every visible interactive element with data-ai-id and describes it.
READ_PAGE_JS = r"""
() => {
  const visible = el => {
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const labelFor = el => {
    if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return l.innerText.trim(); }
    const parent = el.closest('label'); if (parent) return parent.innerText.trim();
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label');
    if (el.placeholder) return el.placeholder;
    const prev = el.previousElementSibling; if (prev && prev.innerText) return prev.innerText.trim();
    return el.name || '';
  };
  const items = []; let n = 0;
  document.querySelectorAll('input, textarea, select, button, a[href], [role=button]').forEach(el => {
    if (!visible(el)) return;
    const tag = el.tagName.toLowerCase(); const type = (el.type || '').toLowerCase();
    if (tag === 'input' && ['hidden'].includes(type)) return;
    n += 1; el.setAttribute('data-ai-id', String(n));
    const item = { id: n, tag, type };
    if (tag === 'a' || tag === 'button' || el.getAttribute('role') === 'button' || ['submit','button','reset'].includes(type)) {
      item.kind = tag === 'a' ? 'link' : 'button';
      item.text = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 60);
      if (!item.text) return;
    } else {
      item.kind = 'field';
      item.label = labelFor(el).replace(/\s+/g, ' ').slice(0, 80);
      item.required = el.required || undefined;
      if (tag === 'select') item.options = [...el.options].map(o => o.text.trim()).filter(Boolean).slice(0, 25);
      if (type === 'checkbox' || type === 'radio') item.checked = el.checked;
      else item.value = (el.value || '').slice(0, 60);
    }
    items.push(item);
  });
  const heading = (document.querySelector('h1,h2') || {}).innerText || '';
  const text = document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500);
  return { title: document.title, heading, url: location.href, items: items.slice(0, 80), text };
}
"""

MAIN_TEXT_JS = r"""
() => {
  const root = document.querySelector('main, article, [role=main], #main, #content, .content') || document.body;
  const clone = root.cloneNode(true);
  clone.querySelectorAll('nav, header, footer, aside, script, style, noscript, svg, [role=navigation], [aria-hidden=true], .menu, .navbar, .footer, .breadcrumb, .cookie')
    .forEach((el) => el.remove());
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-99999px;top:0;width:1200px';
  host.appendChild(clone);
  document.body.appendChild(host);
  let text = clone.innerText || '';
  host.remove();
  text = text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l.length > 1).join('\n');
  if (text.length < 200) text = document.body.innerText.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  return { title: document.title, text: text.slice(0, 6000) };
}
"""

BODY_TEXT_JS ="() => document.body.innerText.replace(/\\s+/g, ' ')"

# Fields the browser itself would refuse to submit (required/pattern/type checks).
INVALID_FIELDS_JS = r"""
(btn) => {
  const form = btn.form || btn.closest('form');
  if (!form) return [];
  return [...form.elements].filter(el => el.willValidate && !el.checkValidity()).map(el => {
    let label = '';
    if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) label = l.innerText; }
    if (!label && el.closest('label')) label = el.closest('label').innerText;
    label = (label || el.name || el.placeholder || 'field').replace(/[*\s]+/g, ' ').trim();
    return `${label}: ${el.validationMessage}`;
  });
}
"""

HIGHLIGHT_JS = """
(el) => {
  document.querySelectorAll('[data-ai-hl]').forEach(e => { e.style.outline = e.dataset.aiHl; e.removeAttribute('data-ai-hl'); });
  el.dataset.aiHl = el.style.outline || '';
  el.style.outline = '3px solid #f43f5e'; el.style.outlineOffset = '2px';
  el.scrollIntoView({ block: 'center', behavior: 'instant' });
}
"""


def normalize_date(value: str) -> str:
    """Turn '6 December 2026', '06/12/2026', 'Dec 6, 2026', 'today', 'yesterday' into YYYY-MM-DD."""
    from datetime import timedelta
    v = value.strip().lower().replace(",", " ")
    v = re.sub(r"(\d)(st|nd|rd|th)\b", r"\1", v)
    v = re.sub(r"\s+", " ", v)
    today = datetime.now().date()
    if v in ("today", "aaj", "आज"):
        return today.isoformat()
    if v in ("yesterday", "kal", "कल"):
        return (today - timedelta(days=1)).isoformat()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%d %B %Y", "%d %b %Y", "%B %d %Y", "%b %d %Y"):
        try:
            return datetime.strptime(v, fmt).date().isoformat()
        except ValueError:
            pass
    return value


def is_youtube_video(url: str) -> bool:
    """A YouTube page the app can play with sound in its own player."""
    u = urlparse(url or "")
    host = u.netloc.lower().replace("www.", "").replace("m.", "", 1)
    return (host in ("youtube.com", "music.youtube.com") and (u.path == "/watch" or u.path.startswith("/shorts/")))         or host == "youtu.be"


class BrowserController:
    def __init__(self):
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="browser")
        self._pw = None
        self._browser = None
        self.page = None
        self.pending: Optional[Dict[str, Any]] = None
        self.last_shot: Optional[bytes] = None
        # Also open the pages the AI opens in the user's own browser (switch on the live screen).
        self.mirror: bool = True
        self.lock = threading.Lock()

    # ---------- thread plumbing
    def run(self, fn, *args, **kwargs):
        """Run fn on the browser thread and wait (call from asyncio.to_thread or sync code)."""
        return self._executor.submit(fn, *args, **kwargs).result(timeout=90)

    def _ensure(self):
        if self.page and not self.page.is_closed():
            return
        from playwright.sync_api import sync_playwright
        if not self._pw:
            self._pw = sync_playwright().start()
        if not self._browser:
            self._browser = self._pw.chromium.launch(headless=True)
        ctx = self._browser.new_context(viewport=VIEWPORT, locale="en-IN")
        self.page = ctx.new_page()

    def _shot(self) -> bytes:
        try:
            self.last_shot = self.page.screenshot(type="jpeg", quality=70)
        except Exception as e:
            logger.warning(f"Screenshot failed: {e}")
        return self.last_shot

    def _el(self, element_id: int):
        loc = self.page.locator(f'[data-ai-id="{int(element_id)}"]')
        if loc.count() == 0:
            raise ValueError(f"Element {element_id} not found. Call browser_read_page again to get fresh ids.")
        return loc.first

    def _settle(self):
        try:
            self.page.wait_for_load_state("domcontentloaded", timeout=8000)
        except Exception:
            pass
        self.page.wait_for_timeout(400)

    # ---------- actions (run on browser thread)
    def _open(self, url: str):
        if not re.match(r"^https?://", url):
            url = "https://" + url
        if urlparse(url).scheme not in ("http", "https"):
            raise ValueError("Only http/https URLs")
        self._ensure()
        self.pending = None
        self.page.goto(url, wait_until="domcontentloaded", timeout=30000)
        self._settle()
        if is_youtube_video(self.page.url):
            self.page.wait_for_timeout(1200)
            self._quiet_media()
        self._shot()
        return {"opened": self.page.url, "title": self.page.title()}

    def _page_text(self):
        """The page's main readable text (for reading aloud and explaining), with menus and footers left out."""
        self._ensure()
        data = self.page.evaluate(MAIN_TEXT_JS)
        return {"title": data["title"], "url": self.page.url, "text": data["text"]}

    def _read(self):
        self._ensure()
        data = self.page.evaluate(READ_PAGE_JS)
        self._shot()
        lines = [f"PAGE: {data['title']} | {data['heading']} | {data['url']}"]
        for it in data["items"]:
            if it["kind"] == "field":
                extra = ""
                if it.get("options"):
                    extra = " options=" + "/".join(it["options"])
                if "checked" in it:
                    extra += f" checked={it['checked']}"
                elif it.get("value"):
                    extra += f' current="{it["value"]}"'
                req = " REQUIRED" if it.get("required") else ""
                if not it.get("value") and "checked" not in it and it.get("type") != "date":
                    extra += " EMPTY"
                if it.get("type") == "date":
                    extra += " (format YYYY-MM-DD)" + ("" if it.get("value") else " EMPTY")
                label = it["label"].replace("*", "").strip()
                lines.append(f"[{it['id']}] field ({it['type'] or it['tag']}) \"{label}\"{req}{extra}")
            else:
                lines.append(f"[{it['id']}] {it['kind']} \"{it['text']}\"")
        return {"page": "\n".join(lines), "visible_text": data["text"][:800]}

    def _fill_many(self, fields: Dict[Any, Any]):
        done, errors = [], []
        for key, value in fields.items():
            if value is None or str(value).strip() == "":
                continue
            try:
                self._fill(int(str(key).strip("[]")), value)
                done.append(int(str(key).strip("[]")))
            except Exception as e:
                errors.append(f"{key}: {e}")
        return {"filled_ids": done, "errors": errors}

    def _fill(self, element_id: int, value: str):
        el = self._el(element_id)
        el.evaluate(HIGHLIGHT_JS)
        tag = el.evaluate("e => e.tagName.toLowerCase()")
        typ = (el.get_attribute("type") or "").lower()
        if tag == "select":
            try:
                el.select_option(label=value)
            except Exception:
                el.select_option(value=value)
        elif typ in ("checkbox", "radio"):
            want = str(value).lower() not in ("false", "no", "0", "uncheck", "नहीं")
            el.set_checked(want)
        elif typ in ("date", "time", "datetime-local", "month"):
            el.fill(normalize_date(str(value)) if typ == "date" else str(value))
        else:
            el.fill("")
            el.type(str(value), delay=15)  # visible typing
        self.page.wait_for_timeout(150)
        self._shot()
        return {"filled": element_id, "value": value}

    def _click(self, element_id: int, force: bool = False):
        el = self._el(element_id)
        text = (el.inner_text(timeout=2000) if el.evaluate("e => e.tagName.toLowerCase() !== 'input'")
                else (el.get_attribute("value") or "")).strip()
        typ = (el.get_attribute("type") or "").lower()
        if not force and (typ == "submit" or IMPORTANT_WORDS.search(text)):
            el.evaluate(HIGHLIGHT_JS)
            self._shot()
            self.pending = {"element_id": element_id, "text": text or "Submit"}
            return {"status": "NEEDS_USER_PERMISSION", "button": text,
                    "note": "Not clicked. Summarise what will be submitted and ask the user to confirm."}
        el.evaluate(HIGHLIGHT_JS)
        self.page.wait_for_timeout(250)
        el.click(timeout=8000)
        self._settle()
        self._shot()
        return {"clicked": text or element_id, "now_at": self.page.url, "title": self.page.title()}

    def _approve(self):
        if not self.pending:
            raise ValueError("Nothing is waiting for approval")
        p, self.pending = self.pending, None
        # Check the form's own validation first, so we never pretend a blocked submit worked.
        invalid = self._el(p["element_id"]).evaluate(INVALID_FIELDS_JS)
        if invalid:
            self._shot()
            return {"submitted": False, "reason": "The form has missing or invalid fields", "invalid_fields": invalid}
        before_url = self.page.url
        before_text = self.page.evaluate(BODY_TEXT_JS)
        result = self._click(p["element_id"], force=True)
        after_text = self.page.evaluate(BODY_TEXT_JS)
        changed = self.page.url != before_url or after_text != before_text
        return {**result, "submitted": changed,
                "reason": "" if changed else "Clicked, but the page did not change - it may not have been submitted",
                "page_text_after": after_text[:600]}

    def _point(self, element_id: int):
        el = self._el(element_id)
        el.evaluate(HIGHLIGHT_JS)
        self.page.wait_for_timeout(200)
        self._shot()
        return {"highlighted": element_id}

    def _quiet_media(self):
        """The live screen shows pictures only, so a video playing here would be silent and waste power.
        The app plays YouTube itself (with sound) on top of the live screen, so pause it here."""
        try:
            self.page.evaluate("() => document.querySelectorAll('video,audio').forEach(m => { m.muted = true; m.pause() })")
        except Exception:
            pass

    def _first_youtube_video(self, query: str) -> Optional[str]:
        """Search YouTube on the live screen and return the first real video's link."""
        self._open("https://www.youtube.com/results?search_query=" + quote_plus(query))
        try:
            self.page.wait_for_selector("ytd-video-renderer a#video-title", timeout=8000)
            link = self.page.locator("ytd-video-renderer a#video-title").first
            link.evaluate(HIGHLIGHT_JS)
            self._shot()
            href = link.get_attribute("href") or ""
            return urljoin("https://www.youtube.com", href) if href.startswith("/watch") else None
        except Exception as e:
            logger.warning(f"No YouTube result found: {e}")
            return None

    def _scroll(self, direction: str):
        self.page.mouse.wheel(0, 600 if direction != "up" else -600)
        self.page.wait_for_timeout(300)
        self._shot()
        return {"scrolled": direction}

    def _back(self):
        self.page.go_back()
        self._settle()
        self._shot()
        return {"now_at": self.page.url}

    def _nav(self, action: str):
        self._ensure()
        if action == "back":
            self.page.go_back(wait_until="domcontentloaded", timeout=20000)
        elif action == "forward":
            self.page.go_forward(wait_until="domcontentloaded", timeout=20000)
        else:
            self.page.reload(wait_until="domcontentloaded", timeout=30000)
        self._settle()
        return self._shot()

    def _user_scroll(self, dy: float):
        self._ensure()
        self.page.mouse.wheel(0, dy)
        self.page.wait_for_timeout(150)
        return self._shot()

    def _user_click(self, x: float, y: float):
        self._ensure()
        self.page.mouse.click(x, y)
        self._settle()
        return self._shot()

    def _user_type(self, text: str, key: Optional[str]):
        self._ensure()
        if text:
            self.page.keyboard.type(text, delay=10)
        if key:
            self.page.keyboard.press(key)
        self.page.wait_for_timeout(200)
        return self._shot()

    def _screenshot(self):
        if not self.page or self.page.is_closed():
            return None
        return self._shot()

    def _close(self):
        if self._browser:
            self._browser.close()
        self._browser = None
        self.page = None
        self.pending = None
        self.last_shot = None

    # ---------- public (blocking) API used by the work agent tools
    def open(self, url): return self.run(self._open, url)
    def read(self): return self.run(self._read)
    def page_text(self): return self.run(self._page_text)
    def fill(self, element_id, value): return self.run(self._fill, element_id, value)
    def fill_many(self, fields): return self.run(self._fill_many, fields)
    def click(self, element_id): return self.run(self._click, element_id)
    def approve(self): return self.run(self._approve)
    def scroll(self, direction="down"): return self.run(self._scroll, direction)
    def back(self): return self.run(self._back)
    def point(self, element_id): return self.run(self._point, element_id)
    def first_youtube_video(self, query): return self.run(self._first_youtube_video, query)
    def screenshot(self): return self.run(self._screenshot)
    def close(self): return self.run(self._close)

    def reject(self):
        self.pending = None

    @property
    def is_open(self):
        return self.page is not None


browser = BrowserController()


# ---------------------------------------------------------------- REST: live screen + user control

@router.get("/screenshot")
def get_screenshot():
    """Latest frame of the AI's browser (the frontend polls this for the live screen)."""
    try:
        shot = browser.screenshot() if browser.is_open else None
    except Exception:
        shot = browser.last_shot
    if not shot:
        return Response(status_code=204)
    return Response(content=shot, media_type="image/jpeg", headers={"Cache-Control": "no-store"})


@router.get("/state")
def get_state():
    url = title = ""
    if browser.is_open:
        try:
            url, title = browser.run(lambda: (browser.page.url, browser.page.title()))
        except Exception:
            pass
    return {"open": browser.is_open, "url": url, "title": title, "pending": browser.pending,
            "viewport": VIEWPORT}


@router.post("/click")
def user_click(x: float, y: float):
    """The user clicks directly on the live screen (coordinates in page pixels)."""
    if not browser.is_open:
        raise HTTPException(400, "Browser is not open")
    browser.run(browser._user_click, x, y)
    return {"status": "ok"}


@router.post("/type")
def user_type(text: str = "", key: Optional[str] = None):
    """The user types into the focused field on the live screen (to correct something)."""
    if not browser.is_open:
        raise HTTPException(400, "Browser is not open")
    browser.run(browser._user_type, text, key)
    return {"status": "ok"}


def to_url(text: str) -> str:
    """What the user typed in the address bar: a website, or words to search for."""
    text = text.strip()
    if re.match(r"^https?://", text, re.I):
        return text
    if " " not in text and re.match(r"^(localhost(:\d+)?|[\w-]+(\.[\w-]+)+)(:\d+)?(/.*)?$", text):
        return ("http://" if text.startswith("localhost") else "https://") + text
    return "https://www.bing.com/search?q=" + quote_plus(text)


@router.post("/nav")
def user_nav(action: str):
    """Back / forward / reload buttons on the live screen."""
    if action not in ("back", "forward", "reload"):
        raise HTTPException(400, "Unknown action")
    if not browser.is_open:
        raise HTTPException(400, "Browser is not open")
    try:
        browser.run(browser._nav, action)
    except Exception as e:
        raise HTTPException(400, str(e))
    return {"status": "ok"}


@router.post("/scroll")
def user_scroll(dy: float):
    """The user scrolls the live screen with the mouse wheel or the scroll buttons."""
    if not browser.is_open:
        raise HTTPException(400, "Browser is not open")
    browser.run(browser._user_scroll, max(-2000.0, min(2000.0, dy)))
    return {"status": "ok"}


@router.post("/open")
def open_url(url: str):
    try:
        return browser.open(to_url(url))
    except Exception as e:
        raise HTTPException(400, str(e))


@router.get("/mirror")
def get_mirror():
    return {"mirror": browser.mirror}


@router.post("/mirror")
def set_mirror(on: bool):
    """Switch: also open the AI's pages in the user's own browser."""
    browser.mirror = bool(on)
    return {"mirror": browser.mirror}


@router.post("/close")
def close():
    browser.close()
    return {"status": "closed"}


def b64(shot: Optional[bytes]) -> Optional[str]:
    return base64.b64encode(shot).decode() if shot else None


# ---------------------------------------------------------------- demo portal (safe practice target)

demo_router = APIRouter()

_DEMO_STYLE = """
<style>
 body{font-family:Segoe UI,Arial,sans-serif;background:#eef2f7;margin:0;color:#1f2937}
 header{background:#1e3a8a;color:#fff;padding:18px 32px}
 header small{display:block;opacity:.8;font-size:13px}
 .box{max-width:760px;margin:24px auto;background:#fff;border-radius:10px;padding:28px 32px;box-shadow:0 2px 10px #0001}
 .note{background:#fef3c7;border:1px solid #f59e0b;padding:8px 12px;border-radius:6px;font-size:13px;margin-bottom:18px}
 label{display:block;font-weight:600;margin:14px 0 4px;font-size:14px}
 input,select,textarea{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:6px;font-size:15px;box-sizing:border-box}
 .row{display:grid;grid-template-columns:1fr 1fr;gap:16px}
 .chk{display:flex;gap:8px;align-items:center;margin-top:16px;font-weight:400}
 .chk input{width:auto}
 button{margin-top:20px;background:#1e3a8a;color:#fff;border:0;padding:12px 28px;border-radius:6px;font-size:16px;cursor:pointer}
 .ok{font-size:22px;color:#15803d}
</style>"""


@demo_router.get("/complaint", response_class=Response)
def demo_complaint_form():
    html = f"""<!doctype html><html><head><meta charset="utf-8"><title>Demo Citizen Complaint Portal</title>{_DEMO_STYLE}</head>
<body><header><b>Demo Citizen Complaint Portal</b><small>Practice website for the AI assistant - not a real government service</small></header>
<div class="box"><div class="note">This is a demo form. Nothing is sent anywhere.</div>
<h2>Register a Complaint</h2>
<form method="post" action="/demo/complaint">
 <div class="row">
  <div><label for="name">Full Name *</label><input id="name" name="name" required></div>
  <div><label for="mobile">Mobile Number *</label><input id="mobile" name="mobile" type="tel" required pattern="[0-9]{{10}}"></div>
 </div>
 <div class="row">
  <div><label for="email">Email</label><input id="email" name="email" type="email"></div>
  <div><label for="city">City *</label><input id="city" name="city" required></div>
 </div>
 <label for="type">Complaint Type *</label>
 <select id="type" name="type" required><option value="">-- Select --</option><option>Theft</option><option>Lost Item</option>
  <option>Cyber Fraud</option><option>Harassment</option><option>Road Accident</option><option>Other</option></select>
 <div class="row">
  <div><label for="date">Date of Incident *</label><input id="date" name="date" type="date" required></div>
  <div><label for="place">Place of Incident *</label><input id="place" name="place" required></div>
 </div>
 <label for="desc">Describe what happened *</label><textarea id="desc" name="desc" rows="4" required></textarea>
 <label class="chk"><input type="checkbox" id="agree" name="agree" required> I confirm the information is true</label>
 <button type="submit">Submit Complaint</button>
</form></div></body></html>"""
    return Response(html, media_type="text/html")


@demo_router.post("/complaint", response_class=Response)
async def demo_complaint_submit(request: Request):
    import random
    from html import escape
    form = await request.form()
    ref = f"DEMO-{datetime.now():%Y%m%d}-{random.randint(1000, 9999)}"
    rows = "".join(f"<tr><td><b>{escape(k)}</b></td><td>{escape(str(v))}</td></tr>" for k, v in form.items() if k != "agree")
    html = f"""<!doctype html><html><head><meta charset="utf-8"><title>Complaint Registered</title>{_DEMO_STYLE}</head>
<body><header><b>Demo Citizen Complaint Portal</b><small>Practice website - not a real government service</small></header>
<div class="box"><p class="ok">✔ Complaint registered successfully</p>
<p>Your reference number is <b id="ref">{ref}</b>. Keep it for follow-up.</p>
<table cellpadding="6">{rows}</table></div></body></html>"""
    return Response(html, media_type="text/html")
