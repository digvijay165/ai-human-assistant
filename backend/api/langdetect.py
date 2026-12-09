"""
Which language did the user use?  'hi' (Hindi, Devanagari), 'hinglish' (Hindi written in Roman letters,
often mixed with English) or 'en' (English). Fast and offline: script check plus common Hindi words.
"""
import re

# Common Hindi words as people type them in Roman letters. Kept free of real English words
# ("do", "to", "me", "the", "main") so English sentences are not mistaken for Hinglish.
HINGLISH_WORDS = {
    "hai", "hain", "hu", "hoon", "hun", "tha", "thi", "the", "kya", "kyu", "kyun", "kyon", "kaise", "kaisa", "kaisi",
    "kab", "kaha", "kahan", "kidhar", "kaun", "kon", "kitna", "kitne", "kitni", "mujhe", "mujhko", "mera", "meri",
    "mere", "hum", "humko", "hamara", "hamari", "aap", "aapka", "aapki", "aapke", "apna", "apni", "apne", "tum",
    "tumhara", "tera", "teri", "yeh", "ye", "woh", "wo", "vo", "yaha", "yahan", "waha", "wahan", "nahi", "nahin",
    "nhi", "mat", "haan", "han", "ji", "acha", "accha", "achha", "theek", "thik", "sahi", "bahut", "bohot", "bhi",
    "toh", "aur", "lekin", "par", "pe", "ko", "ka", "ki", "ke", "se", "mein", "mai", "liye", "wala", "wali", "wale",
    "karo", "karna", "karni", "karne", "kar", "kardo", "karde", "karo", "kariye", "kijiye", "dijiye", "dena", "dedo",
    "do", "chahiye", "chahte", "chahti", "batao", "bataiye", "bataye", "bolo", "boliye", "suno", "sunao", "chalao",
    "bajao", "lagao", "kholo", "khol", "band", "bhejo", "bhej", "likho", "likh", "padho", "dekho", "dikhao", "dhundo",
    "dhoondo", "jao", "aao", "gaya", "gayi", "gaye", "hua", "hui", "hue", "ho", "hoga", "hogi", "raha", "rahi",
    "rahe", "sakta", "sakti", "sakte", "abhi", "aaj", "kal", "parso", "phir", "fir", "jaldi", "dhire", "zara",
    "thoda", "sab", "kuch", "koi", "kisi", "gana", "gaana", "chitthi", "arzi", "shikayat", "naukri", "paisa",
    "paise", "bijli", "pani", "ghar", "bhai", "behen", "beta", "didi", "bhaiya", "namaste", "namaskar", "dhanyavad",
    "shukriya", "kripya", "matlab", "samjha", "samajh", "pata", "kyunki", "isliye", "agar", "jab", "tab",
}
# Words above that are also ordinary English; they only count next to clearer Hindi words.
_AMBIGUOUS = {"the", "do", "par", "pe", "band", "ho", "to", "hum", "mat", "pata", "kal", "fir", "hu", "han", "ye", "wo", "vo"}

_DEVANAGARI = re.compile(r"[ऀ-ॿ]")
_LATIN = re.compile(r"[A-Za-z]")
_WORD = re.compile(r"[a-z]+")


def detect_lang(text: str, default: str = "en") -> str:
    """Return 'hi', 'hinglish' or 'en'. Very short or unclear text keeps `default`."""
    text = (text or "").strip()
    if not text:
        return default
    dev = len(_DEVANAGARI.findall(text))
    lat = len(_LATIN.findall(text))
    if dev and dev >= lat * 0.5:
        return "hi"
    words = _WORD.findall(text.lower())
    if not words:
        return default
    strong = sum(1 for w in words if w in HINGLISH_WORDS and w not in _AMBIGUOUS)
    weak = sum(1 for w in words if w in _AMBIGUOUS)
    score = strong + (weak * 0.5 if strong else 0)
    if strong >= 2 or (strong >= 1 and score / len(words) >= 0.2) or (len(words) <= 3 and strong >= 1):
        return "hinglish"
    if len(words) <= 2 and default in ("hi", "hinglish"):
        # "ok", "next", "yes" — keep talking the way we were.
        return default
    return "en"


def ui_lang(lang: str) -> str:
    """Language for fixed UI text and service names: Hinglish users get English labels."""
    return "hi" if lang == "hi" else "en"
