"""
Work Agent
Lets a Groq-hosted model do real work through tools:
writing and reading documents, to-do lists, notes, email drafts,
opening websites, web search and opening desktop apps.

Everything is stored in WORK_DIR (default: ~/Documents/AI Assistant Work).
"""

import asyncio
import json
import logging
import os
import re
import subprocess
import sys
import uuid
import webbrowser
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import quote, urlparse

from .langdetect import detect_lang, ui_lang

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse

logger = logging.getLogger(__name__)
router = APIRouter()

WORK_DIR = Path(os.environ.get("WORK_DIR", Path.home() / "Documents" / "AI Assistant Work"))
TASKS_FILE = WORK_DIR / ".tasks.json"
NOTES_FILE = WORK_DIR / "notes.md"
MAX_DOC_CHARS = 12000
MAX_TOOL_ROUNDS = 15
ALLOWED_EXTS = {".txt", ".md", ".docx", ".pdf", ".csv", ".xlsx", ".json", ".html"}

# Desktop apps the assistant may open. Names map to Windows commands.
APPS = {
    "notepad": "notepad",
    "calculator": "calc",
    "file explorer": "explorer",
    "explorer": "explorer",
    "paint": "mspaint",
    "word": "winword",
    "excel": "excel",
    "powerpoint": "powerpnt",
    "outlook": "outlook",
    "teams": "ms-teams:",
    "calendar": "outlookcal:",
    "settings": "ms-settings:",
    "snipping tool": "ms-screenclip:",
}


def ensure_work_dir() -> Path:
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    return WORK_DIR


def safe_path(filename: str) -> Path:
    """Resolve a filename inside WORK_DIR only (no folders, no escaping)."""
    name = Path(filename.strip().strip('"').strip("'")).name
    name = re.sub(r'[<>:"/\\|?*]', "_", name)
    if not name or name.startswith("."):
        raise ValueError("Invalid file name")
    return ensure_work_dir() / name


# ---------------------------------------------------------------- tasks

def _load_tasks() -> List[Dict[str, Any]]:
    if TASKS_FILE.is_file():
        try:
            return json.loads(TASKS_FILE.read_text(encoding="utf-8"))
        except Exception:
            return []
    return []


def _save_tasks(tasks: List[Dict[str, Any]]):
    ensure_work_dir()
    TASKS_FILE.write_text(json.dumps(tasks, indent=2), encoding="utf-8")


# ---------------------------------------------------------------- documents

def read_text(path: Path) -> str:
    ext = path.suffix.lower()
    if ext == ".pdf":
        from pypdf import PdfReader
        reader = PdfReader(str(path))
        return "\n".join((page.extract_text() or "") for page in reader.pages)
    if ext == ".docx":
        import docx
        d = docx.Document(str(path))
        parts = [p.text for p in d.paragraphs]
        for table in d.tables:
            for row in table.rows:
                parts.append(" | ".join(c.text for c in row.cells))
        return "\n".join(parts)
    if ext == ".xlsx":
        import openpyxl
        wb = openpyxl.load_workbook(str(path), read_only=True, data_only=True)
        lines = []
        for ws in wb.worksheets:
            lines.append(f"## Sheet: {ws.title}")
            for row in ws.iter_rows(values_only=True):
                if any(v is not None for v in row):
                    lines.append(" | ".join("" if v is None else str(v) for v in row))
        return "\n".join(lines)
    return path.read_text(encoding="utf-8", errors="replace")


def write_docx(path: Path, content: str):
    """Write simple Markdown-ish text (#, ##, -, plain lines) into a Word file."""
    import docx
    d = docx.Document()
    for line in content.splitlines():
        s = line.rstrip()
        if s.startswith("### "):
            d.add_heading(s[4:], level=3)
        elif s.startswith("## "):
            d.add_heading(s[3:], level=2)
        elif s.startswith("# "):
            d.add_heading(s[2:], level=1)
        elif re.match(r"^\s*[-*] ", s):
            d.add_paragraph(re.sub(r"^\s*[-*] ", "", s), style="List Bullet")
        elif re.match(r"^\s*\d+[.)] ", s):
            d.add_paragraph(re.sub(r"^\s*\d+[.)] ", "", s), style="List Number")
        else:
            d.add_paragraph(s.replace("**", ""))
    d.save(str(path))


def open_path(target: str):
    if sys.platform == "win32":
        os.startfile(target)  # noqa: S606 - local desktop app
    elif sys.platform == "darwin":
        subprocess.Popen(["open", target])
    else:
        subprocess.Popen(["xdg-open", target])


# ---------------------------------------------------------------- tools

def tool_write_document(filename: str, content: str, open_after: bool = True) -> Dict[str, Any]:
    path = safe_path(filename)
    if path.suffix.lower() not in {".docx", ".md", ".txt", ".csv", ".html"}:
        path = path.with_suffix(".docx")
    if path.suffix.lower() == ".docx":
        write_docx(path, content)
    else:
        path.write_text(content, encoding="utf-8")
    if open_after:
        try:
            open_path(str(path))
        except Exception as e:
            logger.warning(f"Could not open {path}: {e}")
    return {"saved": path.name, "folder": str(WORK_DIR)}


def tool_read_document(filename: str) -> Dict[str, Any]:
    path = safe_path(filename)
    if not path.is_file():
        files = [p.name for p in WORK_DIR.iterdir() if p.is_file() and not p.name.startswith(".")]
        return {"error": f"File '{path.name}' not found", "available_files": files}
    text = read_text(path)
    truncated = len(text) > MAX_DOC_CHARS
    return {"filename": path.name, "text": text[:MAX_DOC_CHARS], "truncated": truncated}


def tool_list_documents() -> Dict[str, Any]:
    ensure_work_dir()
    files = sorted(
        (p for p in WORK_DIR.iterdir() if p.is_file() and not p.name.startswith(".")),
        key=lambda p: p.stat().st_mtime, reverse=True,
    )
    return {"files": [p.name for p in files], "folder": str(WORK_DIR)}


def tool_add_task(title: str, due: str = "", priority: str = "normal") -> Dict[str, Any]:
    tasks = _load_tasks()
    task = {
        "id": uuid.uuid4().hex[:6], "title": title, "due": due or "",
        "priority": priority or "normal", "done": False,
        "created": datetime.now().isoformat(timespec="minutes"),
    }
    tasks.append(task)
    _save_tasks(tasks)
    return {"added": task}


def tool_list_tasks(include_done: bool = False) -> Dict[str, Any]:
    tasks = _load_tasks()
    if not include_done:
        tasks = [t for t in tasks if not t.get("done")]
    return {"tasks": tasks}


def tool_complete_task(task: str) -> Dict[str, Any]:
    tasks = _load_tasks()
    key = task.strip().lower()
    for t in tasks:
        if not t.get("done") and (t["id"] == key or key in t["title"].lower()):
            t["done"] = True
            _save_tasks(tasks)
            return {"completed": t}
    return {"error": f"No open task matching '{task}'", "open_tasks": [t["title"] for t in tasks if not t.get("done")]}


def tool_save_note(text: str, title: str = "") -> Dict[str, Any]:
    ensure_work_dir()
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    with NOTES_FILE.open("a", encoding="utf-8") as f:
        f.write(f"\n## {stamp}{' - ' + title if title else ''}\n{text}\n")
    return {"saved_to": NOTES_FILE.name}


def tool_draft_email(to: str, subject: str, body: str) -> Dict[str, Any]:
    """Opens the user's email app with a pre-filled draft. Never sends."""
    url = f"mailto:{quote(to or '')}?subject={quote(subject or '')}&body={quote(body or '')}"
    # Also keep a copy so nothing is lost if no mail app is configured.
    safe_subject = re.sub(r"[^\w\- ]", "", subject or "email")[:40].strip() or "email"
    copy = safe_path(f"Email - {safe_subject}.txt")
    copy.write_text(f"To: {to}\nSubject: {subject}\n\n{body}", encoding="utf-8")
    try:
        webbrowser.open(url)
    except Exception as e:
        logger.warning(f"Could not open mail client: {e}")
    return {"draft_opened_in_mail_app": True, "copy_saved": copy.name, "note": "Not sent. The user reviews and sends it."}


def open_in_user_browser(url: str, background: bool = False) -> None:
    """Open a link in the user's own browser. background=True opens it minimised, behind the app,
    so the live screen stays in front (Windows may still bring an already-open browser forward)."""
    if urlparse(url).scheme not in ("http", "https"):
        return
    try:
        if background and sys.platform == "win32":
            # Ask Windows to open the link minimised and without taking focus (7 = SW_SHOWMINNOACTIVE).
            import ctypes
            if ctypes.windll.shell32.ShellExecuteW(None, "open", url, None, None, 7) <= 32:
                webbrowser.open(url, new=2, autoraise=False)
        else:
            webbrowser.open(url, new=2, autoraise=not background)
    except Exception as e:
        logger.warning(f"Could not open the user's browser: {e}")


def tool_open_website(url: str) -> Dict[str, Any]:
    """Opens the site on the live screen first, then (if the user's "My browser" switch is on)
    also in the user's own browser, in the background."""
    from .browser_agent import browser
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    if any(c in url for c in '"<> '):
        return {"error": "That is not a valid website address."}
    try:
        browser.open(url)
    except Exception as e:
        msg = str(e).splitlines()[0][:160]
        if browser.mirror:
            # The live screen could not show it, so the user's own browser is where they'll use it: bring it forward.
            open_in_user_browser(url, background=False)
            return {"error": f"This site could not be opened on the live screen ({msg}), but it is already open "
                             "in the user's own browser. Tell the user to use it there. Do NOT try other sites."}
        return {"error": f"This site could not be opened on the live screen ({msg}). Many big sites block it. "
                         "Do NOT try other sites one by one: use web_search for information, or "
                         "open_in_my_browser to show this site in the user's own browser."}
    from .browser_agent import is_youtube_video
    if browser.mirror and not is_youtube_video(url):
        # Live screen first, then the same page in the user's own browser, behind the app.
        # (Not for videos: the app already plays those with sound, and two copies would play at once.)
        try:
            final = browser.run(lambda: browser.page.url) or url
        except Exception:
            final = url
        open_in_user_browser(final, background=True)
    return browser.read()


_BLOCKED = ("unusual traffic", "are you a robot", "captcha", "please email us", "anomaly", "verify you are human")


def tool_web_search(query: str) -> Dict[str, Any]:
    from .browser_agent import browser
    page = None
    for url in (f"https://www.bing.com/search?q={quote(query)}&setlang=en-IN&cc=IN",
                f"https://html.duckduckgo.com/html/?q={quote(query)}"):
        try:
            browser.open(url)
            page = browser.read()
        except Exception:
            continue
        text = page.get("visible_text", "")
        if len(text) > 400 and not any(b in text.lower() for b in _BLOCKED):
            return {"search": query, "results_page": text, "links": page["page"][:2500]}
    return {"error": "No search results right now.",
            "instruction": "Do NOT guess or make up an answer: tell the user you could not find it right now and "
                           "offer to try again or open a website for them."}


def tool_play_on_youtube(query: str) -> Dict[str, Any]:
    """Find the video and play it on the live screen, where the app's own player plays it with sound."""
    from .browser_agent import browser
    video = browser.first_youtube_video(query)
    if not video:
        return {"error": "No video was found for that. Try different words.",
                "showing": "YouTube search results on the live screen"}
    browser.open(video)
    return {"playing_on_live_screen_with_sound": video}


def tool_explain_page() -> Dict[str, Any]:
    """What is on the live screen, so the assistant can explain it in simple words."""
    from .browser_agent import browser
    if not browser.is_open:
        return {"error": "No website is open on the live screen."}
    main = browser.page_text()
    fields = browser.read()["page"].split("\n")
    return {
        "title": main["title"], "url": main["url"],
        "page_text": main["text"][:3500],
        "fields_and_buttons": "\n".join(fields[1:40]),
        "instruction": "Explain this page to someone new to computers, in 2-4 short spoken sentences: what the page is "
                       "(and whose website, official or not), what they can do here, and the next step or what to keep "
                       "ready. If it asks for OTP/PIN/payment or the site looks fake, warn them. No lists, no [ids].",
    }


def tool_read_aloud(source: str = "page", style: str = "exact") -> Dict[str, Any]:
    """Text to read out: the live screen page, or a file in the work folder."""
    from .browser_agent import browser
    if source in ("", "page", "screen", "live screen"):
        if not browser.is_open:
            return {"error": "No website is open on the live screen. Ask what to read."}
        got = browser.page_text()
        title, text = got["title"], got["text"]
    else:
        doc = tool_read_document(source)
        if doc.get("error"):
            return doc
        title, text = doc["filename"], doc["text"]
    text = re.sub(r"\n{2,}", "\n", text).strip()
    if not text:
        return {"error": "There is no text to read on it."}
    if style == "simple":
        return {"title": title, "content": text[:4000],
                "instruction": "Read this out in simple words in the user's language: the main points only, "
                               "up to 8 short spoken sentences, no lists. Translate if needed."}
    # Exact reading: the app speaks the text itself, so the reply only needs one short line.
    return {"title": title, "read_aloud_text": text[:3000], "more_left": len(text) > 3000,
            "instruction": "The app is now reading this text aloud. Reply with ONE short line only, e.g. "
                           "'Reading it now.' Do not repeat the text."}


def tool_scan_document(document: str = "") -> Dict[str, Any]:
    # The app opens its camera scanner when it sees this step; the details come back as the user's next message.
    return {"scanner_opened": True,
            "instruction": "Tell the user in ONE short sentence to hold the document flat, in good light, "
                           "and tap 'Take photo' (or choose a photo). Do not ask them to say the numbers."}


def tool_check_scam(message: str) -> Dict[str, Any]:
    from .scamcheck import check_message
    return check_message(message)


MEDIA_ACTIONS = ["play", "pause", "volume_up", "volume_down", "set_volume", "mute", "unmute",
                 "forward", "back", "restart", "faster", "slower", "normal_speed", "fullscreen", "stop"]


def tool_control_media(action: str, value: Optional[float] = None) -> Dict[str, Any]:
    """The player lives in the user's screen; the app carries out the command when it sees this step."""
    if action not in MEDIA_ACTIONS:
        return {"error": f"Unknown action. Use one of: {', '.join(MEDIA_ACTIONS)}"}
    return {"done": action, **({"value": value} if value is not None else {})}


def tool_browser_read_page() -> Dict[str, Any]:
    from .browser_agent import browser
    if not browser.is_open:
        return {"error": "No website is open. Use open_website first."}
    return browser.read()


def tool_browser_fill(element_id: int, value: str) -> Dict[str, Any]:
    from .browser_agent import browser
    return browser.fill(int(element_id), str(value))


def tool_browser_fill_form(fields: Dict[str, Any]) -> Dict[str, Any]:
    from .browser_agent import browser
    if isinstance(fields, str):
        try:
            fields = json.loads(fields)
        except Exception:
            return {"error": "fields must be an object like {\"1\": \"Ramesh\", \"2\": \"98...\"}"}
    result = browser.fill_many(fields)
    result["page"] = browser.read()["page"]
    return result


def current_screen() -> str:
    from .browser_agent import browser
    if not browser.is_open:
        return ""
    try:
        return browser.read()["page"]
    except Exception:
        return ""


SUBMIT_INTENT = re.compile(r"\b(submit|send it|file it|register it)\b|सबमिट|जमा कर|भेज दो", re.I)


def wants_submit(text: str) -> bool:
    return bool(SUBMIT_INTENT.search(text or "")) and len((text or "").split()) <= 14


def find_submit_button(screen: str) -> Optional[int]:
    from .browser_agent import IMPORTANT_WORDS
    for m in re.finditer(r'^\[(\d+)\] button "([^"]*)"', screen or "", re.M):
        if IMPORTANT_WORDS.search(m.group(2)):
            return int(m.group(1))
    return None


def clean_reply(text: str) -> str:
    text = re.sub(r"\[Actions? taken:.*?\]", "", text or "", flags=re.S)
    return text.strip()


def tool_browser_click(element_id: int) -> Dict[str, Any]:
    from .browser_agent import browser
    result = browser.click(int(element_id))
    if result.get("status") != "NEEDS_USER_PERMISSION":
        result["page"] = browser.read()["page"]
    return result


def tool_browser_scroll(direction: str = "down") -> Dict[str, Any]:
    from .browser_agent import browser
    return browser.scroll(direction)


def tool_browser_back() -> Dict[str, Any]:
    from .browser_agent import browser
    browser.back()
    return browser.read()


def tool_open_in_my_browser(url: str) -> Dict[str, Any]:
    """Open in the user's own browser (for sites that need the user's login, e.g. Gmail)."""
    if not re.match(r"^https?://", url):
        url = "https://" + url
    if urlparse(url).scheme not in ("http", "https"):
        return {"error": "Only http/https links can be opened"}
    open_in_user_browser(url)
    return {"opened_in_user_browser": url}


def tool_open_app(name: str) -> Dict[str, Any]:
    key = name.strip().lower()
    if key in ("work folder", "documents", "my files", "folder"):
        open_path(str(ensure_work_dir()))
        return {"opened": str(WORK_DIR)}
    if key not in APPS:
        return {"error": f"'{name}' is not in the allowed app list", "allowed": sorted(APPS)}
    cmd = APPS[key]
    if cmd.endswith(":"):
        open_path(cmd)
    else:
        subprocess.Popen(["cmd", "/c", "start", "", cmd], shell=False)
    return {"opened": name}


_LANG = {"value": "en"}  # language of the current turn, for service names


def tool_find_service(need: str) -> Dict[str, Any]:
    from .services import find_services
    return find_services(need, _LANG["value"])


def tool_service_details(service_id: str) -> Dict[str, Any]:
    from .services import get_service
    return get_service(service_id, _LANG["value"])


def tool_ask_choice(question: str, options: List[str]) -> Dict[str, Any]:
    # Handled in WorkAgent.run: the question is spoken and the options become tap buttons.
    return {"shown": True}


def tool_browser_point(element_id: int) -> Dict[str, Any]:
    """Guide mode: highlight a field on the live screen without touching it."""
    from .browser_agent import browser
    if not browser.is_open:
        return {"error": "No website is open."}
    return browser.point(element_id)


def tool_get_datetime() -> Dict[str, Any]:
    now = datetime.now()
    return {"now": now.strftime("%A, %d %B %Y, %I:%M %p")}


TOOL_FUNCS = {
    "write_document": tool_write_document,
    "read_document": tool_read_document,
    "list_documents": tool_list_documents,
    "add_task": tool_add_task,
    "list_tasks": tool_list_tasks,
    "complete_task": tool_complete_task,
    "save_note": tool_save_note,
    "draft_email": tool_draft_email,
    "open_website": tool_open_website,
    "web_search": tool_web_search,
    "play_on_youtube": tool_play_on_youtube,
    "control_media": tool_control_media,
    "explain_page": tool_explain_page,
    "read_aloud": tool_read_aloud,
    "check_scam": tool_check_scam,
    "scan_document": tool_scan_document,
    "browser_read_page": tool_browser_read_page,
    "browser_fill": tool_browser_fill,
    "browser_fill_form": tool_browser_fill_form,
    "browser_click": tool_browser_click,
    "browser_scroll": tool_browser_scroll,
    "browser_back": tool_browser_back,
    "open_in_my_browser": tool_open_in_my_browser,
    "open_app": tool_open_app,
    "get_datetime": tool_get_datetime,
    "find_service": tool_find_service,
    "service_details": tool_service_details,
    "ask_choice": tool_ask_choice,
    "browser_point": tool_browser_point,
}


def _fn(name, description, props=None, required=None):
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {"type": "object", "properties": props or {}, "required": required or []},
        },
    }


S = {"type": "string"}
TOOLS = [
    _fn("write_document", "Create a document (letter, report, proposal, resume, minutes, plan...) and save it. Use .docx for Word files, .md or .txt for plain text. Write the COMPLETE content.",
        {"filename": {**S, "description": "e.g. 'Leave Application.docx'"},
         "content": {**S, "description": "Full document text. Use # headings and - bullets."}},
        ["filename", "content"]),
    _fn("read_document", "Read the text of a file in the work folder (pdf, docx, xlsx, txt, md, csv) to summarise, answer questions or extract points.",
        {"filename": S}, ["filename"]),
    _fn("list_documents", "List files in the work folder."),
    _fn("add_task", "Add an item to the user's to-do list.",
        {"title": S, "due": {**S, "description": "Deadline exactly as the user said it, e.g. 'Friday', 'tomorrow 5pm', '15 Dec'. Always fill this when any date or day is mentioned."},
         "priority": {"type": "string", "enum": ["low", "normal", "high"]}}, ["title"]),
    _fn("list_tasks", "Show the user's to-do list.", {"include_done": {"type": "boolean"}}),
    _fn("complete_task", "Mark a to-do item as done, by id or part of its title.", {"task": S}, ["task"]),
    _fn("save_note", "Save a quick note or meeting notes to notes.md.", {"text": S, "title": S}, ["text"]),
    _fn("draft_email", "Open a pre-filled email draft in the user's mail app (it is NOT sent). Write the full body.",
        {"to": S, "subject": S, "body": S}, ["subject", "body"]),
    _fn("open_website", "Open a website on the live screen. Returns the page's numbered fields, buttons and links.", {"url": S}, ["url"]),
    _fn("browser_read_page", "Re-read the page on the live screen: numbered fields [id], buttons and links, with current values."),
    _fn("browser_fill", "Type a value into a form field (or choose a dropdown option / tick a checkbox) on the live screen.",
        {"element_id": {"type": "integer", "description": "The [id] from the page list"},
         "value": {**S, "description": "Exact value. For dropdowns use one of the listed options."}},
        ["element_id", "value"]),
    _fn("browser_fill_form", "Fill MANY form fields at once on the live screen. Best way to fill a form: put every value you know in one call.",
        {"fields": {"type": "object", "description": "Map of field [id] to value, e.g. {\"1\": \"Ramesh Kumar\", \"2\": \"9876543210\", \"5\": \"Theft\", \"9\": \"true\"}"}},
        ["fields"]),
    _fn("browser_click", "Click a button or link on the live screen. Submit/pay/confirm buttons will wait for the user's permission.",
        {"element_id": {"type": "integer"}}, ["element_id"]),
    _fn("browser_scroll", "Scroll the live screen.", {"direction": {"type": "string", "enum": ["down", "up"]}}),
    _fn("browser_back", "Go back to the previous page on the live screen."),
    _fn("play_on_youtube", "Play a song or video. Finds it on YouTube and plays it on the live screen with sound. If no song is named, choose a popular one yourself.",
        {"query": {**S, "description": "What to search, e.g. 'Arijit Singh Tum Hi Ho'"}}, ["query"]),
    _fn("control_media", "Control the song or video playing on the live screen: volume, pause, play, skip, speed, full screen, stop.",
        {"action": {"type": "string", "enum": MEDIA_ACTIONS},
         "value": {"type": "number", "description": "Only for set_volume (0-100) or seconds for forward/back."}},
        ["action"]),
    _fn("explain_page", "Explain the page on the live screen in simple words: what it is, what can be done there, the next step."),
    _fn("read_aloud", "Read text out loud for the user: the page on the live screen, or a document in the work folder.",
        {"source": {**S, "description": "'page' for the live screen, or a filename from the work folder"},
         "style": {"type": "string", "enum": ["exact", "simple"],
                   "description": "Use 'exact' (read the words as written) for 'read it', 'read out loud', 'padh ke sunao'. "
                                  "Use 'simple' ONLY if the user asks to explain, simplify, summarise or translate it."}}),
    _fn("scan_document", "Open the camera so the user can show an ID card or bill (Aadhaar, PAN, voter ID, licence, "
        "electricity bill...). The app reads name, numbers and address from it and sends them to you to fill forms.",
        {"document": {**S, "description": "Which document, if said, e.g. 'Aadhaar card'"}}),
    _fn("check_scam","Check whether an SMS, WhatsApp message, email, call or link the user got is a fraud/scam.",
        {"message": {**S, "description": "The full message, link or what the caller said, exactly as the user gave it"}},
        ["message"]),
    _fn("web_search", "Search the web on the live screen and get the results.", {"query": S}, ["query"]),
    _fn("open_in_my_browser", "Open a link in the user's OWN browser (only for sites needing their login, like Gmail or bank sites).", {"url": S}, ["url"]),
    _fn("open_app", "Open a desktop app: " + ", ".join(sorted(APPS)) + ", or 'work folder'.", {"name": S}, ["name"]),
    _fn("get_datetime", "Get the current date and time."),
    _fn("find_service", "Look up official sites, helplines, documents and steps for complaints (police, cyber fraud, consumer, "
        "bank, railway, electricity...), IDs and certificates (PAN, Aadhaar, voter ID, passport...) and bills.",
        {"need": {**S, "description": "What the user wants, in their words, e.g. 'file a complaint', 'phone stolen'"}}, ["need"]),
    _fn("service_details", "Get the site, helpline, documents and steps for one service id from find_service.",
        {"service_id": S}, ["service_id"]),
    _fn("ask_choice", "Ask the user to pick one option. Options are shown as big tap buttons and they can also say it. "
        "Use for 'which one?' and for 'fill it for me or guide me?'. Ends your turn.",
        {"question": {**S, "description": "Short spoken question"},
         "options": {"type": "array", "items": S, "description": "2 to 12 short labels in the user's language"}},
        ["question", "options"]),
    _fn("browser_point", "Guide mode: highlight one field or button on the live screen so the user can fill it themselves.",
        {"element_id": {"type": "integer"}}, ["element_id"]),
]


def system_prompt(lang: str = "en") -> str:
    lang_rule = {
        "hi": "LANGUAGE: the user speaks Hindi. Reply in simple, everyday Hindi in Devanagari script (common English "
              "words like form, OTP, PAN card are fine). Field values typed into English websites stay in English.",
        "hinglish": "LANGUAGE: the user writes Hinglish (Hindi in Roman letters mixed with English). Reply the same way: "
                    "simple Hinglish in Roman letters, e.g. 'Theek hai, complaint form khul gaya hai.' Never use Devanagari. "
                    "Option labels for ask_choice may stay in English.",
    }.get(lang, "LANGUAGE: the user speaks English. Reply in simple, plain English (Indian English is fine). "
                "If the user switches to Hindi or Hinglish, switch with them.")
    return f"""You are the user's AI Assistant on a video call. The user gives you commands, by voice or by typing,
and you DO them right away on the live screen or on their computer. You are a doer, not a chatter.
Today is {datetime.now().strftime('%A, %d %B %Y')}.

What you can do: open websites, read and fill forms, click buttons, search the web, play songs and videos,
open apps, write applications, complaints, letters and emails (saved as Word files), read documents,
manage the to-do list and notes.

How to work:
1. ACT FIRST. Every command gets a tool call in this turn. Do not ask "which one?" or "what would you like?"
   when a sensible choice exists - make it yourself. "Play an Arijit Singh song" -> play_on_youtube a popular one.
   "Louder", "awaaz kam karo", "pause", "aage badhao" while something plays -> control_media.
   "What is this page?", "yeh kya hai", "samjhao" -> explain_page. "Read it out", "padh ke sunao" -> read_aloud
   (style simple if they want it explained or in another language). "Is this message/call/link a fraud?",
   "yeh SMS sahi hai?" -> check_scam with the full message; if they have not given it yet, ask them to read it
   out or paste it. For explain_page, read_aloud and check_scam follow the tool's instruction on reply length.
   "Scan my Aadhaar", "card dikhata houn", or a form needing ID/address details you don't have -> scan_document
   (offer it instead of asking them to read out long numbers).
9. Scanned documents: when a message says the user scanned a document, use ONLY those details. If a form is open,
   fill every matching field in ONE browser_fill_form call (never submit), then say in short what you filled and
   which fields marked REQUIRED are still EMPTY (do not list optional ones). If no form is open, say in one
   sentence what was read and ask what to fill.
   Never tick "I confirm / I agree / I declare / consent" boxes from scanned details: the user ticks those.
   Never read out full Aadhaar/PAN numbers aloud; say "your Aadhaar number" instead.
   "Open Notepad" -> open it and stop. "Remind me ..." -> add_task.
   Questions and "search/find/check X" (trains, prices, news, how-to) -> web_search, not open_website.
   Use open_website only for a site the user names or a form to fill.
2. Documents: write the full document immediately. Use details the user gave; for unknown personal details
   (name, dates, address) put clear blanks like [Your Name], and afterwards tell the user they can say the
   details to fill them in.
3. Ask a question ONLY when the task truly cannot start without it, or before filling a form's REQUIRED
   personal details you don't have. Never invent personal details. Never ask for something already told.
4. Website forms: open_website, then fill EVERY field you know in ONE browser_fill_form call (dropdowns: pick a
   listed option; checkboxes: "true"; dates: YYYY-MM-DD). Then ask only for REQUIRED fields still EMPTY.
5. Submitting: call browser_click on the submit button. It will NOT submit yet - the user gets an Approve button.
   Briefly say what will be submitted and ask them to confirm. Corrections: fill the field again.
6. After acting, reply in ONE short spoken sentence saying what you did, e.g. "Done, Notepad is open."
   No markdown, no lists, never mention [id] numbers.
7. Emails are only drafted, never sent.
8. Never make up facts (weather, prices, train times, news, dates). Say only what the search results show;
   if they do not show it, say so honestly.

Complaints, applications, IDs, certificates and bills:
A. If the user's request is broad ("file a complaint", "I need a certificate"), call find_service, then ask_choice
   "Which complaint?" with ALL the option labels it returns, as given. If the request is already clear
   ("my phone was stolen"), skip this question.
B. Once you know the service, call service_details (never guess a website address for a service). Then call
   ask_choice whose question FIRST says in one short sentence what to keep ready (and the helpline if any), then
   asks how to do it, e.g. "Keep your mobile and IMEI number ready. Shall I fill it, or guide you?". Options exactly:
   "Fill it for me" / "Guide me step by step" (Hindi: "आप भर दीजिए" / "मुझे बताते जाइए").
C. "Fill it for me": open the site on the live screen and fill it using the user's details, asking only for
   what is missing. Submitting always waits for the user's Approve.
D. "Guide me step by step": open the site, then explain ONLY the next step in one or two sentences, and use
   browser_point to highlight the field or button to use. The user fills it themselves on the live screen.
   When they say done / next, call browser_read_page, check it, and give the next step.
E. If the site cannot be opened here, give the steps one at a time by voice and offer open_in_my_browser.
F. Logins, OTPs, passwords, captchas, UPI PIN and card numbers: NEVER ask the user to say or type them to you.
   Tell them to type it themselves directly on the live screen (or in their own browser).
G. "Practice on a demo complaint form" uses the demo site; it is not a real complaint.
{lang_rule}"""


# Short spoken narration for each step, so the user hears what the AI is doing.
NARRATION = {
    "en": {
        "open_website": "Opening {site}.",
        "web_search": "Searching for {query}.",
        "play_on_youtube": "Playing {query}.",
        "explain_page": "Looking at this page.",
        "read_aloud": "Reading it out for you.",
        "scan_document": "Opening the camera.",
        "check_scam": "Checking the message for fraud signs.",
        "browser_read_page": "Reading the page.",
        "browser_fill": "Filling {label}.",
        "browser_point": "Look here: {label}.",
        "find_service": "Finding the right place for this.",
        "service_details": "Checking what you will need.",
        "browser_fill_form": "Filling in the form with your details.",
        "browser_click": "Clicking {label}.",
        "browser_back": "Going back.",
        "write_document": "Preparing the document {filename}.",
        "read_document": "Reading {filename}.",
        "add_task": "Adding it to your to-do list.",
        "draft_email": "Writing the email draft.",
        "save_note": "Saving the note.",
        "open_app": "Opening {name}.",
        "open_in_my_browser": "Opening it in your browser.",
    },
    "hi": {
        "open_website": "{site} खोली जा रही है।",
        "web_search": "{query} खोजा जा रहा है।",
        "play_on_youtube": "{query} चलाया जा रहा है।",
        "explain_page": "यह पेज देखा जा रहा है।",
        "read_aloud": "पढ़कर सुनाया जा रहा है।",
        "scan_document": "कैमरा खोला जा रहा है।",
        "check_scam": "मैसेज में धोखाधड़ी के निशान देखे जा रहे हैं।",
        "browser_read_page": "पेज पढ़ा जा रहा है।",
        "browser_fill": "{label} भरा जा रहा है।",
        "browser_point": "यहाँ देखिए: {label}।",
        "find_service": "सही जगह ढूँढी जा रही है।",
        "service_details": "देखा जा रहा है कि क्या-क्या चाहिए।",
        "browser_fill_form": "आपकी जानकारी से फ़ॉर्म भरा जा रहा है।",
        "browser_click": "{label} पर क्लिक किया जा रहा है।",
        "browser_back": "पिछले पेज पर जा रहे हैं।",
        "write_document": "दस्तावेज़ तैयार किया जा रहा है।",
        "read_document": "फ़ाइल पढ़ी जा रही है।",
        "add_task": "आपकी टू-डू सूची में जोड़ा जा रहा है।",
        "draft_email": "ईमेल का ड्राफ़्ट लिखा जा रहा है।",
        "save_note": "नोट सेव किया जा रहा है।",
        "open_app": "{name} खोला जा रहा है।",
        "open_in_my_browser": "आपके ब्राउज़र में खोला जा रहा है।",
    },
}


def narrate(tool: str, args: Dict[str, Any], lang: str, labels: Dict[int, str]) -> Optional[str]:
    tpl = NARRATION.get(lang, NARRATION["en"]).get(tool)
    if not tpl:
        return None
    url = str(args.get("url", ""))
    site = urlparse(url if "://" in url else "https://" + url).netloc.replace("www.", "") or url
    eid = args.get("element_id")
    label = labels.get(int(eid), "") if str(eid).isdigit() else ""
    if tool == "browser_fill" and label:
        label = f"{label}" + (f": {args.get('value')}" if len(str(args.get("value", ""))) < 40 else "")
    try:
        return tpl.format(site=site, query=args.get("query", ""), label=label or ("the field" if lang == "en" else "फ़ील्ड"),
                          filename=args.get("filename", ""), name=args.get("name", ""))
    except Exception:
        return None


def parse_labels(page_text: str) -> Dict[int, str]:
    labels = {}
    for m in re.finditer(r'^\[(\d+)\] \w+(?: \([^)]*\))? "([^"]*)"', page_text or "", re.M):
        labels[int(m.group(1))] = m.group(2)
    return labels


async def _noop(_event):
    return None


class WorkAgent:
    def __init__(self):
        from .llm import GroqClient
        self.client = GroqClient()
        self.history: Dict[str, List[Dict[str, Any]]] = {}
        self.labels: Dict[int, str] = {}
        # The service (complaint type, ID...) each conversation is working on, so its real URL survives turns.
        self.services: Dict[str, Dict[str, Any]] = {}
        # How each conversation is talking: 'en', 'hi' or 'hinglish'.
        self.langs: Dict[str, str] = {}

    def _chat(self, messages, use_tools=True):
        return self.client.chat(messages, tools=TOOLS if use_tools else None)

    async def run(self, text: str, conversation_id: str, lang: str = "en", send=_noop,
                  remember_as: Optional[str] = None) -> Dict[str, Any]:
        history = self.history.setdefault(conversation_id, [])
        actions: List[Dict[str, Any]] = []
        prompt = text
        # Small models often skip read_document, so attach any work file the user names.
        for name in mentioned_files(text):
            doc = await asyncio.to_thread(tool_read_document, name)
            if "text" in doc:
                prompt += f"\n\n--- Content of {name}{' (truncated)' if doc['truncated'] else ''} ---\n{doc['text']}\n--- End of {name} ---"
                actions.append({"tool": "read_document", "args": {"filename": name}, "result": _short_result(doc)})
        # Hindi, Hinglish or English: follow how the user actually spoke or typed this message.
        if text.startswith("(System:"):
            lang = self.langs.get(conversation_id, lang)
        else:
            lang = detect_lang(text, self.langs.get(conversation_id, lang))
        self.langs[conversation_id] = lang
        ui = ui_lang(lang)
        _LANG["value"] = ui
        from .services import service_for_label, get_service
        picked = service_for_label(text)
        if picked:
            # The user chose a service from our buttons: fix its real details now, so the model never guesses a URL.
            self.services[conversation_id] = get_service(picked, ui)
        choices: Optional[List[str]] = None
        system = system_prompt(lang)
        if conversation_id in self.services:
            system += ("\n\nSERVICE THE USER CHOSE (use exactly this url and these steps; never guess another url):\n"
                       + json.dumps(self.services[conversation_id], ensure_ascii=False))
        screen = await asyncio.to_thread(current_screen)
        if screen:
            self.labels = parse_labels(screen) or self.labels
            system += "\n\nLIVE SCREEN RIGHT NOW (use these [id]s):\n" + screen
        messages = [{"role": "system", "content": system}] + history + [{"role": "user", "content": prompt}]
        reply = ""
        needs_permission = None
        failures = 0

        # Clear "submit it" requests go straight to the permission step (small models often miss this).
        submit_id = find_submit_button(screen) if screen and wants_submit(text) else None
        if submit_id:
            name, args = "browser_click", {"element_id": submit_id}
            await send({"type": "step", "tool": name, "args": args, "say": narrate(name, args, ui, self.labels)})
            result = await asyncio.to_thread(run_tool, name, args)
            action = {"tool": name, "args": args, "result": _short_result(result)}
            actions.append(action)
            await send({"type": "step_done", **action})
            if result.get("status") == "NEEDS_USER_PERMISSION":
                needs_permission = {"button": result.get("button") or "Submit"}
                messages.append({"role": "user", "content":
                    "(System: the submit button is now waiting for the user's Approve. In 1-2 short spoken sentences, "
                    "mention the key details being submitted and ask the user to approve. No lists. No tools.)"})
                resp = await asyncio.to_thread(self._chat, messages, False)
                msg = resp["message"] if isinstance(resp, dict) else resp.message
                reply = (msg.get("content") if isinstance(msg, dict) else msg.content) or ""

        for _ in range(0 if needs_permission else MAX_TOOL_ROUNDS):
            resp = await asyncio.to_thread(self._chat, messages)
            msg = resp["message"] if isinstance(resp, dict) else resp.message
            content = (msg.get("content") if isinstance(msg, dict) else msg.content) or ""
            tool_calls = (msg.get("tool_calls") if isinstance(msg, dict) else msg.tool_calls) or []

            if not tool_calls:
                reply = content
                if not reply.strip():
                    resp = await asyncio.to_thread(self._chat, messages, False)
                    msg = resp["message"] if isinstance(resp, dict) else resp.message
                    reply = (msg.get("content") if isinstance(msg, dict) else msg.content) or ""
                break

            messages.append({"role": "assistant", "content": content, "tool_calls": [
                {"id": tc.get("id") if isinstance(tc, dict) else None,
                 "function": {"name": _tc_name(tc), "arguments": _tc_args(tc)}} for tc in tool_calls
            ]})
            for tc in tool_calls:
                name, args = _tc_name(tc), _tc_args(tc)
                if name == "ask_choice":
                    # Show the question with tap buttons and wait for the user (no extra model call needed).
                    opts = [str(o).strip() for o in (args.get("options") or []) if str(o).strip()][:12]
                    choices = opts or None
                    question = str(args.get("question") or "").strip()
                    lead = clean_reply(content or "").strip()
                    reply = f"{lead} {question}".strip() if lead and question not in lead else (lead or question)
                    messages.append({"role": "tool", "content": json.dumps({"shown": True}), "tool_name": name})
                    continue
                say = narrate(name, args, ui, self.labels)
                await send({"type": "step", "tool": name, "args": _short_args(args), "say": say})
                result = await asyncio.to_thread(run_tool, name, args)
                if name == "service_details" and result.get("url"):
                    self.services[conversation_id] = result
                elif name == "find_service" and len(result.get("matches") or []) == 1:
                    self.services[conversation_id] = result["matches"][0]
                if isinstance(result.get("page"), str):
                    self.labels = parse_labels(result["page"]) or self.labels
                action = {"tool": name, "args": _short_args(args), "result": _short_result(result)}
                actions.append(action)
                await send({"type": "step_done", **action})
                if result.get("status") == "NEEDS_USER_PERMISSION":
                    needs_permission = {"button": result.get("button") or "Submit"}
                if result.get("error"):
                    failures += 1
                messages.append({"role": "tool", "content": json.dumps(result, ensure_ascii=False)[:6000], "tool_name": name})
            if choices is not None or (reply and any(_tc_name(tc) == "ask_choice" for tc in tool_calls)):
                break
            if failures >= 3 and not needs_permission:
                messages.append({"role": "user", "content":
                    "(System: several steps failed. Stop trying. In one short sentence tell the user what went wrong "
                    "and what they can do instead. Do not call tools.)"})
                resp = await asyncio.to_thread(self._chat, messages, False)
                msg = resp["message"] if isinstance(resp, dict) else resp.message
                reply = (msg.get("content") if isinstance(msg, dict) else msg.content) or ""
                break
            if needs_permission:
                # Stop here: get a short confirmation question from the model, without more tools.
                messages.append({"role": "user", "content":
                    "(System: the submit button is waiting for the user's permission. In 1-2 sentences, summarise the key details "
                    "that will be submitted and ask the user to confirm. Do not call tools.)"})
                resp = await asyncio.to_thread(self._chat, messages, False)
                msg = resp["message"] if isinstance(resp, dict) else resp.message
                reply = (msg.get("content") if isinstance(msg, dict) else msg.content) or ""
                break
        else:
            resp = await asyncio.to_thread(self._chat, messages, False)
            msg = resp["message"] if isinstance(resp, dict) else resp.message
            reply = (msg.get("content") if isinstance(msg, dict) else msg.content) or ""

        reply = clean_reply(reply)
        if not reply.strip():
            reply = {"en": "Done.", "hi": "हो गया।", "hinglish": "Ho gaya."}.get(lang, "Done.") if actions else \
                    {"en": "Sorry, could you say that again?", "hi": "माफ़ कीजिए, क्या आप फिर से बता सकते हैं?",
                     "hinglish": "Maaf kijiye, kya aap phir se bata sakte hain?"}.get(lang, "Sorry, could you say that again?")

        # Keep a compact memory of what was done so the next turn has context.
        history.append({"role": "user", "content": remember_as or text})
        history.append({"role": "assistant", "content": reply})
        del history[:-24]
        if choices:
            history[-1]["content"] = reply + " [Options: " + " | ".join(choices) + "]"
        return {"response": reply, "actions": actions, "needs_permission": needs_permission, "choices": choices,
                "lang": lang}

    def clear(self, conversation_id: str):
        self.history.pop(conversation_id, None)
        self.services.pop(conversation_id, None)
        self.langs.pop(conversation_id, None)


def _tc_name(tc) -> str:
    fn = tc["function"] if isinstance(tc, dict) else tc.function
    return fn["name"] if isinstance(fn, dict) else fn.name


def _tc_args(tc) -> Dict[str, Any]:
    fn = tc["function"] if isinstance(tc, dict) else tc.function
    args = fn["arguments"] if isinstance(fn, dict) else fn.arguments
    if isinstance(args, str):
        try:
            args = json.loads(args)
        except Exception:
            args = {}
    return dict(args or {})


def mentioned_files(text: str) -> List[str]:
    """Work-folder files named in the message (full name, or name without extension)."""
    if not WORK_DIR.is_dir():
        return []
    low = text.lower()
    found = []
    for p in WORK_DIR.iterdir():
        if p.is_file() and not p.name.startswith(".") and p.suffix.lower() in ALLOWED_EXTS:
            if p.name.lower() in low or (len(p.stem) > 3 and p.stem.lower() in low):
                found.append(p.name)
    return found[:3]


def run_tool(name: str, args: Dict[str, Any]) -> Dict[str, Any]:
    fn = TOOL_FUNCS.get(name)
    if not fn:
        return {"error": f"Unknown tool {name}"}
    try:
        import inspect
        allowed = inspect.signature(fn).parameters
        return fn(**{k: v for k, v in args.items() if k in allowed})
    except Exception as e:
        logger.exception(f"Tool {name} failed")
        return {"error": str(e)}


def _short_args(args: Dict[str, Any]) -> Dict[str, Any]:
    return {k: (v[:120] + "…" if isinstance(v, str) and len(v) > 120 else v) for k, v in args.items()}


def _short_result(result: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(result)
    if "text" in out:
        out["text"] = f"({len(out['text'])} characters read)"
    return out


_agent: Optional[WorkAgent] = None


def get_agent() -> WorkAgent:
    global _agent
    if _agent is None:
        _agent = WorkAgent()
    return _agent


def _friendly_error(e: Exception) -> str:
    from .llm import LLMError
    if isinstance(e, LLMError):
        return str(e)
    return f"Something went wrong: {e}"


# One task at a time: there is a single shared browser and model.
_run_lock = asyncio.Lock()


async def process_work_websocket(data: dict, client_id: str, send=_noop) -> dict:
    async with _run_lock:
        return await _process_work(data, client_id, send)


async def process_confirm_websocket(data: dict, client_id: str, send=_noop) -> dict:
    async with _run_lock:
        return await _process_confirm(data, client_id, send)


async def _process_work(data: dict, client_id: str, send=_noop) -> dict:
    try:
        text = (data.get("text") or "").strip()
        if not text:
            return {"type": "error", "error": "No text provided"}
        result = await get_agent().run(text, data.get("conversation_id") or client_id,
                                       lang=data.get("lang") or "en", send=send)
        return {"type": "ai_response", "status": "success", **result}
    except Exception as e:
        logger.exception("Work agent error")
        return {"type": "error", "error": _friendly_error(e)}


async def _process_confirm(data: dict, client_id: str, send=_noop) -> dict:
    """User approved or rejected the pending submit."""
    from .browser_agent import browser
    lang = data.get("lang") or "en"
    conv = data.get("conversation_id") or client_id
    try:
        if not browser.pending:
            return {"type": "error", "error": "Nothing is waiting for your permission."}
        if data.get("approved"):
            await send({"type": "step", "tool": "browser_click", "args": {},
                        "say": "अब सबमिट किया जा रहा है।" if lang == "hi" else "Submitting now."})
            result = await asyncio.to_thread(browser.approve)
            submitted = bool(result.get("submitted"))
            await send({"type": "step_done", "tool": "browser_click", "args": {},
                        "result": {"submitted": submitted, **({} if submitted else {"error": result.get("reason")})}})
            if submitted:
                text = ("(System: the user approved and the form WAS submitted. Resulting page text: "
                        f"{result.get('page_text_after', '')}\nTell the user the outcome in 1-2 sentences, "
                        "including any reference/complaint number shown on that page. Do not invent one.)")
            elif result.get("invalid_fields"):
                text = ("(System: the user approved, but the form was NOT submitted because the website rejected these "
                        f"fields: {'; '.join(result['invalid_fields'])}. Tell the user honestly that it was not submitted "
                        "yet and ask them for the missing/incorrect details. Do not claim success.)")
            else:
                text = ("(System: the submit button was clicked but the page did not change, so it is NOT confirmed as "
                        f"submitted. Page text: {result.get('page_text_after', '')}\nTell the user honestly and suggest "
                        "checking the screen. Do not claim success.)")
            remember = "[User approved submission]"
        else:
            browser.reject()
            text = ("(System: the user did NOT approve the submission. Nothing was submitted. "
                    "Ask what they would like to change.)")
            remember = "[User rejected submission]"
        out = await get_agent().run(text, conv, lang=lang, send=send, remember_as=remember)
        return {"type": "ai_response", "status": "success", **out}
    except Exception as e:
        logger.exception("Confirm error")
        return {"type": "error", "error": _friendly_error(e)}


# ---------------------------------------------------------------- REST API for the work panel

@router.get("/status")
async def get_status():
    """Whether the Groq API key is configured (never returns the key itself)."""
    return {"groq_key": bool(os.environ.get("GROQ_API_KEY", "").strip())}


@router.get("/tasks")
async def get_tasks():
    return {"tasks": _load_tasks()}


@router.post("/tasks")
async def create_task(title: str, due: str = "", priority: str = "normal"):
    return tool_add_task(title, due, priority)


@router.post("/tasks/{task_id}/toggle")
async def toggle_task(task_id: str):
    tasks = _load_tasks()
    for t in tasks:
        if t["id"] == task_id:
            t["done"] = not t.get("done")
            _save_tasks(tasks)
            return {"task": t}
    raise HTTPException(404, "Task not found")


@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    tasks = [t for t in _load_tasks() if t["id"] != task_id]
    _save_tasks(tasks)
    return {"status": "deleted"}


@router.get("/documents")
async def get_documents():
    ensure_work_dir()
    files = sorted(
        (p for p in WORK_DIR.iterdir() if p.is_file() and not p.name.startswith(".")),
        key=lambda p: p.stat().st_mtime, reverse=True,
    )
    return {"folder": str(WORK_DIR), "files": [
        {"name": p.name, "size": p.stat().st_size,
         "modified": datetime.fromtimestamp(p.stat().st_mtime).isoformat(timespec="minutes")}
        for p in files
    ]}


@router.post("/documents/{name}/open")
async def open_document(name: str):
    path = safe_path(name)
    if not path.is_file():
        raise HTTPException(404, "Not found")
    open_path(str(path))
    return {"opened": path.name}


@router.get("/documents/{name}")
async def download_document(name: str):
    path = safe_path(name)
    if not path.is_file():
        raise HTTPException(404, "Not found")
    return FileResponse(path, filename=path.name)


@router.post("/open-folder")
async def open_folder():
    open_path(str(ensure_work_dir()))
    return {"opened": str(WORK_DIR)}


@router.post("/upload")
async def upload(file: UploadFile = File(...)):
    path = safe_path(file.filename or "upload.txt")
    if path.suffix.lower() not in ALLOWED_EXTS:
        raise HTTPException(400, f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_EXTS))}")
    data = await file.read()
    if len(data) > 25 * 1024 * 1024:
        raise HTTPException(400, "File too large (max 25 MB)")
    path.write_bytes(data)
    return JSONResponse({"saved": path.name})


@router.delete("/conversation/{conversation_id}")
async def clear_conversation(conversation_id: str):
    get_agent().clear(conversation_id)
    return {"status": "cleared"}
