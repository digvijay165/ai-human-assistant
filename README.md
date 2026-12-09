# 🤖 AI Human Assistant

**An AI that doesn't just talk, but understands, guides and performs real-world digital tasks for people.**

You talk to the **AI Assistant**, a human-like AI, on a video call in **Hindi or English**. It listens, asks questions to understand
what you need, and then **does the work on a live screen you can watch**: opening websites, filling forms, and preparing
applications, complaints and other documents. He explains every step by voice, and **always asks your permission before
submitting anything important**.

The app runs on your PC. Its thinking is done by an open model on **Groq** (free tier); voice, avatar and browser automation are free, open-source and local.

---

## ✨ Features

| | |
|---|---|
| 🎥 **Video-call interface** | Left: a realistic 3D human avatar with lip-sync, blinking, eye movement and expressions. Right: the live working screen. |
| 🎤 **No typing needed** | Hands-free mode listens automatically after the AI speaks. You can still type if you prefer. |
| 🇮🇳 **Hindi + English** | Speak either language. Replies, captions and voice switch automatically (one-click toggle too). |
| 🧠 **Understands and asks** | Remembers the conversation during a task and asks only for the details that are still missing. |
| 🌐 **Real browser automation** | Opens websites, reads forms (fields, dropdowns, checkboxes, dates) and fills them with your information. |
| 👀 **Watch every action** | Live screenshots of the AI's browser, the field being filled highlighted, and a step-by-step activity list. |
| 🔊 **Explains each step by voice** | "Opening the portal… Filling in the form with your details… Submitting now." |
| ✏️ **Correct anything** | Say "change my mobile number to…", or click the field on the live screen and type the fix yourself. |
| 🛡️ **Permission before submit** | Submit, pay, confirm and register buttons are never pressed automatically. You approve by voice ("yes / haan") or button. |
| ✅ **Honest results** | If the website rejects the form (for example a required field is empty), the AI tells you so instead of claiming success. |
| 📄 **Documents and work tools** | Writes applications, letters and complaints as Word files, summarises PDF/Word/Excel files, drafts emails (never auto-sent), and keeps a to-do list and notes. |

## 🧩 Example

```
You:   My phone was stolen, I want to file a complaint.
Assistant: I'm sorry to hear that. I'm opening the complaint portal now… What's your full name, mobile number and city?
You:   Ramesh Kumar, 9876543210, Jaipur. It happened yesterday at Johari Bazaar, someone snatched it.
Assistant: Filling in the form with your details… Done. Shall I submit it?
You:   Haan, submit kar do.
       [Permission box: "Approve & submit"] → approved
Assistant: Your complaint is registered. Your reference number is DEMO-20261207-8294.
```

A local **demo complaint portal** (`/demo/complaint`) is included so you can practise safely. Nothing is sent anywhere.

## 🛠️ Tech stack

| Part | Technology |
|---|---|
| AI brain | [Groq](https://groq.com) API (free tier) running **GPT-OSS 120B** (open-weight) with tool calling (needs a key and internet) |
| Voice output | [Piper TTS](https://github.com/rhasspy/piper): `en_US-ryan-medium`, `hi_IN-pratham-medium` (offline) |
| Voice input | Browser Web Speech API (`en-IN` / `hi-IN`) |
| Avatar | [TalkingHead](https://github.com/met4citizen/TalkingHead) + three.js with a CC0 [MPFB](https://static.makehumancommunity.org/mpfb.html) human, lip-synced to the real audio |
| Browser automation | [Playwright](https://playwright.dev) + Chromium |
| Backend | FastAPI + WebSockets (Python) |
| Frontend | React + Vite + Tailwind CSS |
| Documents | python-docx, pypdf, openpyxl |

## 🚀 Getting started (Windows)

**Requirements:** Python 3.12, Node.js 18+, a free Groq API key from [console.groq.com/keys](https://console.groq.com/keys), and Chrome or Edge (for voice input).

```powershell
git clone https://github.com/digvijay165/ai-human-assistant.git
cd ai-human-assistant
.\setup.bat          # Python env, Chromium, Piper voices (~120 MB), npm packages
notepad backend\.env # paste your key after GROQ_API_KEY=
.\start-assistant.bat
```

Then open **http://localhost:3000/assistant**, press **Start video call** and allow the microphone.

<details>
<summary>Manual setup (macOS / Linux)</summary>

```bash
cd backend
python3.12 -m venv venv && source venv/bin/activate
pip install fastapi "uvicorn[standard]" python-multipart httpx pydantic python-dotenv aiofiles \
            pypdf python-docx openpyxl playwright piper-tts websockets
python -m playwright install chromium

# Piper voices
mkdir -p voices && cd voices
H=https://huggingface.co/rhasspy/piper-voices/resolve/main
for v in en/en_US/ryan/medium/en_US-ryan-medium hi/hi_IN/pratham/medium/hi_IN-pratham-medium; do
  curl -LO $H/$v.onnx && curl -LO $H/$v.onnx.json; done
cd ..
cp .env.example .env   # then put your key after GROQ_API_KEY=
uvicorn main:app --host 127.0.0.1 --port 8000

# in a second terminal
cd frontend && npm install && npm run dev
```
</details>

See **[HOW_TO_USE.md](HOW_TO_USE.md)** for a full user guide.

## ⚙️ Configuration

Settings go in `backend/.env` (copy `backend/.env.example`). Never commit that file.

| Environment variable | Default | Purpose |
|---|---|---|
| `GROQ_API_KEY` | (required) | Your Groq API key from console.groq.com |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Groq model to use. If it is retired, a supported one is picked automatically |
| `WORK_DIR` | `~/Documents/AI Assistant Work` | Where documents, notes and the to-do list are saved |
| `PIPER_VOICES_DIR` | `backend/voices` | Location of the Piper voice files |

## 📦 Project structure

```
backend/
  main.py                  FastAPI app + WebSocket (/ws/{client_id})
  api/work_agent.py        The AI agent: tools, Hindi/English prompts, step narration, permission flow
  api/browser_agent.py     Playwright browser, form reader, live screenshots, approval gate, demo portal
  api/tts_routes.py        Piper text-to-speech (/api/tts/speak)
frontend/
  src/pages/CallPage.jsx   Video-call UI (avatar, captions, hands-free voice, transcript)
  src/components/Avatar3D.jsx    3D avatar with lip sync
  src/components/LiveScreen.jsx  Live working screen + Approve / Make changes
  src/components/WorkPanel.jsx   To-do list and documents
  src/lib/voice.js         Speech queue (Piper + fallback) and speech recognition
setup.bat / start-assistant.bat
```

## 🔌 Main API

| Endpoint | Description |
|---|---|
| `WS /ws/{client_id}` | `{"type":"work","text","lang"}` runs the agent and streams `step` / `step_done` events, then `ai_response`. `{"type":"confirm","approved"}` approves or rejects a pending submit. |
| `GET /api/browser/screenshot`, `GET /api/browser/state` | Live screen frame and status (URL, pending approval) |
| `POST /api/browser/click?x=&y=`, `POST /api/browser/type?text=&key=` | User corrections on the live screen |
| `GET /api/tts/speak?text=&lang=` | WAV speech (English / Hindi) |
| `GET/POST /api/work/tasks`, `GET /api/work/documents`, `POST /api/work/upload` | To-dos, documents, file upload |
| `GET /demo/complaint` | Demo complaint portal for practice |

## 🔒 Safety

- Important actions (submit, pay, confirm, register, delete…) always need the user's approval.
- Email drafts open in your mail app and are never sent automatically.
- File access is limited to the work folder, and only whitelisted desktop apps can be opened.
- For sites that need your login (Gmail, banking), the AI opens them in **your own browser** instead of its automated one.

## ⚠️ Limitations

- Groq needs an internet connection. The free tier has rate limits; heavy use may hit them for a minute.
- What you say, and the text of pages the AI reads, is sent to Groq to get the answer. Voice input in Chrome uses Google's speech service. Documents, voice output and the browser stay on your PC.
- It needs a local machine (Chromium, WebSockets), so it can't run on serverless hosts like Vercel.

## 🙏 Credits

- Based on the original [face-ai](https://github.com/Vanshkhandelwal28/face-ai) project.
- 3D head model: "facecap" from the [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf) (Face Cap by Bannaflak).
- Voices: [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices).
