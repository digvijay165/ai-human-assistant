"""
Avatar Routes
Handles avatar control and animation
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from typing import Optional
import asyncio
import logging
import json
import base64
from pathlib import Path

logger = logging.getLogger(__name__)

router = APIRouter()

# Global avatar controller instance
avatar_controller = None

class AvatarController:
    """Avatar Controller for animation and lip-sync"""
    
    def __init__(self):
        self.avatar_model = "default"
        self.expressions = {
            "neutral": self._get_default_expression(),
            "happy": self._get_happy_expression(),
            "sad": self._get_sad_expression(),
            "angry": self._get_angry_expression(),
            "surprised": self._get_surprised_expression(),
            "thinking": self._get_thinking_expression()
        }
        self.current_expression = "neutral"
        self.mouth_open = 0.0
        self.blink_state = False
        self.initialized = False
        
    def _get_default_expression(self):
        return {
            "mouth": 0.0,
            "eyes": "open",
            "eyebrows": "neutral",
            "head_tilt": 0.0
        }
    
    def _get_happy_expression(self):
        return {
            "mouth": 0.5,
            "eyes": "open",
            "eyebrows": "raised",
            "head_tilt": 0.0
        }
    
    def _get_sad_expression(self):
        return {
            "mouth": -0.3,
            "eyes": "open",
            "eyebrows": "frowned",
            "head_tilt": -0.1
        }
    
    def _get_angry_expression(self):
        return {
            "mouth": -0.2,
            "eyes": "narrow",
            "eyebrows": "frowned",
            "head_tilt": 0.0
        }
    
    def _get_surprised_expression(self):
        return {
            "mouth": 0.8,
            "eyes": "wide",
            "eyebrows": "raised",
            "head_tilt": 0.0
        }
    
    def _get_thinking_expression(self):
        return {
            "mouth": 0.1,
            "eyes": "half",
            "eyebrows": "furrowed",
            "head_tilt": 0.1
        }
    
    def initialize(self, model: str = "default"):
        """Initialize the avatar controller"""
        self.avatar_model = model
        self.initialized = True
        logger.info(f"Avatar controller initialized with model: {model}")
    
    def set_expression(self, expression: str):
        """Set avatar expression"""
        if expression in self.expressions:
            self.current_expression = expression
            logger.info(f"Avatar expression set to: {expression}")
        else:
            logger.warning(f"Unknown expression: {expression}")
    
    def set_mouth_position(self, position: float):
        """Set mouth position for lip-sync (0.0 to 1.0)"""
        self.mouth_open = max(0.0, min(1.0, position))
    
    def blink(self):
        """Make avatar blink"""
        self.blink_state = not self.blink_state
    
    def get_state(self) -> dict:
        """Get current avatar state"""
        expression = self.expressions.get(self.current_expression, self.expressions["neutral"])
        
        return {
            "model": self.avatar_model,
            "expression": self.current_expression,
            "mouth_open": self.mouth_open,
            "blink": self.blink_state,
            "details": expression
        }
    
    def generate_frame(self, text: Optional[str] = None) -> bytes:
        """Generate avatar frame based on current state and text"""
        # This is a simplified version
        # In a real implementation, this would render the avatar using a library like OpenCV or Pygame
        
        # For now, return a simple JSON representation
        state = self.get_state()
        
        # Add lip-sync based on text
        if text:
            # Simple lip-sync: open mouth more for vowels
            vowels = "aeiouAEIOU"
            vowel_count = sum(1 for char in text if char in vowels)
            self.mouth_open = min(1.0, vowel_count / 3.0)
            state["mouth_open"] = self.mouth_open
        
        return json.dumps(state).encode()
    
    async def generate_frame_async(self, text: Optional[str] = None) -> bytes:
        """Async frame generation"""
        return await asyncio.to_thread(self.generate_frame, text)

# Initialize controller
def get_avatar_controller():
    global avatar_controller
    if avatar_controller is None:
        avatar_controller = AvatarController()
        try:
            avatar_controller.initialize()
        except Exception as e:
            logger.warning(f"Could not initialize avatar: {e}")
    return avatar_controller

async def process_avatar_websocket(data: dict, client_id: str) -> dict:
    """Process avatar control from WebSocket"""
    try:
        action = data.get("action")
        text = data.get("text")
        
        controller = get_avatar_controller()
        
        if action == "speak":
            # Generate frame with lip-sync
            frame_data = await controller.generate_frame_async(text)
            return {
                "type": "avatar_frame",
                "frame": frame_data.decode(),
                "text": text,
                "client_id": client_id,
                "status": "success"
            }
        elif action == "expression":
            expression = data.get("expression", "neutral")
            controller.set_expression(expression)
            return {
                "type": "avatar_state",
                "state": controller.get_state(),
                "client_id": client_id,
                "status": "success"
            }
        elif action == "blink":
            controller.blink()
            return {
                "type": "avatar_state",
                "state": controller.get_state(),
                "client_id": client_id,
                "status": "success"
            }
        else:
            return {
                "type": "avatar_state",
                "state": controller.get_state(),
                "client_id": client_id,
                "status": "success"
            }
        
    except Exception as e:
        logger.error(f"Avatar WebSocket error: {e}")
        return {
            "type": "error",
            "error": str(e),
            "client_id": client_id
        }

@router.post("/speak")
async def avatar_speak(text: str):
    """
    Generate avatar speaking animation
    
    - **text**: Text the avatar is speaking
    """
    try:
        controller = get_avatar_controller()
        frame_data = await controller.generate_frame_async(text)
        
        return JSONResponse(content={
            "status": "success",
            "frame": frame_data.decode(),
            "text": text
        })
    except Exception as e:
        logger.error(f"Avatar speak error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/expression")
async def set_expression(expression: str):
    """
    Set avatar expression
    
    - **expression**: Expression name (neutral, happy, sad, angry, surprised, thinking)
    """
    try:
        controller = get_avatar_controller()
        controller.set_expression(expression)
        
        return JSONResponse(content={
            "status": "success",
            "expression": expression,
            "state": controller.get_state()
        })
    except Exception as e:
        logger.error(f"Expression error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/state")
async def get_state():
    """Get current avatar state"""
    try:
        controller = get_avatar_controller()
        return JSONResponse(content=controller.get_state())
    except Exception as e:
        logger.error(f"State error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/expressions")
async def get_available_expressions():
    """Get available avatar expressions"""
    try:
        controller = get_avatar_controller()
        expressions = list(controller.expressions.keys())
        
        return JSONResponse(content={
            "expressions": expressions,
            "current": controller.current_expression
        })
    except Exception as e:
        logger.error(f"Expressions error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/blink")
async def blink():
    """Make avatar blink"""
    try:
        controller = get_avatar_controller()
        controller.blink()
        
        return JSONResponse(content={
            "status": "success",
            "state": controller.get_state()
        })
    except Exception as e:
        logger.error(f"Blink error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/models")
async def get_available_models():
    """Get available avatar models"""
    return JSONResponse(content={
        "models": [
            {"name": "default", "description": "Simple 2D avatar"},
            {"name": "realistic", "description": "Realistic human avatar"},
            {"name": "anime", "description": "Anime-style avatar"},
            {"name": "cartoon", "description": "Cartoon avatar"}
        ],
        "current_model": "default"
    })

@router.post("/load-model")
async def load_model(model_name: str):
    """Load a specific avatar model"""
    try:
        global avatar_controller
        controller = get_avatar_controller()
        controller.initialize(model_name)
        
        return JSONResponse(content={
            "status": "success",
            "model": model_name,
            "message": f"Model {model_name} loaded successfully"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
