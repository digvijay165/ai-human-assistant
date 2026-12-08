"""
TTS (Text-to-Speech) Routes
Handles text synthesis and voice generation
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from typing import Optional
import asyncio
import logging
import tempfile
import os
from pathlib import Path

logger = logging.getLogger(__name__)

router = APIRouter()

# Global TTS processor instance
tts_processor = None

class TTSProcessor:
    """Synthesize speech with locally installed Piper ONNX voice files."""

    VOICES = {
        "en_US-ryan-medium": "English",
        "hi_IN-pratham-medium": "Hindi",
    }

    def __init__(self):
        self.voices_dir = Path(os.environ.get("PIPER_VOICES_DIR", Path(__file__).resolve().parent.parent / "voices"))
        self.available_voices = {name: {"language": language} for name, language in self.VOICES.items()}
        self._loaded = {}
        self.model = None

    def initialize(self, voice: str = "en_US-ryan-medium"):
        if voice not in self.VOICES:
            raise ValueError(f"Unsupported voice: {voice}")
        model_path = self.voices_dir / f"{voice}.onnx"
        config_path = Path(str(model_path) + ".json")
        if not model_path.is_file() or not config_path.is_file():
            raise FileNotFoundError(f"Missing Piper voice files: {model_path} and {config_path}. See VOICE_SETUP.md.")
        if voice not in self._loaded:
            from piper import PiperVoice  # noqa
            self._loaded[voice] = PiperVoice.load(model_path, config_path=config_path)
        self.model = voice
        return self._loaded[voice]

    def synthesize(self, text: str, voice: Optional[str] = None, output_path: Optional[str] = None) -> bytes:
        import io
        import wave
        # Prefer the Hindi model for Devanagari responses, otherwise English.
        voice = voice or ("hi_IN-pratham-medium" if any("\u0900" <= c <= "\u097f" for c in text) else "en_US-ryan-medium")
        piper_voice = self.initialize(voice)
        buffer = io.BytesIO()
        with wave.open(buffer, "wb") as wav_file:
            piper_voice.synthesize_wav(text, wav_file)
        audio_data = buffer.getvalue()
        if output_path:
            Path(output_path).write_bytes(audio_data)
        return audio_data

    async def synthesize_async(self, text: str, voice: Optional[str] = None) -> bytes:
        return await asyncio.to_thread(self.synthesize, text, voice)


def get_tts_processor():
    global tts_processor
    if tts_processor is None:
        tts_processor = TTSProcessor()
    return tts_processor

async def process_tts_websocket(data: dict, client_id: str) -> dict:
    """Process TTS request from WebSocket"""
    try:
        text = data.get("text", "")
        voice = data.get("voice") or None
        
        if not text:
            return {
                "type": "error",
                "error": "No text provided",
                "client_id": client_id
            }
        
        processor = get_tts_processor()
        audio_bytes = await processor.synthesize_async(text, voice)
        
        import base64
        audio_base64 = base64.b64encode(audio_bytes).decode("utf-8")
        
        return {
            "type": "tts_result",
            "audio": audio_base64,
            "text": text,
            "voice": voice,
            "client_id": client_id,
            "status": "success"
        }
        
    except Exception as e:
        logger.error(f"TTS WebSocket error: {e}")
        return {
            "type": "error",
            "error": str(e),
            "client_id": client_id
        }

@router.post("/synthesize")
async def synthesize_speech(text: str, voice: Optional[str] = None):
    """
    Synthesize text to speech
    
    - **text**: Text to synthesize
    - **voice**: Voice model name (optional)
    """
    try:
        if not text:
            raise HTTPException(status_code=400, detail="Text is required")
            
        processor = get_tts_processor()
        audio_bytes = await processor.synthesize_async(text, voice)
        
        return JSONResponse(content={
            "status": "success",
            "audio": audio_bytes.hex(),  # Return as hex for simplicity
            "text": text,
            "voice": voice or "default"
        })
        
    except Exception as e:
        logger.error(f"Synthesis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/synthesize-base64")
async def synthesize_base64(text: str, voice: Optional[str] = None):
    """
    Synthesize text to speech and return as base64
    
    - **text**: Text to synthesize
    - **voice**: Voice model name (optional)
    """
    try:
        if not text:
            raise HTTPException(status_code=400, detail="Text is required")
            
        processor = get_tts_processor()
        audio_bytes = await processor.synthesize_async(text, voice)
        
        import base64
        audio_base64 = base64.b64encode(audio_bytes).decode("utf-8")
        
        return JSONResponse(content={
            "status": "success",
            "audio": audio_base64,
            "text": text,
            "voice": voice or "default"
        })
        
    except Exception as e:
        logger.error(f"Base64 synthesis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/synthesize-stream")
async def synthesize_stream(text: str, voice: Optional[str] = None):
    """
    Stream synthesized speech
    
    - **text**: Text to synthesize
    - **voice**: Voice model name (optional)
    """
    try:
        if not text:
            raise HTTPException(status_code=400, detail="Text is required")
            
        processor = get_tts_processor()
        audio_bytes = await processor.synthesize_async(text, voice)
        
        return StreamingResponse(
            content=[audio_bytes],
            media_type="audio/wav"
        )
        
    except Exception as e:
        logger.error(f"Stream synthesis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/voices")
async def get_available_voices():
    """Get available TTS voices"""
    try:
        processor = get_tts_processor()
        return JSONResponse(content={
            "voices": processor.available_voices,
            "current_voice": processor.model
        })
    except Exception as e:
        logger.error(f"Error getting voices: {e}")
        return JSONResponse(content={
            "voices": {},
            "error": str(e)
        })

@router.post("/load-voice")
async def load_voice(voice_name: str):
    """Load a specific TTS voice"""
    try:
        global tts_processor
        processor = get_tts_processor()
        processor.initialize(voice_name)
        
        return JSONResponse(content={
            "status": "success",
            "voice": voice_name,
            "message": f"Voice {voice_name} loaded successfully"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/speak")
async def speak(text: str, lang: Optional[str] = None):
    """Return WAV audio directly (used by the avatar for lip-sync). lang: 'hi' or 'en'."""
    from fastapi.responses import Response
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text is required")
    voice = None
    if lang == "hi" or any("ऀ" <= c <= "ॿ" for c in text):
        voice = "hi_IN-pratham-medium"
    try:
        audio = await get_tts_processor().synthesize_async(text[:1200], voice)
    except Exception as e:
        logger.error(f"Speak error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    return Response(content=audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})
