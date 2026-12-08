# Windows: chat and voice setup

The backend uses Ollama for chat, OpenAI Whisper for speech recognition, and Piper for local text-to-speech. The voice models are downloaded separately and are not included in the repository. These commands assume the project is at `C:\Users\vansh\face-ai`; change that path if necessary.

## Start with text chat

Start Ollama and make sure `ollama list` includes `qwen2.5:1.5b`. Start the backend in its own PowerShell window:

```powershell
cd C:\Users\vansh\face-ai\backend
.\venv\Scripts\python.exe main.py
```

In another PowerShell window, start the frontend:

```powershell
cd C:\Users\vansh\face-ai\frontend
npm.cmd run dev
```

Open `http://localhost:3000/assistant` and send a text message. Before voice setup, a missing Piper voice error may appear after the text reply. Chat can still work.

## Speech recognition

In a new PowerShell window, install the correct Whisper Python package (the unrelated package named `whisper` does not provide OpenAI Whisper):

```powershell
cd C:\Users\vansh\face-ai\backend
.\venv\Scripts\python.exe -m pip uninstall -y whisper
.\venv\Scripts\python.exe -m pip install openai-whisper
```

Install FFmpeg, which Whisper needs to decode microphone recordings:

```powershell
winget install --id Gyan.FFmpeg --exact
```

After installation, close and reopen the backend terminal so its PATH is refreshed, and check `ffmpeg -version` before restarting `main.py`. If FFmpeg was already installed, do not reinstall it. Whisper will download its multilingual `small` model on first use; this can take time and disk space. It uses CPU and can be slow. Click the microphone to start recording and click it again to stop; the app sends the recording for transcription. Language detection is automatic. Microphone access must be allowed in the browser.

If Whisper installation fails, share the full error; the installed Python version and its dependencies may need adjustment.

## Spoken replies with Piper

In PowerShell, install Piper and create the voice directory:

```powershell
cd C:\Users\vansh\face-ai\backend
.\venv\Scripts\python.exe -m pip install "piper-tts>=1.3.0,<2"
New-Item -ItemType Directory -Force voices
```

Download both the model and config for each voice. The ONNX files are about 60 MB each:

```powershell
curl.exe -L --fail "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx" -o voices/en_US-lessac-medium.onnx
curl.exe -L --fail "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json" -o voices/en_US-lessac-medium.onnx.json
curl.exe -L --fail "https://huggingface.co/rhasspy/piper-voices/resolve/main/hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx" -o voices/hi_IN-pratham-medium.onnx
curl.exe -L --fail "https://huggingface.co/rhasspy/piper-voices/resolve/main/hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx.json" -o voices/hi_IN-pratham-medium.onnx.json
```

Restart the backend after installing packages. Replies containing Devanagari characters use the Hindi voice; other replies use English. Mixed-language and Romanized Hindi may not be spoken correctly. Browser audio playback can also be blocked until you interact with the page. Check model cards for licensing and attribution, especially for uses beyond a non-commercial exhibition: [Hindi Pratham model card](https://huggingface.co/rhasspy/piper-voices/blob/main/hi/hi_IN/pratham/medium/MODEL_CARD) and [English Lessac model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/medium/MODEL_CARD).

This setup does not establish that browser automation, live workspace, lip-sync, or automatic form submission is complete. Review any real-world form before submitting it.
