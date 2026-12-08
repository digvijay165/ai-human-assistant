"""
AI Routes
Handles AI model interactions using Ollama
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from typing import Optional, List, Dict, Any
import asyncio
import logging
import json

logger = logging.getLogger(__name__)

router = APIRouter()

# Global AI processor instance
ai_processor = None

class AIProcessor:
    """AI Processor using Ollama"""
    
    def __init__(self):
        self.client = None
        self.model = "qwen2.5:3b"
        self.initialized = False
        self.conversation_history: Dict[str, List[Dict]] = {}
        
    def initialize(self, model: str = "qwen2.5:3b"):
        """Initialize the AI client"""
        try:
            import ollama
            self.client = ollama.Client()
            self.model = model
            self.initialized = True
            logger.info(f"Ollama client initialized with model: {model}")
        except ImportError:
            logger.error("Ollama not installed. Install with: pip install ollama")
            raise
        except Exception as e:
            logger.error(f"Error initializing Ollama: {e}")
            raise
    
    def check_ollama_running(self) -> bool:
        """Check if Ollama is running"""
        try:
            import httpx
            response = httpx.get("http://localhost:11434/api/tags")
            return response.status_code == 200
        except Exception:
            return False
    
    async def generate(self, prompt: str, system: Optional[str] = None, 
                      context: Optional[List[int]] = None, 
                      conversation_id: Optional[str] = None) -> Dict[str, Any]:
        """Generate AI response"""
        if not self.initialized:
            self.initialize()
            
        if not self.check_ollama_running():
            raise Exception("Ollama is not running. Start it with: ollama serve")
            
        try:
            logger.info(f"Generating response for: {prompt[:50]}...")
            
            # Build messages with conversation history
            messages = []
            
            if system:
                messages.append({"role": "system", "content": system})
            
            # Add conversation history if available
            if conversation_id and conversation_id in self.conversation_history:
                for msg in self.conversation_history[conversation_id]:
                    messages.append(msg)
            
            # Add current prompt
            messages.append({"role": "user", "content": prompt})
            
            # Generate response
            import ollama
            response = self.client.chat(
                model=self.model,
                messages=messages,
                stream=False,
                options={
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "num_ctx": 2048
                }
            )
            
            # Extract response
            ai_response = response.get("message", {}).get("content", "")
            
            # Update conversation history
            if conversation_id:
                if conversation_id not in self.conversation_history:
                    self.conversation_history[conversation_id] = []
                
                self.conversation_history[conversation_id].append({
                    "role": "user",
                    "content": prompt
                })
                self.conversation_history[conversation_id].append({
                    "role": "assistant",
                    "content": ai_response
                })
                
                # Limit history to last 20 messages
                if len(self.conversation_history[conversation_id]) > 20:
                    self.conversation_history[conversation_id] = \
                        self.conversation_history[conversation_id][-20:]
            
            return {
                "response": ai_response,
                "model": self.model,
                "conversation_id": conversation_id,
                "status": "success"
            }
            
        except Exception as e:
            logger.error(f"AI generation error: {e}")
            raise
    
    async def generate_stream(self, prompt: str, system: Optional[str] = None,
                             conversation_id: Optional[str] = None):
        """Stream AI response"""
        if not self.initialized:
            self.initialize()
            
        if not self.check_ollama_running():
            raise Exception("Ollama is not running")
            
        try:
            logger.info(f"Streaming response for: {prompt[:50]}...")
            
            # Build messages
            messages = []
            if system:
                messages.append({"role": "system", "content": system})
            
            if conversation_id and conversation_id in self.conversation_history:
                for msg in self.conversation_history[conversation_id]:
                    messages.append(msg)
            
            messages.append({"role": "user", "content": prompt})
            
            # Stream response
            import ollama
            response = self.client.chat(
                model=self.model,
                messages=messages,
                stream=True,
                options={
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "num_ctx": 2048
                }
            )
            
            return response
            
        except Exception as e:
            logger.error(f"AI stream error: {e}")
            raise
    
    async def analyze_task(self, user_request: str, conversation_id: Optional[str] = None) -> Dict[str, Any]:
        """Analyze user request and determine required actions"""
        system_prompt = """
        You are an AI assistant that helps users complete tasks on their computer.
        Analyze the user's request and determine:
        1. What task they want to perform
        2. What information you need from them
        3. What websites/tools they need to use
        4. What steps are required
        
        Respond in JSON format with the following structure:
        {
            "task": "description of the task",
            "required_info": ["list of missing information"],
            "tools": ["list of tools/websites needed"],
            "steps": ["list of steps to complete"],
            "first_question": "first question to ask the user"
        }
        
        Be concise and specific. Only ask for essential information.
        """
        
        prompt = f"User request: {user_request}\n\nAnalyze this request and provide a structured response."
        
        result = await self.generate(prompt, system_prompt, conversation_id=conversation_id)
        
        # Try to parse JSON response
        try:
            import json
            # Extract JSON from response
            response_text = result.get("response", "")
            
            # Find JSON in response
            start = response_text.find("{")
            end = response_text.rfind("}") + 1
            
            if start >= 0 and end > start:
                json_str = response_text[start:end]
                return json.loads(json_str)
            else:
                # Return structured response
                return {
                    "task": user_request,
                    "required_info": [],
                    "tools": [],
                    "steps": [],
                    "first_question": "Can you tell me more about what you need?"
                }
        except Exception as e:
            logger.error(f"Error parsing AI response: {e}")
            return {
                "task": user_request,
                "required_info": [],
                "tools": [],
                "steps": [],
                "first_question": "Can you tell me more about what you need?"
            }
    
    def clear_conversation(self, conversation_id: str):
        """Clear conversation history"""
        if conversation_id in self.conversation_history:
            del self.conversation_history[conversation_id]
        
    def get_conversation(self, conversation_id: str) -> List[Dict]:
        """Get conversation history"""
        return self.conversation_history.get(conversation_id, [])

# Initialize processor
def get_ai_processor():
    global ai_processor
    if ai_processor is None:
        ai_processor = AIProcessor()
        try:
            ai_processor.initialize()
        except Exception as e:
            logger.warning(f"Could not initialize AI: {e}")
    return ai_processor

async def process_text_websocket(data: dict, client_id: str) -> dict:
    """Process text input from WebSocket"""
    try:
        text = data.get("text", "")
        conversation_id = data.get("conversation_id", client_id)
        system = data.get("system")
        
        if not text:
            return {
                "type": "error",
                "error": "No text provided",
                "client_id": client_id
            }
        
        processor = get_ai_processor()
        
        # Check if this is a task analysis request
        if data.get("analyze_task", False):
            result = await processor.analyze_task(text, conversation_id)
            return {
                "type": "task_analysis",
                "data": result,
                "client_id": client_id,
                "status": "success"
            }
        else:
            # Regular chat
            result = await processor.generate(text, system, conversation_id=conversation_id)
            return {
                "type": "ai_response",
                "response": result.get("response", ""),
                "conversation_id": conversation_id,
                "client_id": client_id,
                "status": "success"
            }
        
    except Exception as e:
        logger.error(f"AI WebSocket error: {e}")
        return {
            "type": "error",
            "error": str(e),
            "client_id": client_id
        }

@router.post("/chat")
async def chat(prompt: str, system: Optional[str] = None, 
                conversation_id: Optional[str] = None):
    """
    Chat with AI
    
    - **prompt**: User's message
    - **system**: System prompt (optional)
    - **conversation_id**: Conversation ID for context (optional)
    """
    try:
        if not prompt:
            raise HTTPException(status_code=400, detail="Prompt is required")
            
        processor = get_ai_processor()
        result = await processor.generate(prompt, system, conversation_id=conversation_id)
        
        return JSONResponse(content=result)
        
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/chat-stream")
async def chat_stream(prompt: str, system: Optional[str] = None,
                       conversation_id: Optional[str] = None):
    """
    Stream chat response
    
    - **prompt**: User's message
    - **system**: System prompt (optional)
    - **conversation_id**: Conversation ID for context (optional)
    """
    try:
        if not prompt:
            raise HTTPException(status_code=400, detail="Prompt is required")
            
        processor = get_ai_processor()
        response = await processor.generate_stream(prompt, system, conversation_id)
        
        async def generate():
            try:
                async for chunk in response:
                    if chunk and "message" in chunk:
                        content = chunk["message"].get("content", "")
                        yield f"data: {json.dumps({'content': content})}\n\n"
            except Exception as e:
                logger.error(f"Stream error: {e}")
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
        
        return StreamingResponse(
            generate(),
            media_type="text/event-stream"
        )
        
    except Exception as e:
        logger.error(f"Stream chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/analyze-task")
async def analyze_task(user_request: str, conversation_id: Optional[str] = None):
    """
    Analyze user request for task execution
    
    - **user_request**: User's task request
    - **conversation_id**: Conversation ID for context (optional)
    """
    try:
        if not user_request:
            raise HTTPException(status_code=400, detail="User request is required")
            
        processor = get_ai_processor()
        result = await processor.analyze_task(user_request, conversation_id)
        
        return JSONResponse(content=result)
        
    except Exception as e:
        logger.error(f"Task analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/models")
async def get_available_models():
    """Get available AI models"""
    try:
        import httpx
        response = httpx.get("http://localhost:11434/api/tags")
        
        if response.status_code == 200:
            data = response.json()
            models = []
            for model in data.get("models", []):
                models.append({
                    "name": model.get("name", ""),
                    "size": model.get("size", ""),
                    "modified_at": model.get("modified_at", ""),
                    "digest": model.get("digest", "")
                })
            return JSONResponse(content={"models": models})
        else:
            return JSONResponse(content={
                "models": [
                    {"name": "qwen2.5:3b", "size": "1.5GB", "description": "Default model"}
                ],
                "error": "Could not connect to Ollama"
            })
    except Exception as e:
        logger.error(f"Error getting models: {e}")
        return JSONResponse(content={
            "models": [
                {"name": "qwen2.5:3b", "size": "1.5GB", "description": "Default model"}
            ],
            "error": str(e)
        })

@router.post("/load-model")
async def load_model(model_name: str):
    """Load a specific AI model"""
    try:
        global ai_processor
        processor = get_ai_processor()
        processor.initialize(model_name)
        
        return JSONResponse(content={
            "status": "success",
            "model": model_name,
            "message": f"Model {model_name} loaded successfully"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str):
    """Get conversation history"""
    try:
        processor = get_ai_processor()
        history = processor.get_conversation(conversation_id)
        
        return JSONResponse(content={
            "conversation_id": conversation_id,
            "history": history
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/conversations/{conversation_id}")
async def clear_conversation(conversation_id: str):
    """Clear conversation history"""
    try:
        processor = get_ai_processor()
        processor.clear_conversation(conversation_id)
        
        return JSONResponse(content={
            "status": "success",
            "conversation_id": conversation_id,
            "message": "Conversation cleared"
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
