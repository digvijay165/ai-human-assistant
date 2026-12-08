"""
Conversation Routes
Handles complete conversation workflow
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional, Dict, Any, List
import asyncio
import logging
import uuid

logger = logging.getLogger(__name__)

router = APIRouter()

# Global conversation manager instance
conversation_manager = None

class ConversationManager:
    """Manages complete conversation workflows"""
    
    def __init__(self):
        self.conversations: Dict[str, Dict] = {}
        self.stt_processor = None
        self.tts_processor = None
        self.ai_processor = None
        self.task_executor = None
        
    def initialize(self):
        """Initialize all processors"""
        try:
            from .stt_routes import get_stt_processor
            from .tts_routes import get_tts_processor
            from .ai_routes import get_ai_processor
            from .task_routes import get_task_executor
            
            self.stt_processor = get_stt_processor()
            self.tts_processor = get_tts_processor()
            self.ai_processor = get_ai_processor()
            self.task_executor = get_task_executor()
            
            logger.info("Conversation manager initialized")
        except Exception as e:
            logger.error(f"Error initializing conversation manager: {e}")
            raise
    
    def create_conversation(self, user_id: Optional[str] = None) -> str:
        """Create a new conversation"""
        conversation_id = str(uuid.uuid4())
        
        self.conversations[conversation_id] = {
            "id": conversation_id,
            "user_id": user_id,
            "status": "active",
            "created_at": self._get_timestamp(),
            "last_activity": self._get_timestamp(),
            "messages": [],
            "context": {},
            "current_task": None
        }
        
        logger.info(f"Created conversation: {conversation_id}")
        return conversation_id
    
    def _get_timestamp(self) -> str:
        """Get current timestamp"""
        from datetime import datetime
        return datetime.now().isoformat()
    
    async def process_voice_input(self, conversation_id: str, audio_data: str, 
                                  language: str = "en") -> Dict[str, Any]:
        """Process voice input and generate response"""
        if not self.stt_processor:
            self.initialize()
            
        if conversation_id not in self.conversations:
            raise Exception(f"Conversation {conversation_id} not found")
            
        try:
            logger.info(f"Processing voice input for conversation: {conversation_id}")
            
            # Step 1: Transcribe audio
            import base64
            audio_bytes = base64.b64decode(audio_data)
            
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_audio:
                temp_audio.write(audio_bytes)
                temp_path = temp_audio.name
            
            try:
                text = await self.stt_processor.transcribe_async(temp_path, language)
                
                # Step 2: Process with AI
                conversation = self.conversations[conversation_id]
                result = await self.ai_processor.generate(
                    text,
                    conversation_id=conversation_id
                )
                
                ai_response = result.get("response", "")
                
                # Step 3: Analyze for tasks
                task_analysis = await self.ai_processor.analyze_task(text, conversation_id)
                
                # Step 4: Synthesize response
                audio_response = await self.tts_processor.synthesize_async(ai_response)
                
                import base64
                audio_base64 = base64.b64encode(audio_response).decode("utf-8")
                
                # Update conversation
                conversation["messages"].append({
                    "role": "user",
                    "content": text,
                    "type": "voice",
                    "timestamp": self._get_timestamp()
                })
                conversation["messages"].append({
                    "role": "assistant",
                    "content": ai_response,
                    "type": "voice",
                    "timestamp": self._get_timestamp()
                })
                conversation["last_activity"] = self._get_timestamp()
                conversation["context"]["last_task_analysis"] = task_analysis
                
                return {
                    "status": "success",
                    "conversation_id": conversation_id,
                    "user_text": text,
                    "ai_response": ai_response,
                    "audio": audio_base64,
                    "task_analysis": task_analysis,
                    "timestamp": self._get_timestamp()
                }
                
            finally:
                import os
                if os.path.exists(temp_path):
                    os.unlink(temp_path)
                    
        except Exception as e:
            logger.error(f"Voice processing error: {e}")
            raise
    
    async def process_text_input(self, conversation_id: str, text: str) -> Dict[str, Any]:
        """Process text input and generate response"""
        if conversation_id not in self.conversations:
            raise Exception(f"Conversation {conversation_id} not found")
            
        try:
            logger.info(f"Processing text input for conversation: {conversation_id}")
            
            # Process with AI
            result = await self.ai_processor.generate(
                text,
                conversation_id=conversation_id
            )
            
            ai_response = result.get("response", "")
            
            # Analyze for tasks
            task_analysis = await self.ai_processor.analyze_task(text, conversation_id)
            
            # Synthesize response
            audio_response = await self.tts_processor.synthesize_async(ai_response)
            
            import base64
            audio_base64 = base64.b64encode(audio_response).decode("utf-8")
            
            # Update conversation
            conversation = self.conversations[conversation_id]
            conversation["messages"].append({
                "role": "user",
                "content": text,
                "type": "text",
                "timestamp": self._get_timestamp()
            })
            conversation["messages"].append({
                "role": "assistant",
                "content": ai_response,
                "type": "voice",
                "timestamp": self._get_timestamp()
            })
            conversation["last_activity"] = self._get_timestamp()
            conversation["context"]["last_task_analysis"] = task_analysis
            
            return {
                "status": "success",
                "conversation_id": conversation_id,
                "user_text": text,
                "ai_response": ai_response,
                "audio": audio_base64,
                "task_analysis": task_analysis,
                "timestamp": self._get_timestamp()
            }
            
        except Exception as e:
            logger.error(f"Text processing error: {e}")
            raise
    
    async def execute_task(self, conversation_id: str, task_data: Dict[str, Any]) -> Dict[str, Any]:
        """Execute a task based on conversation"""
        if conversation_id not in self.conversations:
            raise Exception(f"Conversation {conversation_id} not found")
            
        try:
            logger.info(f"Executing task for conversation: {conversation_id}")
            
            conversation = self.conversations[conversation_id]
            task_type = task_data.get("type", "navigate")
            
            if task_type == "navigate":
                url = task_data.get("url", "")
                result = await self.task_executor.navigate(url)
                
            elif task_type == "fill_form":
                form_data = task_data.get("data", {})
                result = await self.task_executor.fill_form(form_data)
                
            elif task_type == "click":
                selector = task_data.get("selector", "")
                result = await self.task_executor.click_element(selector)
                
            elif task_type == "police_complaint":
                complaint_data = task_data.get("data", {})
                result = await self.task_executor.fill_police_complaint(complaint_data)
                
            else:
                result = {"status": "error", "error": f"Unknown task type: {task_type}"}
            
            # Update conversation
            conversation["current_task"] = {
                "type": task_type,
                "data": task_data,
                "result": result,
                "timestamp": self._get_timestamp()
            }
            conversation["last_activity"] = self._get_timestamp()
            
            return {
                "status": "success",
                "conversation_id": conversation_id,
                "task_type": task_type,
                "result": result,
                "timestamp": self._get_timestamp()
            }
            
        except Exception as e:
            logger.error(f"Task execution error: {e}")
            raise
    
    def get_conversation(self, conversation_id: str) -> Dict[str, Any]:
        """Get conversation details"""
        if conversation_id not in self.conversations:
            raise Exception(f"Conversation {conversation_id} not found")
            
        return self.conversations[conversation_id]
    
    def list_conversations(self, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
        """List all conversations for a user"""
        if user_id:
            return [
                conv for conv in self.conversations.values() 
                if conv.get("user_id") == user_id
            ]
        else:
            return list(self.conversations.values())
    
    def delete_conversation(self, conversation_id: str):
        """Delete a conversation"""
        if conversation_id in self.conversations:
            del self.conversations[conversation_id]
            logger.info(f"Deleted conversation: {conversation_id}")

# Initialize manager
def get_conversation_manager():
    global conversation_manager
    if conversation_manager is None:
        conversation_manager = ConversationManager()
        try:
            conversation_manager.initialize()
        except Exception as e:
            logger.warning(f"Could not initialize conversation manager: {e}")
    return conversation_manager

# Import tempfile and uuid
import tempfile
import uuid

@router.post("/start")
async def start_conversation(user_id: Optional[str] = None):
    """
    Start a new conversation
    
    - **user_id**: Optional user ID
    """
    try:
        manager = get_conversation_manager()
        conversation_id = manager.create_conversation(user_id)
        
        return JSONResponse(content={
            "status": "success",
            "conversation_id": conversation_id,
            "message": "Conversation started"
        })
    except Exception as e:
        logger.error(f"Start conversation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/voice-input")
async def voice_input(
    conversation_id: str,
    audio_data: str,
    language: str = "en"
):
    """
    Process voice input
    
    - **conversation_id**: Conversation ID
    - **audio_data**: Base64-encoded audio data
    - **language**: Language code (default: "en")
    """
    try:
        if not conversation_id or not audio_data:
            raise HTTPException(status_code=400, detail="conversation_id and audio_data are required")
            
        manager = get_conversation_manager()
        result = await manager.process_voice_input(conversation_id, audio_data, language)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Voice input error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/text-input")
async def text_input(conversation_id: str, text: str):
    """
    Process text input
    
    - **conversation_id**: Conversation ID
    - **text**: User's text input
    """
    try:
        if not conversation_id or not text:
            raise HTTPException(status_code=400, detail="conversation_id and text are required")
            
        manager = get_conversation_manager()
        result = await manager.process_text_input(conversation_id, text)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Text input error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/execute-task")
async def execute_task(conversation_id: str, task_data: Dict[str, Any]):
    """
    Execute a task
    
    - **conversation_id**: Conversation ID
    - **task_data**: Task data including type and parameters
    """
    try:
        if not conversation_id or not task_data:
            raise HTTPException(status_code=400, detail="conversation_id and task_data are required")
            
        manager = get_conversation_manager()
        result = await manager.execute_task(conversation_id, task_data)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Execute task error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/conversation/{conversation_id}")
async def get_conversation(conversation_id: str):
    """
    Get conversation details
    
    - **conversation_id**: Conversation ID
    """
    try:
        manager = get_conversation_manager()
        conversation = manager.get_conversation(conversation_id)
        
        return JSONResponse(content=conversation)
    except Exception as e:
        logger.error(f"Get conversation error: {e}")
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/conversations")
async def list_conversations(user_id: Optional[str] = None):
    """
    List conversations
    
    - **user_id**: Optional user ID to filter conversations
    """
    try:
        manager = get_conversation_manager()
        conversations = manager.list_conversations(user_id)
        
        return JSONResponse(content={
            "conversations": conversations,
            "count": len(conversations)
        })
    except Exception as e:
        logger.error(f"List conversations error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/conversation/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """
    Delete a conversation
    
    - **conversation_id**: Conversation ID
    """
    try:
        manager = get_conversation_manager()
        manager.delete_conversation(conversation_id)
        
        return JSONResponse(content={
            "status": "success",
            "conversation_id": conversation_id,
            "message": "Conversation deleted"
        })
    except Exception as e:
        logger.error(f"Delete conversation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
