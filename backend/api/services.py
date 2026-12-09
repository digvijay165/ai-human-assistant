"""
Everyday public services the assistant knows how to help with: complaints, IDs and
certificates, bills. Each entry says where to go, what to keep ready, and the steps,
so the assistant can either fill the form itself or guide the user step by step.

Only official sites and helplines are listed. Sites that need a login, OTP or payment
are marked, because those steps are always done by the user themselves.
"""
from typing import Any, Dict, List

DEMO_URL = "http://localhost:8000/demo/complaint"

SERVICES: List[Dict[str, Any]] = [
    # ------------------------------------------------------------ complaints
    {
        "id": "police", "group": "complaint",
        "name": {"en": "Police complaint (theft, lost item, fight)", "hi": "पुलिस शिकायत (चोरी, सामान खोना, झगड़ा)"},
        "keywords": ["police", "fir", "theft", "stolen", "lost", "robbery", "snatch", "पुलिस", "चोरी", "एफआईआर", "खो", "गुम"],
        "url": "state police citizen portal (search '<state> police e-FIR lost report')",
        "helpline": "112 (emergency)",
        "need": ["full name", "mobile number", "address", "what happened, where and when", "item details (for a phone: brand, model, IMEI)"],
        "steps": ["Open the state police citizen portal", "Choose e-FIR / lost report", "Register with mobile OTP",
                  "Fill personal details", "Describe the incident", "Submit and note the complaint number"],
        "login": True,
        "tip": "For a stolen phone, after the police complaint, block it on Sanchar Saathi (CEIR).",
    },
    {
        "id": "phone_block", "group": "complaint",
        "name": {"en": "Block a lost or stolen phone", "hi": "खोया या चोरी हुआ फ़ोन ब्लॉक करना"},
        "keywords": ["block phone", "imei", "ceir", "sanchar", "lost phone", "stolen phone", "mobile chori", "फ़ोन ब्लॉक", "मोबाइल"],
        "url": "https://www.sancharsaathi.gov.in",
        "helpline": "14422",
        "need": ["police complaint number", "IMEI number (on the phone box or bill)", "an ID proof", "another mobile number for OTP"],
        "steps": ["Open Sanchar Saathi", "Choose 'Block your lost/stolen mobile'", "Fill phone and police complaint details",
                  "Upload ID proof", "Verify with OTP and submit"],
        "login": True,
    },
    {
        "id": "cyber", "group": "complaint",
        "name": {"en": "Online fraud or cyber crime", "hi": "ऑनलाइन धोखाधड़ी / साइबर अपराध"},
        "keywords": ["fraud", "cyber", "scam", "upi", "otp fraud", "hacked", "money cut", "धोखा", "ठगी", "साइबर", "फ्रॉड"],
        "url": "https://cybercrime.gov.in",
        "helpline": "1930 (call at once if money was taken)",
        "need": ["mobile number", "transaction ID, date and amount", "bank name", "screenshots of the chat or message"],
        "steps": ["Call 1930 first if money was lost", "Open cybercrime.gov.in", "Choose 'Report other cyber crime' or financial fraud",
                  "Register with mobile OTP", "Fill incident and transaction details", "Submit and note the acknowledgement number"],
        "login": True,
    },
    {
        "id": "consumer", "group": "complaint",
        "name": {"en": "Shop or company problem (consumer)", "hi": "दुकान या कंपनी से परेशानी (उपभोक्ता)"},
        "keywords": ["consumer", "refund", "defective", "shop", "online order", "product", "service", "warranty", "उपभोक्ता", "रिफ़ंड", "दुकान", "सामान ख़राब"],
        "url": "https://consumerhelpline.gov.in",
        "helpline": "1915 (National Consumer Helpline)",
        "need": ["company or shop name", "bill or order number", "date of purchase", "what went wrong"],
        "steps": ["Open consumerhelpline.gov.in", "Register / log in with mobile OTP", "Choose 'Lodge your grievance'",
                  "Pick the sector and company", "Describe the problem and attach the bill", "Submit and note the docket number"],
        "login": True,
    },
    {
        "id": "govt", "group": "complaint",
        "name": {"en": "Government office or scheme problem", "hi": "सरकारी दफ़्तर या योजना से जुड़ी शिकायत"},
        "keywords": ["government", "office", "pension", "scheme", "bribe", "delay", "cpgrams", "grievance", "सरकारी", "पेंशन", "योजना", "दफ़्तर", "रिश्वत"],
        "url": "https://pgportal.gov.in",
        "helpline": "1800-11-1960",
        "need": ["which department or office", "what happened and since when", "any application number"],
        "steps": ["Open pgportal.gov.in", "Register / log in with mobile OTP", "Choose 'Lodge public grievance'",
                  "Select the ministry or state", "Write the grievance", "Submit and note the registration number"],
        "login": True,
    },
    {
        "id": "railway", "group": "complaint",
        "name": {"en": "Train or railway problem", "hi": "ट्रेन या रेलवे की शिकायत"},
        "keywords": ["train", "railway", "rail", "coach", "station", "tte", "ट्रेन", "रेल", "रेलवे"],
        "url": "https://railmadad.indianrailways.gov.in",
        "helpline": "139",
        "need": ["PNR or train number", "coach and seat", "what happened"],
        "steps": ["Open Rail Madad", "Enter mobile number and OTP", "Choose journey type and enter PNR",
                  "Pick the problem type and describe it", "Submit and note the reference number"],
        "login": True,
    },
    {
        "id": "bank", "group": "complaint",
        "name": {"en": "Bank problem", "hi": "बैंक से जुड़ी शिकायत"},
        "keywords": ["bank", "atm", "account", "loan", "card", "charges", "बैंक", "एटीएम", "खाता"],
        "url": "https://cms.rbi.org.in",
        "helpline": "14448 (RBI)",
        "need": ["bank name and branch", "account type (never the full number aloud)", "date and what happened",
                 "your earlier complaint to the bank, if any"],
        "steps": ["Complain to the bank first and wait 30 days", "Then open cms.rbi.org.in", "Choose 'File a complaint'",
                  "Verify mobile with OTP", "Fill bank and complaint details", "Submit and note the complaint number"],
        "login": True,
    },
    {
        "id": "electricity", "group": "complaint",
        "name": {"en": "Electricity problem (no power, wrong bill)", "hi": "बिजली की समस्या (बिजली नहीं, ग़लत बिल)"},
        "keywords": ["electricity", "power cut", "light", "meter", "bijli", "बिजली", "मीटर", "लाइट"],
        "url": "your electricity company's website (search '<company> complaint')",
        "helpline": "1912",
        "need": ["consumer / account number from the bill", "address", "what is wrong"],
        "steps": ["Call 1912 or open your electricity company's site", "Choose 'Register complaint'",
                  "Enter consumer number", "Describe the problem", "Note the complaint number"],
        "login": False,
    },
    {
        "id": "women", "group": "complaint",
        "name": {"en": "Women's safety or harassment", "hi": "महिला सुरक्षा या उत्पीड़न"},
        "keywords": ["harassment", "women", "domestic", "abuse", "stalking", "महिला", "उत्पीड़न", "घरेलू हिंसा"],
        "url": "https://ncwapps.nic.in/onlinecomplaintsv2/",
        "helpline": "181 (women helpline), 112 (emergency)",
        "need": ["name and contact", "what happened", "where and when"],
        "steps": ["If in danger, call 112 now", "Open the National Commission for Women complaint page",
                  "Fill personal and incident details", "Submit and note the complaint number"],
        "login": False,
    },
    {
        "id": "civic", "group": "complaint",
        "name": {"en": "Road, water, garbage or street light", "hi": "सड़क, पानी, कूड़ा या स्ट्रीट लाइट"},
        "keywords": ["road", "pothole", "water", "garbage", "drain", "street light", "municipal", "सड़क", "पानी", "कूड़ा", "नाली", "नगर निगम"],
        "url": "your city municipal corporation's complaint page (search '<city> municipal complaint')",
        "helpline": "city municipal helpline",
        "need": ["exact location / landmark", "what the problem is", "a photo if possible"],
        "steps": ["Open the city municipal complaint page or app", "Choose the problem type",
                  "Enter the location and a short description", "Attach a photo", "Submit and note the number"],
        "login": False,
    },
    {
        "id": "demo", "group": "complaint",
        "name": {"en": "Practice on a demo complaint form", "hi": "डेमो शिकायत फ़ॉर्म पर अभ्यास"},
        "keywords": ["demo", "practice", "test", "डेमो", "अभ्यास"],
        "url": DEMO_URL,
        "helpline": "",
        "need": ["full name", "mobile number", "city", "what happened"],
        "steps": ["Open the demo form", "Fill name, mobile and city", "Pick the complaint type", "Describe what happened", "Submit"],
        "login": False,
    },
    # ------------------------------------------------------------ IDs and certificates
    {
        "id": "pan", "group": "document",
        "name": {"en": "PAN card", "hi": "पैन कार्ड"},
        "keywords": ["pan", "pan card", "पैन"],
        "url": "https://www.incometax.gov.in",
        "helpline": "1800-103-0025",
        "need": ["Aadhaar number", "mobile linked to Aadhaar (for OTP)"],
        "steps": ["Open incometax.gov.in", "Choose 'Instant e-PAN'", "Enter Aadhaar number", "Verify with Aadhaar OTP",
                  "Confirm details", "Download e-PAN"],
        "login": True,
    },
    {
        "id": "aadhaar", "group": "document",
        "name": {"en": "Aadhaar update (address, mobile)", "hi": "आधार अपडेट (पता, मोबाइल)"},
        "keywords": ["aadhaar", "aadhar", "uidai", "आधार"],
        "url": "https://myaadhaar.uidai.gov.in",
        "helpline": "1947",
        "need": ["Aadhaar number", "linked mobile for OTP", "proof of new address (scan)"],
        "steps": ["Open myAadhaar", "Log in with Aadhaar and OTP", "Choose 'Address update'",
                  "Enter the new address", "Upload proof", "Pay the fee yourself and note the URN"],
        "login": True,
        "tip": "Mobile number changes need a visit to an Aadhaar centre.",
    },
    {
        "id": "voter", "group": "document",
        "name": {"en": "Voter ID", "hi": "वोटर आईडी"},
        "keywords": ["voter", "epic", "election card", "वोटर", "मतदाता"],
        "url": "https://voters.eci.gov.in",
        "helpline": "1950",
        "need": ["photo", "age proof", "address proof", "mobile number"],
        "steps": ["Open voters.eci.gov.in", "Sign up with mobile OTP", "Choose Form 6 (new voter)",
                  "Fill details and upload documents", "Submit and note the reference number"],
        "login": True,
    },
    {
        "id": "passport", "group": "document",
        "name": {"en": "Passport", "hi": "पासपोर्ट"},
        "keywords": ["passport", "पासपोर्ट"],
        "url": "https://www.passportindia.gov.in",
        "helpline": "1800-258-1800",
        "need": ["Aadhaar", "birth proof", "address proof", "email and mobile"],
        "steps": ["Open passportindia.gov.in", "Register and log in", "Fill the application form",
                  "Pay the fee yourself and book an appointment", "Visit the Passport Seva Kendra with originals"],
        "login": True,
    },
    {
        "id": "licence", "group": "document",
        "name": {"en": "Driving licence", "hi": "ड्राइविंग लाइसेंस"},
        "keywords": ["driving", "licence", "license", "dl", "learner", "ड्राइविंग", "लाइसेंस"],
        "url": "https://sarathi.parivahan.gov.in",
        "helpline": "",
        "need": ["Aadhaar", "address proof", "age proof", "photo and signature"],
        "steps": ["Open Sarathi Parivahan", "Choose your state", "Apply for learner licence", "Fill details and upload documents",
                  "Pay the fee yourself and book the test slot"],
        "login": True,
    },
    {
        "id": "ration", "group": "document",
        "name": {"en": "Ration card", "hi": "राशन कार्ड"},
        "keywords": ["ration", "nfsa", "राशन"],
        "url": "state food department site (search '<state> ration card apply')",
        "helpline": "1967",
        "need": ["Aadhaar of all family members", "address proof", "income certificate", "photo"],
        "steps": ["Open the state food department site", "Choose 'New ration card'", "Fill family details",
                  "Upload documents", "Submit and note the application number"],
        "login": True,
    },
    {
        "id": "certificate", "group": "document",
        "name": {"en": "Income, caste or residence certificate", "hi": "आय, जाति या निवास प्रमाण पत्र"},
        "keywords": ["certificate", "income certificate", "caste", "domicile", "residence", "प्रमाण पत्र", "आय", "जाति", "निवास"],
        "url": "state e-District / service portal (search '<state> e-district income certificate')",
        "helpline": "",
        "need": ["Aadhaar", "address proof", "photo", "income or caste proof"],
        "steps": ["Open the state e-District portal", "Register with mobile OTP", "Choose the certificate",
                  "Fill details and upload documents", "Submit and note the application number"],
        "login": True,
    },
    {
        "id": "schemes", "group": "document",
        "name": {"en": "Find government schemes for me", "hi": "मेरे लिए सरकारी योजनाएँ खोजें"},
        "keywords": ["scheme", "yojana", "subsidy", "benefit", "योजना", "सब्सिडी"],
        "url": "https://www.myscheme.gov.in",
        "helpline": "",
        "need": ["age", "state", "occupation", "income range"],
        "steps": ["Open myscheme.gov.in", "Choose 'Find schemes for you'", "Answer a few questions", "See the schemes you can get"],
        "login": False,
    },
    # ------------------------------------------------------------ bills
    {
        "id": "bill", "group": "bill",
        "name": {"en": "Pay a bill (electricity, water, mobile, gas)", "hi": "बिल भरना (बिजली, पानी, मोबाइल, गैस)"},
        "keywords": ["bill", "pay", "recharge", "payment", "बिल", "भुगतान", "रिचार्ज"],
        "url": "the provider's official site or the user's UPI app",
        "helpline": "",
        "need": ["consumer or account number from the bill"],
        "steps": ["Open the provider's site", "Choose 'Pay bill'", "Enter the consumer number", "Check the amount",
                  "The user pays by themselves (UPI PIN / card is never entered by the assistant)"],
        "login": False,
    },
]

GROUPS = {
    "complaint": {"en": "complaint", "hi": "शिकायत"},
    "document": {"en": "application / ID / certificate", "hi": "आवेदन / पहचान पत्र / प्रमाण पत्र"},
    "bill": {"en": "bill", "hi": "बिल"},
}


def find_services(need: str, lang: str = "en") -> Dict[str, Any]:
    """Match what the user said to services. Broad words ('complaint') return the whole group."""
    text = (need or "").lower()
    scored = []
    for s in SERVICES:
        score = sum(len(k) for k in s["keywords"] if k in text)
        if score:
            scored.append((score, s))
    scored.sort(key=lambda x: -x[0])
    # Keep only matches close to the best one, so "pan card" doesn't also offer "bank" (via "card").
    scored = [(sc, s) for sc, s in scored if sc >= scored[0][0] * 0.6] if scored else []
    matches = [s for _, s in scored]

    group = None
    if any(w in text for w in ("complaint", "complain", "शिकायत", "report")):
        group = "complaint"
    elif any(w in text for w in ("apply", "application", "certificate", "card", "आवेदन", "बनवाना", "प्रमाण")):
        group = "document"

    if not matches or (group and len(matches) > 3):
        pool = [s for s in SERVICES if s["group"] == (group or "complaint")] if group else SERVICES
        return {"ask_which": True,
                "options": [{"id": s["id"], "label": s["name"].get(lang, s["name"]["en"])} for s in pool]}
    return {"ask_which": len(matches) > 1, "matches": [_public(s, lang) for s in matches[:3]]}


def get_service(service_id: str, lang: str = "en") -> Dict[str, Any]:
    for s in SERVICES:
        if s["id"] == service_id:
            return _public(s, lang)
    return {"error": f"Unknown service '{service_id}'", "ids": [s["id"] for s in SERVICES]}


def _public(s: Dict[str, Any], lang: str) -> Dict[str, Any]:
    return {"id": s["id"], "name": s["name"].get(lang, s["name"]["en"]), "url": s["url"], "helpline": s["helpline"],
            "keep_ready": s["need"], "steps": s["steps"], "needs_login_or_otp": s["login"],
            **({"tip": s["tip"]} if s.get("tip") else {})}


def service_for_label(text: str) -> str:
    """If the user tapped or said one of our option labels (in either language), return that service id."""
    t = (text or "").strip().lower().rstrip(".!?।")
    if not t:
        return ""
    for s in SERVICES:
        names = [n.lower() for n in s["name"].values()]
        if t in names or any(n.split(" (")[0] == t for n in names):
            return s["id"]
    return ""
