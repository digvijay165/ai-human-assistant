# AI Human Assistant ("Aarav"): how to use

An AI you talk to on a video call. It listens, understands Hindi and English, asks questions,
and **does the work on a live screen you can watch**: opening websites, filling forms and preparing
documents. It always asks your permission before submitting anything.

## Start it
1. Make sure the **Ollama** app is running (model `qwen2.5:3b`).
2. Double-click **`start-assistant.bat`**.
3. In **Chrome or Edge**, open http://localhost:3000/assistant, press **Start video call** and allow the microphone.

## How a call works
- **Just speak.** With *Hands-free ON*, Aarav listens automatically after he finishes talking. Press the mic to interrupt him.
- **Hindi or English:** use the language button, or simply speak or type in Hindi. Replies and voice switch to Hindi.
- **Left side:** a 3D human avatar whose lips move with its voice, with live captions.
- **Right side ("Live Screen"):** the AI's own browser. Watch every field being filled. Each step is listed and spoken aloud.
- **Correct anything:** say "change the mobile number to …", or click the field on the live screen and type the fix yourself.
- **Permission gate:** submit, pay, confirm, register and similar buttons are **never pressed automatically**.
  You see an *Approve & submit* box. Say "yes / haan" or click Approve. Say "no / nahi" or click *Make changes* to edit.
  If the website rejects the form (for example a required field is empty), Aarav tells you honestly and asks for the missing detail.

## Try the demo
Click **🚔 File a complaint (demo)**, or say:
> "My phone was stolen. Open localhost:8000/demo/complaint"

then give your name, mobile, city, date and what happened, and say "submit it".
The demo portal is a local practice site (nothing is sent anywhere).

## Other things it can do
Leave applications, complaints and letters saved as Word files; summarising uploaded PDFs, Word or Excel files; email drafts
(opened in your mail app and never sent automatically); a to-do list and notes; web search. These are in the **My Work** tab.

## Free technologies used
| Part | Technology |
|---|---|
| Brain | Ollama + Qwen 2.5 3B (local) |
| Voice out | Piper TTS: `en_US-ryan`, `hi_IN-pratham` (local) |
| Voice in | Browser Web Speech API (`en-IN` / `hi-IN`) |
| Avatar | three.js + "facecap" 3D head with 52 facial blendshapes, lip-synced to the audio |
| Browser automation | Playwright + Chromium |
| App | FastAPI + React + Vite + Tailwind |

## Notes
- On this PC the model runs on the **CPU**, so each reply takes about 10–40 seconds. A PC with a GPU, or `OLLAMA_MODEL=qwen2.5:7b`, is faster or smarter.
- In Chrome, voice input goes through Google's speech service. Everything else stays on your PC.
- Use the AI browser for public forms. For sites that need your login (Gmail, banking), it opens them in your own browser instead.
