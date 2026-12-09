"""
STT (Speech-to-Text) Routes
Handles audio processing and transcription
"""

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import Optional
import asyncio
import logging
import tempfile
import os
from pathlib import Path

logger = logging.getLogger(__name__)

router = APIRouter()

# Global STT processor instance
stt_processor = None

class STTProcessor:
    """Speech-to-Text Processor using Whisper"""
    
    def __init__(self):
        self.model = None
        self.device = "cpu"
        self.initialized = False
        
    def initialize(self, model_size: str = "small"):
        """Initialize the STT model"""
        try:
            import whisper
            logger.info(f"Loading Whisper model: {model_size}")
            self.model = whisper.load_model(model_size, device=self.device)
            self.initialized = True
            logger.info(f"Whisper model {model_size} loaded successfully")
        except ImportError:
            logger.error("Whisper not installed. Install with: pip install openai-whisper")
            raise
        except Exception as e:
            logger.error(f"Error loading Whisper model: {e}")
            raise
            
    def transcribe(self, audio_path: str, language: str = "en") -> str:
        """Transcribe audio file to text"""
        if not self.initialized:
            self.initialize()
            
        try:
            logger.info(f"Transcribing: {audio_path}")
            result = self.model.transcribe(
                audio_path,
                language=language,
                fp16=False,
                temperature=0.0
            )
            return result.get("text", "")
        except Exception as e:
            logger.error(f"Transcription error: {e}")
            raise
    
    async def transcribe_async(self, audio_path: str, language: str = "en") -> str:
        """Async transcription"""
        return await asyncio.to_thread(self.transcribe, audio_path, language)

# Initialize processor
def get_stt_processor():
    global stt_processor
    if stt_processor is None:
        stt_processor = STTProcessor()
        try:
            stt_processor.initialize("small")
        except Exception as e:
            logger.warning(f"Could not initialize STT: {e}")
    return stt_processor

async def process_audio_websocket(data: dict, client_id: str) -> dict:
    """Process audio data from WebSocket"""
    try:
        audio_data = data.get("audio")
        language = data.get("language") or None
        
        if not audio_data:
            return {
                "type": "error",
                "error": "No audio data provided",
                "client_id": client_id
            }
        
        # Browser MediaRecorder produces WebM/Opus; FFmpeg detects its format.
        with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as temp_audio:
            import base64
            audio_bytes = base64.b64decode(audio_data)
            temp_audio.write(audio_bytes)
            temp_path = temp_audio.name
        
        try:
            processor = get_stt_processor()
            text = await processor.transcribe_async(temp_path, language)
            
            return {
                "type": "stt_result",
                "text": text,
                "language": language,
                "client_id": client_id,
                "status": "success"
            }
        finally:
            # Clean up
            if os.path.exists(temp_path):
                os.unlink(temp_path)
                
    except Exception as e:
        logger.error(f"STT WebSocket error: {e}")
        return {
            "type": "error",
            "error": str(e),
            "client_id": client_id
        }

@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("en")
):
    """
    Transcribe audio file to text
    
    - **audio**: Audio file (WAV, MP3, etc.)
    - **language**: Language code (default: "en")
    """
    try:
        # Save uploaded file temporarily
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_audio:
            content = await audio.read()
            temp_audio.write(content)
            temp_path = temp_audio.name
        
        try:
            processor = get_stt_processor()
            text = await processor.transcribe_async(temp_path, language)
            
            return JSONResponse(content={
                "status": "success",
                "text": text,
                "language": language
            })
        finally:
            if os.path.exists(temp_path):
                os.unlink(temp_path)
                
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/transcribe-base64")
async def transcribe_base64_audio(
    audio_base64: str,
    language: str = "en"
):
    """
    Transcribe base64-encoded audio to text
    
    - **audio_base64**: Base64-encoded audio data
    - **language**: Language code (default: "en")
    """
    try:
        import base64
        
        # Decode base64
        audio_bytes = base64.b64decode(audio_base64)
        
        # Save to temp file
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_audio:
            temp_audio.write(audio_bytes)
            temp_path = temp_audio.name
        
        try:
            processor = get_stt_processor()
            text = await processor.transcribe_async(temp_path, language)
            
            return JSONResponse(content={
                "status": "success",
                "text": text,
                "language": language
            })
        finally:
            if os.path.exists(temp_path):
                os.unlink(temp_path)
                
    except Exception as e:
        logger.error(f"Base64 transcription error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/models")
async def get_available_models():
    """Get available STT models"""
    return JSONResponse(content={
        "models": [
            {"name": "tiny", "description": "Fast, low accuracy", "size": "~75MB"},
            {"name": "base", "description": "Balanced", "size": "~150MB"},
            {"name": "small", "description": "Good accuracy", "size": "~500MB"},
            {"name": "medium", "description": "Better accuracy", "size": "~1.5GB"},
            {"name": "large", "description": "Best accuracy", "size": "~3GB"}
        ],
        "current_model": "small"
    })

@router.post("/load-model")
async def load_model(model_name: str):
    """Load a specific STT model"""
    try:
        global stt_processor
        processor = get_stt_processor()
        processor.initialize(model_name)
        
        return JSONResponse(content={
            "status": "success",
            "model": model_name,
            "message": f"Model {model_name} loaded successfully"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------- voice input for the call (Groq Whisper)

_WHISPER_LANGS = {"hindi": "hi", "english": "en", "urdu": "hi", "hi": "hi", "en": "en", "ur": "hi"}
# A short example in the way people here talk nudges Whisper to write Hindi in Devanagari and English in English.
_WHISPER_PROMPT = "नमस्ते। मुझे complaint file करनी है। Please open YouTube. PAN card apply करना है।"


def _groq_transcribe(data: bytes, filename: str, language: Optional[str] = None) -> dict:
    import httpx
    from .llm import BASE_URL
    key = os.environ.get("GROQ_API_KEY", "").strip()
    if not key:
        raise RuntimeError("no_key")
    form = {"model": os.environ.get("GROQ_STT_MODEL", "whisper-large-v3-turbo"),
            "response_format": "verbose_json", "temperature": "0", "prompt": _WHISPER_PROMPT}
    if language:
        form["language"] = language
    r = httpx.post(f"{BASE_URL}/audio/transcriptions", headers={"Authorization": f"Bearer {key}"},
                   files={"file": (filename, data, "application/octet-stream")}, data=form, timeout=40)
    r.raise_for_status()
    return r.json()


def _has_urdu(text: str) -> bool:
    return any("؀" <= c <= "ۿ" for c in text)


@router.post("/listen")
async def listen(audio: UploadFile = File(...)):
    """One spoken command from the call -> text, with the language detected automatically
    (Hindi, English or a mix). Uses Groq Whisper; the browser falls back to its own speech
    recognition if this fails."""
    from .langdetect import detect_lang
    data = await audio.read()
    if len(data) < 2000:
        return {"text": "", "lang": None}
    if len(data) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Recording too long")
    name = audio.filename or "speech.webm"
    try:
        out = await asyncio.to_thread(_groq_transcribe, data, name)
        text = (out.get("text") or "").strip()
        spoken = _WHISPER_LANGS.get(str(out.get("language", "")).lower())
        # Whisper sometimes writes Hindi speech in Urdu script, or guesses a third language: redo it as Hindi.
        if _has_urdu(text) or spoken is None:
            out = await asyncio.to_thread(_groq_transcribe, data, name, "hi")
            text = (out.get("text") or "").strip()
            spoken = "hi"
    except RuntimeError:
        raise HTTPException(status_code=503, detail="Voice recognition needs GROQ_API_KEY")
    except Exception as e:
        logger.warning(f"Listen failed: {e}")
        raise HTTPException(status_code=502, detail="Voice recognition failed")
    # Whisper hallucinates these on silence.
    if text.lower().strip(" .!") in {"", "you", "thank you", "thanks for watching", "धन्यवाद", "बहुत बहुत धन्यवाद"} and len(data) < 60000:
        return {"text": "", "lang": None}
    return {"text": text, "lang": detect_lang(text, spoken or "en"), "spoken": spoken}
