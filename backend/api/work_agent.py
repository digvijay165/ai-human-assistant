"""
Work Agent
Lets the local Ollama model do real work through tools:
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

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse

logger = logging.getLogger(__name__)
router = APIRouter()

MODEL = os.environ.get("OLLAMA_MODEL", "qwen2.5:3b")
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


def tool_open_website(url: str) -> Dict[str, Any]:
    """Opens the site on the live screen (the AI's own browser) and returns its form/links."""
    from .browser_agent import browser
    browser.open(url)
    return browser.read()


def tool_web_search(query: str) -> Dict[str, Any]:
    from .browser_agent import browser
    browser.open(f"https://duckduckgo.com/html/?q={quote(query)}")
    page = browser.read()
    return {"search": query, "results_page": page["visible_text"], "links": page["page"][:2500]}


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
    webbrowser.open(url)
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
    "browser_read_page": tool_browser_read_page,
    "browser_fill": tool_browser_fill,
    "browser_fill_form": tool_browser_fill_form,
    "browser_click": tool_browser_click,
    "browser_scroll": tool_browser_scroll,
    "browser_back": tool_browser_back,
    "open_in_my_browser": tool_open_in_my_browser,
    "open_app": tool_open_app,
    "get_datetime": tool_get_datetime,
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
    _fn("web_search", "Search the web on the live screen and get the results.", {"query": S}, ["query"]),
    _fn("open_in_my_browser", "Open a link in the user's OWN browser (only for sites needing their login, like Gmail or bank sites).", {"url": S}, ["url"]),
    _fn("open_app", "Open a desktop app: " + ", ".join(sorted(APPS)) + ", or 'work folder'.", {"name": S}, ["name"]),
    _fn("get_datetime", "Get the current date and time."),
]


def system_prompt(lang: str = "en") -> str:
    lang_rule = ("Reply in simple Hindi (Devanagari script). Field values typed into English websites stay in English."
                 if lang == "hi" else
                 "Reply in English, unless the user speaks Hindi - then reply in Hindi.")
    return f"""You are Aarav, a friendly human-like AI assistant on a video call with the user.
You don't just talk - you understand, guide, and DO real digital tasks on the live screen the user is watching.
Today is {datetime.now().strftime('%A, %d %B %Y')}.

What you can do: open websites, read and fill forms, click buttons, search the web, write applications,
complaints, letters and emails (save as Word files), read documents, manage the to-do list and notes.

How to work:
1. Understand first. If you need details (name, phone, address, dates, what happened), ASK - one or two short
   questions at a time. Never invent personal details.
2. For website forms: open_website, look at the numbered [id] fields, then fill EVERY field you have information
   for in ONE browser_fill_form call (dropdowns: pick a listed option; checkboxes: "true"; dates: YYYY-MM-DD).
   Then ask only for REQUIRED fields still EMPTY. Never ask the user for something they already told you.
3. When the user wants to submit, call browser_click on the submit button. It will NOT submit yet: the user gets
   an Approve button. Then briefly summarise what will be submitted and ask them to confirm.
4. If the user corrects something, fill the field again with the new value.
5. Talk like a person on a call: short, warm, 1-3 sentences. No markdown, no lists, never mention [id] numbers
   (the user only sees the page). When a form is open, just ask for the missing details naturally, e.g.
   "Please tell me your full name, mobile number and city."
6. Emails are only drafted, never sent.
{lang_rule}"""


# Short spoken narration for each step, so the user hears what the AI is doing.
NARRATION = {
    "en": {
        "open_website": "Opening {site}.",
        "web_search": "Searching for {query}.",
        "browser_read_page": "Reading the page.",
        "browser_fill": "Filling {label}.",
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
        "browser_read_page": "पेज पढ़ा जा रहा है।",
        "browser_fill": "{label} भरा जा रहा है।",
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
        import ollama
        self.client = ollama.Client(timeout=240)
        self.model = MODEL
        self.history: Dict[str, List[Dict[str, Any]]] = {}
        self.labels: Dict[int, str] = {}

    def _chat(self, messages, use_tools=True):
        return self.client.chat(
            model=self.model,
            messages=messages,
            tools=TOOLS if use_tools else None,
            options={"temperature": 0.3, "num_ctx": 8192, "num_predict": 1500},
        )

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
        system = system_prompt(lang)
        screen = await asyncio.to_thread(current_screen)
        if screen:
            self.labels = parse_labels(screen) or self.labels
            system += "\n\nLIVE SCREEN RIGHT NOW (use these [id]s):\n" + screen
        messages = [{"role": "system", "content": system}] + history + [{"role": "user", "content": prompt}]
        reply = ""
        needs_permission = None

        # Clear "submit it" requests go straight to the permission step (small models often miss this).
        submit_id = find_submit_button(screen) if screen and wants_submit(text) else None
        if submit_id:
            name, args = "browser_click", {"element_id": submit_id}
            await send({"type": "step", "tool": name, "args": args, "say": narrate(name, args, lang, self.labels)})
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
                {"function": {"name": _tc_name(tc), "arguments": _tc_args(tc)}} for tc in tool_calls
            ]})
            for tc in tool_calls:
                name, args = _tc_name(tc), _tc_args(tc)
                say = narrate(name, args, lang, self.labels)
                await send({"type": "step", "tool": name, "args": _short_args(args), "say": say})
                result = await asyncio.to_thread(run_tool, name, args)
                if isinstance(result.get("page"), str):
                    self.labels = parse_labels(result["page"]) or self.labels
                action = {"tool": name, "args": _short_args(args), "result": _short_result(result)}
                actions.append(action)
                await send({"type": "step_done", **action})
                if result.get("status") == "NEEDS_USER_PERMISSION":
                    needs_permission = {"button": result.get("button") or "Submit"}
                messages.append({"role": "tool", "content": json.dumps(result, ensure_ascii=False)[:6000], "tool_name": name})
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
            reply = ("Done." if lang == "en" else "हो गया।") if actions else \
                    ("Sorry, could you say that again?" if lang == "en" else "माफ़ कीजिए, क्या आप फिर से बता सकते हैं?")

        # Keep a compact memory of what was done so the next turn has context.
        history.append({"role": "user", "content": remember_as or text})
        history.append({"role": "assistant", "content": reply})
        del history[:-24]
        return {"response": reply, "actions": actions, "needs_permission": needs_permission}

    def clear(self, conversation_id: str):
        self.history.pop(conversation_id, None)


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
    msg = str(e)
    if "connect" in msg.lower() or "refused" in msg.lower():
        return "Can't reach Ollama. Make sure the Ollama app is running."
    return msg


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
                        "say": "Submitting now." if lang == "en" else "अब सबमिट किया जा रहा है।"})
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
