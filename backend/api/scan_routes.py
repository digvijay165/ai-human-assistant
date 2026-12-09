"""
Read an ID card or bill from a photo: name, numbers, address.

The photo goes to Groq's vision model only to read the text. It is never saved to disk,
and the details are never written to the logs.
"""
import base64
import json
import logging
import os
import re
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, HTTPException, UploadFile

logger = logging.getLogger(__name__)
router = APIRouter()

BASE_URL = "https://api.groq.com/openai/v1"
MAX_BYTES = 8 * 1024 * 1024

DOC_TYPES = {
    "aadhaar": "Aadhaar card", "pan": "PAN card", "voter_id": "Voter ID", "driving_licence": "Driving licence",
    "passport": "Passport", "ration_card": "Ration card", "electricity_bill": "Electricity bill",
    "water_bill": "Water bill", "gas_bill": "Gas bill", "mobile_bill": "Phone bill",
    "bank_passbook": "Bank passbook", "other": "Document",
}

FIELDS = ["name", "father_or_husband_name", "dob", "gender", "aadhaar_number", "pan_number", "voter_id_number",
          "dl_number", "passport_number", "other_id_number", "mobile", "email", "address", "city", "state", "pincode",
          "provider", "consumer_number", "bill_amount", "due_date"]

PROMPT = f"""You read Indian identity documents and bills from photos.
Return ONLY a JSON object, no other text:
{{"doc_type": one of {list(DOC_TYPES)} or "none" if no document is visible,
 "fields": {{ only the keys you can actually read, from: {FIELDS} }},
 "unclear": [keys whose text was blurry or partly hidden]}}
Rules:
- Copy text exactly as printed. Never guess or invent a value. Leave out anything you cannot read.
- Names and address in English letters if printed in English; if only in Hindi, copy the Hindi.
- dob as DD/MM/YYYY. aadhaar_number as 12 digits in groups of 4 (keep X's if masked). pan_number in capitals.
- address: the full address on one line, without the pincode; put city, state and pincode in their own keys too.
- For bills: provider = company/board name, consumer_number = consumer / account / CA number."""


def _verhoeff_ok(num: str) -> bool:
    d = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],
         [4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],
         [8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]]
    p = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],
         [9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]]
    c = 0
    for i, ch in enumerate(reversed(num)):
        c = d[c][p[i % 8][int(ch)]]
    return c == 0


def check_fields(fields: Dict[str, str]) -> List[str]:
    """Simple checks so misread numbers are caught before they go into a form."""
    warn = []
    a = fields.get("aadhaar_number")
    if a:
        digits = re.sub(r"\s", "", a)
        if "X" in digits.upper():
            warn.append("aadhaar_number is masked - most forms need the full number")
        elif not re.fullmatch(r"[2-9]\d{11}", digits) or not _verhoeff_ok(digits):
            warn.append("aadhaar_number does not look right - please check it")
        else:
            fields["aadhaar_number"] = f"{digits[:4]} {digits[4:8]} {digits[8:]}"
    pan = fields.get("pan_number")
    if pan:
        pan = re.sub(r"\s", "", pan).upper()
        fields["pan_number"] = pan
        if not re.fullmatch(r"[A-Z]{5}\d{4}[A-Z]", pan):
            warn.append("pan_number does not look right - please check it")
    pin = fields.get("pincode")
    if pin and not re.fullmatch(r"[1-9]\d{5}", re.sub(r"\s", "", pin)):
        warn.append("pincode does not look right - please check it")
    mob = fields.get("mobile")
    if mob:
        digits = re.sub(r"\D", "", mob)[-10:]
        if re.fullmatch(r"[6-9]\d{9}", digits):
            fields["mobile"] = digits
        elif "X" not in mob.upper():
            warn.append("mobile does not look right - please check it")
    return warn


def _parse(text: str) -> Dict[str, Any]:
    text = re.sub(r"<think>.*?</think>", "", text or "", flags=re.S)
    m = re.search(r"\{.*\}", text, re.S)
    if not m:
        raise ValueError("no JSON in reply")
    return json.loads(m.group(0))


def read_document(data: bytes, mime: str) -> Dict[str, Any]:
    import httpx
    key = os.environ.get("GROQ_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "Reading documents needs GROQ_API_KEY")
    b64 = base64.b64encode(data).decode()
    body = {
        "model": os.environ.get("GROQ_VISION_MODEL", "qwen/qwen3.8-27b"),
        "temperature": 0, "max_tokens": 900,
        "messages": [{"role": "user", "content": [
            {"type": "text", "text": PROMPT},
            {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
        ]}],
    }
    r = httpx.post(f"{BASE_URL}/chat/completions", headers={"Authorization": f"Bearer {key}"}, json=body, timeout=60)
    if r.status_code == 429:
        raise HTTPException(429, "The reading service is busy. Wait a minute and try again.")
    if r.status_code != 200:
        logger.warning(f"Vision request failed: {r.status_code}")
        raise HTTPException(502, "Could not read the photo right now.")
    try:
        out = _parse(r.json()["choices"][0]["message"]["content"])
    except Exception:
        raise HTTPException(502, "Could not read the photo. Try again with the document flat and in good light.")

    doc_type = str(out.get("doc_type") or "other")
    if doc_type == "none":
        return {"found": False}
    if doc_type not in DOC_TYPES:
        doc_type = "other"
    raw = out.get("fields") or {}
    fields = {k: str(v).strip() for k, v in raw.items() if k in FIELDS and v not in (None, "") and str(v).strip()}
    unclear = [k for k in (out.get("unclear") or []) if k in fields]
    warnings = check_fields(fields)
    return {"found": bool(fields), "doc_type": doc_type, "doc_name": DOC_TYPES[doc_type],
            "fields": fields, "unclear": unclear, "warnings": warnings}


@router.post("/document")
async def scan_document(image: UploadFile = File(...)):
    mime = (image.content_type or "").lower()
    if mime not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(415, "Please send a photo (JPG, PNG or WebP).")
    data = await image.read()
    if not data:
        raise HTTPException(400, "The photo was empty.")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The photo is too large. Please use one under 8 MB.")
    import asyncio
    result = await asyncio.to_thread(read_document, data, mime)
    del data  # never kept
    logger.info(f"Document scanned: type={result.get('doc_type')} fields={len(result.get('fields') or {})}")
    return result
