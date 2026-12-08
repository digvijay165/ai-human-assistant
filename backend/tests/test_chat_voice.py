import base64
import sys
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import main
from api.stt_routes import process_audio_websocket
from api.tts_routes import TTSProcessor


def test_websocket_routes_chat_and_speech():
    async def chat(data, client, send):
        return {"type": "ai_response", "response": "Hello"}

    async def tts(data, client):
        assert data["text"] == "Hello"
        return {"type": "tts_result", "audio": base64.b64encode(b"wave").decode()}

    with patch("api.work_agent.process_work_websocket", chat), patch("api.tts_routes.process_tts_websocket", tts):
        with TestClient(main.app).websocket_connect('/ws/test') as ws:
            ws.send_json({"type": "work", "text": "Hi"})
            assert ws.receive_json()["type"] == "ai_response"
            ws.send_json({"type": "tts", "text": "Hello"})
            assert ws.receive_json()["type"] == "tts_result"


def test_piper_selects_language_and_produces_wav(tmp_path):
    class FakeVoice:
        def synthesize_wav(self, text, wav):
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(22050)
            wav.writeframes(b'\\0\\0')

    processor = TTSProcessor()
    with patch.object(processor, 'initialize', return_value=FakeVoice()) as initialize:
        assert processor.synthesize('Hello').startswith(b'RIFF')
        initialize.assert_called_with('en_US-lessac-medium')
        assert processor.synthesize('नमस्ते').startswith(b'RIFF')
        initialize.assert_called_with('hi_IN-pratham-medium')


def test_audio_websocket_uses_language_detection_and_cleans_up():
    import asyncio

    class FakeSTT:
        async def transcribe_async(self, file, language):
            assert file.endswith('.webm')
            assert Path(file).read_bytes() == b'audio'
            assert language is None
            self.file = file
            return 'hello'

    stt = FakeSTT()
    with patch('api.stt_routes.get_stt_processor', return_value=stt):
        result = asyncio.run(process_audio_websocket({'audio': base64.b64encode(b'audio').decode()}, 'client'))
    assert result['text'] == 'hello'
    assert not Path(stt.file).exists()
