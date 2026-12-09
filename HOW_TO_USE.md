# AI Human Assistant: how to use

An AI you talk to on a video call. It listens, understands Hindi and English, asks questions,
and **does the work on a live screen you can watch**: opening websites, filling forms and preparing
documents. It always asks your permission before submitting anything.

## Start it
1. Make sure `backend\.env` has your Groq key after `GROQ_API_KEY=` (free at https://console.groq.com/keys), and the PC is online.
2. Double-click **`start-assistant.bat`**.
3. In **Chrome or Edge**, open http://localhost:3000/assistant, press **Start video call** and allow the microphone.

## How a call works
- **Just speak.** With *Hands-free ON*, the AI Assistant listens automatically after it finishes talking. Press the mic to interrupt it.
- **Hindi or English:** use the language button, or simply speak or type in Hindi. Replies and voice switch to Hindi.
- **Left side:** a 3D human avatar whose lips move with its voice, with live captions.
- **Right side ("Live Screen"):** the AI's own browser. Watch every field being filled. Each step is listed and spoken aloud.
- **Correct anything:** say "change the mobile number to …", or click the field on the live screen and type the fix yourself.
- **Permission gate:** submit, pay, confirm, register and similar buttons are **never pressed automatically**.
  You see an *Approve & submit* box. Say "yes / haan" or click Approve. Say "no / nahi" or click *Make changes* to edit.
  If the website rejects the form (for example a required field is empty), the AI Assistant tells you honestly and asks for the missing detail.

## Try the demo
Click **🚔 File a complaint (demo)**, or say:
> "My phone was stolen. Open localhost:8000/demo/complaint"

then give your name, mobile, city, date and what happened, and say "submit it".
The demo portal is a local practice site (nothing is sent anywhere).

## Other things it can do
Leave applications, complaints and letters saved as Word files; summarising uploaded PDFs, Word or Excel files; email drafts
(opened in your mail app and never sent automatically); a to-do list and notes; web search. These are in the **My Work** tab.

## Technologies used
| Part | Technology |
|---|---|
| Brain | GPT-OSS 120B on Groq (online, free tier) |
| Voice out | Piper TTS: `en_US-ryan`, `hi_IN-pratham` (local) |
| Voice in | Browser Web Speech API (`en-IN` / `hi-IN`) |
| Avatar | TalkingHead + three.js with a CC0 MPFB 3D human, lip-synced to the audio |
| Browser automation | Playwright + Chromium |
| App | FastAPI + React + Vite + Tailwind |

## Notes
- Groq is very fast, so replies usually take a few seconds. Change the model with `GROQ_MODEL` in `backend\.env`.
- What you say and the pages the AI reads are sent to Groq. In Chrome, voice input goes through Google's speech service. Documents, voice output and the browser stay on your PC.
- Use the AI browser for public forms. For sites that need your login (Gmail, banking), it opens them in your own browser instead.
