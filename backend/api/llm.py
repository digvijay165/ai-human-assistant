"""
Groq chat client with tool calling (https://console.groq.com).

Groq's API is OpenAI-compatible: POST {base}/chat/completions.
Set GROQ_API_KEY in backend/.env (see backend/.env.example).
"""

import json
import logging
import os
import re
import time
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

BASE_URL = os.environ.get("GROQ_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")
DEFAULT_MODEL = "openai/gpt-oss-120b"
# Has its own free-tier limit, so it takes over when the main model is busy for the minute.
FALLBACK_MODEL = "openai/gpt-oss-20b"
# Used if the configured model is retired: the first one this key can use wins.
PREFERRED_MODELS = ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "moonshotai/kimi-k2-instruct",
                    "qwen/qwen3-32b", "openai/gpt-oss-20b", "llama-3.1-8b-instant"]


class LLMError(Exception):
    """An error with a message that is safe to show to the user."""


class GroqClient:
    def __init__(self):
        self.model = os.environ.get("GROQ_MODEL", DEFAULT_MODEL)
        self._http = httpx.Client(base_url=BASE_URL, timeout=httpx.Timeout(90, connect=15))
        self._model_checked = False

    @property
    def api_key(self) -> str:
        key = os.environ.get("GROQ_API_KEY", "").strip()
        if not key:
            raise LLMError("No Groq API key. Add GROQ_API_KEY to backend/.env and restart the assistant.")
        return key

    def chat(self, messages: List[Dict[str, Any]], tools: Optional[list] = None,
             temperature: float = 0.3, max_tokens: int = 1200) -> Dict[str, Any]:
        """Returns {"message": {"content": str, "tool_calls": [{"id", "function": {"name", "arguments"}}]}}."""
        body: Dict[str, Any] = {
            "model": self.model,
            "messages": _to_openai(messages),
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if "gpt-oss" in self.model:
            # Low reasoning = fewer tokens (the free limit is per minute) and quicker spoken replies.
            body["reasoning_effort"] = os.environ.get("GROQ_REASONING", "low")
        if tools:
            body["tools"] = tools
            body["tool_choice"] = "auto"

        r = self._post(body)
        if r.status_code in (400, 404) and not self._model_checked and "model" in r.text.lower() \
                and "tool" not in r.text.lower():
            # The configured model may be retired; pick one this key can use and retry once.
            self._model_checked = True
            if self._pick_model():
                body["model"] = self.model
                r = self._post(body)
        if r.status_code == 400 and "tool_use_failed" in r.text and tools:
            # The model produced a malformed tool call; ask once more without tools so the user still gets an answer.
            body.pop("tools", None)
            body.pop("tool_choice", None)
            r = self._post(body)
        if r.status_code != 200:
            raise LLMError(_explain(r))

        msg = r.json()["choices"][0]["message"]
        calls = [{"id": tc.get("id"), "function": {"name": tc["function"]["name"],
                                                    "arguments": tc["function"].get("arguments") or "{}"}}
                 for tc in (msg.get("tool_calls") or [])]
        return {"message": {"content": msg.get("content") or "", "tool_calls": calls}}

    def _post(self, body):
        r = self._post_once(body)
        if r.status_code != 429:
            return r
        # Free tier limits are per model, per minute. Try the backup model (its own limit) first,
        # then wait briefly for the main one, so a busy minute does not stop the user's command.
        waits = [_retry_after(r)]
        backup = os.environ.get("GROQ_FALLBACK_MODEL", FALLBACK_MODEL)
        if backup and backup != body["model"]:
            logger.warning(f"{body['model']} hit its rate limit; using {backup} for this request.")
            r2 = self._post_once({**body, "model": backup})
            if r2.status_code != 429:
                return r2
            waits.append(_retry_after(r2))
        wait = min((w for w in waits if w is not None), default=None)
        if wait is not None and wait <= 30:
            time.sleep(wait + 0.5)
            r = self._post_once(body)
        return r

    def _post_once(self, body):
        try:
            return self._http.post("/chat/completions", json=body,
                                   headers={"Authorization": f"Bearer {self.api_key}"})
        except httpx.TimeoutException:
            raise LLMError("Groq took too long to answer. Please try again.")
        except httpx.HTTPError:
            raise LLMError("Can't reach the Groq API. Check the internet connection.")

    def _pick_model(self) -> bool:
        try:
            r = self._http.get("/models", headers={"Authorization": f"Bearer {self.api_key}"})
            ids = [m["id"] for m in r.json().get("data", []) if m.get("active", True)]
        except Exception:
            return False
        choice = next((m for m in PREFERRED_MODELS if m in ids), None)
        if not choice:
            return False
        logger.warning(f"GROQ_MODEL '{self.model}' not available; using {choice}.")
        self.model = choice
        return True


def _to_openai(messages: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Give tool calls ids and string arguments, and link each tool result to its call."""
    out, pending_ids, n = [], [], 0
    for m in messages:
        m = dict(m)
        if m.get("role") == "assistant" and m.get("tool_calls"):
            calls = []
            for tc in m["tool_calls"]:
                n += 1
                fn = tc["function"]
                args = fn.get("arguments")
                calls.append({"id": tc.get("id") or f"call_{n}", "type": "function",
                              "function": {"name": fn["name"],
                                           "arguments": args if isinstance(args, str) else json.dumps(args or {}, ensure_ascii=False)}})
            m["tool_calls"] = calls
            m["content"] = m.get("content") or None
            pending_ids = [c["id"] for c in calls]
        elif m.get("role") == "tool":
            m.pop("tool_name", None)
            m["tool_call_id"] = pending_ids.pop(0) if pending_ids else f"call_{n}"
        out.append(m)
    return out


def _explain(r: httpx.Response) -> str:
    if r.status_code in (401, 403):
        return "The Groq API key was rejected. Check GROQ_API_KEY in backend/.env."
    if r.status_code == 429:
        return "Groq's free limit was reached for now. Wait a minute and try again."
    if r.status_code == 413:
        return "That request was too long for Groq. Try a shorter message or start a new call."
    try:
        detail = r.json().get("error") or r.text
        if isinstance(detail, dict):
            detail = detail.get("message") or str(detail)
    except Exception:
        detail = r.text
    return f"Groq API error {r.status_code}: {str(detail)[:200]}"


def _retry_after(r) -> Optional[float]:
    """Seconds Groq asks us to wait, from the retry-after header or 'try again in 7.5s' in the message."""
    try:
        return float(r.headers.get("retry-after"))
    except (TypeError, ValueError):
        pass
    m = re.search(r"try again in (?:(\d+)m)?([\d.]+)s", r.text)
    if m:
        return int(m.group(1) or 0) * 60 + float(m.group(2))
    return None
