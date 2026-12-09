"""
Spot the warning signs of common Indian phone, SMS and WhatsApp frauds.

This gives the assistant solid reasons to point to; the assistant then explains them
in simple words. It never says a message is "100% safe".
"""
import re
from typing import Any, Dict, List
from urllib.parse import urlparse

# (weight, reason in English, patterns). Patterns match English, Hinglish and Hindi.
SIGNS: List[tuple] = [
    (3, "asks for an OTP, PIN, CVV or password - banks and the government never ask for these",
     r"\botp\b|\bpin\b(?! ?code)|\bcvv\b|password|पासवर्ड|ओटीपी|पिन\b|upi ?pin|m-?pin"),
    (3, "says your KYC, account, SIM or card will be blocked or suspended",
     r"\bkyc\b|block(ed)?|suspend|deactivat|band ho (jayega|jaega)|बंद हो जाएगा|ब्लॉक|निलंबित|expire[sd]? today"),
    (3, "says you won a lottery, prize, cashback or gift you never entered for",
     r"lottery|lucky draw|you (have )?won|winner|prize|jackpot|cash ?back|gift (card|voucher)|लॉटरी|इनाम|जीत(ा|े) है|kbc"),
    (3, "asks you to pay a fee, deposit or tax first to receive money, a job or a loan",
     r"(registration|processing|security|advance|token|clearance|release) (fee|charge|amount)|pay (rs\.?|₹|inr)? ?\d+ (to|for) (get|receive|claim|release|activate)|पहले .*?(जमा|भुगतान)|फीस जमा"),
    (3, "threatens arrest, police, court, customs or a 'digital arrest'",
     r"arrest|warrant|police case|cbi|\bed\b officer|customs|narcotics|drugs (found|parcel)|digital arrest|गिरफ्तार|गिरफ़्तार|वारंट|पुलिस केस"),
    (2, "creates hurry: act now, within hours, last chance",
     r"urgent|immediately|within \d+ ?(hours?|hrs?|minutes?|mins?)|today only|last (chance|warning|date)|turant|jaldi|abhi (karo|kare|kijiye)|तुरंत|जल्दी|आज ही"),
    (3, "asks you to install a screen-sharing or remote app (AnyDesk, TeamViewer, QuickSupport) or an APK file",
     r"anydesk|teamviewer|quick ?support|rustdesk|screen ?shar|\.apk\b|install (this|the) app"),
    (2, "asks you to scan a QR code or approve a UPI request to RECEIVE money - scanning a QR only ever sends money",
     r"scan (the|this)? ?qr|qr code|collect request|approve (the )?(upi|request)|receive (the )?money|paisa (lene|milne) ke liye"),
    (2, "offers easy work-from-home money, likes-and-reviews tasks or a job without an interview",
     r"work from home|part[- ]time job|earn (rs\.?|₹)? ?\d+.*(daily|per day|a day)|like (and|&) subscribe|youtube (likes|task)|telegram task|review task|ghar baithe"),
    (2, "promises a loan or credit card without checks, or very high returns",
     r"instant loan|pre-?approved loan|without (cibil|documents)|guaranteed returns?|double your money|\d{2,3}% (returns?|profit)|crypto (investment|trading)"),
    (2, "pretends to be a bank, electricity board, courier or government office from a personal number",
     r"electricity (bill|connection).*(disconnect|cut)|bijli (kat|cut)|बिजली .*कट|dear customer|courier|parcel (is )?(on hold|held|returned)|fedex|income tax refund|refund (is )?(approved|pending)"),
    (1, "asks you to call or WhatsApp an unknown mobile number",
     r"(call|contact|whatsapp)( us| on| at)?:? ?(\+?91[- ]?)?[6-9]\d{9}"),
    (1, "asks for Aadhaar, PAN or bank details",
     r"aadhaar|aadhar|\bpan\b|account (number|no)|ifsc|bank details|आधार|पैन|खाता"),
]

SHORTENERS = ("bit.ly", "tinyurl", "goo.gl", "t.co", "rb.gy", "cutt.ly", "is.gd", "shorturl", "tiny.cc", "wa.me", "t.me")
SAFE_ENDINGS = (".gov.in", ".nic.in", ".gov", "sbi.co.in", "hdfcbank.com", "icicibank.com", "axisbank.com",
                "pnbindia.in", "bankofbaroda.in", "rbi.org.in", "npci.org.in", "uidai.gov.in", "irctc.co.in")
LINK = re.compile(r"(https?://[^\s]+|www\.[^\s]+|\b[a-z0-9-]+\.(?:in|com|xyz|top|online|site|info|link|live|click|shop|co|net|org)(?:/[^\s]*)?)", re.I)


def _link_signs(text: str) -> List[str]:
    out = []
    for raw in LINK.findall(text):
        url = raw if raw.lower().startswith("http") else "https://" + raw
        host = (urlparse(url).hostname or "").lower().removeprefix("www.")
        if not host:
            continue
        if any(host == s or host.endswith(s) for s in SAFE_ENDINGS):
            continue
        if any(s in host for s in SHORTENERS):
            out.append(f"has a shortened link ({host}) that hides where it really goes")
        elif re.search(r"\.(xyz|top|online|site|info|link|live|click|shop)$", host) or re.search(r"\d{3,}|-{2,}", host):
            out.append(f"has an odd-looking link ({host})")
        elif re.search(r"sbi|hdfc|icici|axis|paytm|phonepe|gpay|uidai|aadhaar|incometax|kyc|bank|rbi|npci|irctc", host):
            out.append(f"has a link ({host}) that copies a bank or government name but is not their real website")
        else:
            out.append(f"has a link ({host}); do not open links from unknown senders")
    return out[:3]


def check_message(message: str) -> Dict[str, Any]:
    text = (message or "").strip()
    if len(text) < 6:
        return {"error": "Ask the user to read out or paste the full message first."}
    low = text.lower()
    score, reasons = 0, []
    for weight, reason, pattern in SIGNS:
        if re.search(pattern, low, re.I):
            score += weight
            reasons.append(reason)
    links = _link_signs(text)
    for r in links:
        score += 3 if "copies" in r or "shortened" in r or "odd-looking" in r else 1
        reasons.append(r)

    if score >= 5:
        verdict = "LIKELY SCAM"
    elif score >= 2:
        verdict = "SUSPICIOUS"
    else:
        verdict = "NO CLEAR SIGNS"
    return {
        "verdict": verdict,
        "warning_signs": reasons[:5],
        "what_to_do": [
            "Do not click links, call back, or share any OTP, PIN or card number.",
            "If money was lost or details shared, call 1930 (cyber crime helpline) at once and inform your bank.",
            "Report it at cybercrime.gov.in, and report fraud SMS or calls on Sanchar Saathi (Chakshu).",
            "Check with the bank or office using the number on their official website, not the one in the message.",
        ],
        "instruction": "Tell the user the verdict first in plain words, then the 1-2 most important warning signs, "
                       "then what to do. Never say it is 100% safe: for NO CLEAR SIGNS say no common warning signs were "
                       "found but they should still never share OTPs or PINs. Up to 5 short spoken sentences, no lists.",
    }
