"""
AI Human Assistant - Backend Server
Main FastAPI application with all endpoints
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
import asyncio
import json
import logging
from typing import Optional
from pathlib import Path

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="AI Human Assistant API",
    description="Backend server for AI Human Assistant with voice, avatar, and task automation",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import route modules
from api import (
    stt_routes,
    tts_routes,
    ai_routes,
    avatar_routes,
    task_routes,
    conversation_routes,
    work_agent,
    browser_agent
)

# Include all routers
app.include_router(stt_routes.router, prefix="/api/stt", tags=["STT"])
app.include_router(tts_routes.router, prefix="/api/tts", tags=["TTS"])
app.include_router(ai_routes.router, prefix="/api/ai", tags=["AI"])
app.include_router(avatar_routes.router, prefix="/api/avatar", tags=["Avatar"])
app.include_router(task_routes.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(conversation_routes.router, prefix="/api/conversation", tags=["Conversation"])
app.include_router(work_agent.router, prefix="/api/work", tags=["Work"])
app.include_router(browser_agent.router, prefix="/api/browser", tags=["Browser"])
app.include_router(browser_agent.demo_router, prefix="/demo", tags=["Demo"])

# WebSocket for real-time communication
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self.connection_map: dict[str, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections.append(websocket)
        self.connection_map[client_id] = websocket
        logger.info(f"Client connected: {client_id}")
    
    def disconnect(self, websocket: WebSocket, client_id: str):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        if client_id in self.connection_map:
            del self.connection_map[client_id]
        logger.info(f"Client disconnected: {client_id}")
    
    async def send_personal_message(self, message: dict, client_id: str):
        if client_id in self.connection_map:
            try:
                await self.connection_map[client_id].send_json(message)
            except Exception as e:
                logger.error(f"Error sending message to {client_id}: {e}")
    
    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error broadcasting message: {e}")

manager = ConnectionManager()

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    """WebSocket endpoint for real-time bidirectional communication"""
    await manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_json()
            logger.info(f"Received from {client_id}: {data.get('type', 'unknown')}")
            
            # Route messages based on type
            message_type = data.get("type")
            
            if message_type == "audio":
                # Handle audio data for STT
                from api.stt_routes import process_audio_websocket
                response = await process_audio_websocket(data, client_id)
                await manager.send_personal_message(response, client_id)
                
            elif message_type == "text":
                # Handle text for AI processing
                from api.ai_routes import process_text_websocket
                response = await process_text_websocket(data, client_id)
                await manager.send_personal_message(response, client_id)
                
            elif message_type in ("work", "confirm"):
                # Work assistant with tools; streams each step live, runs in the background
                # so the socket keeps receiving (e.g. TTS requests) while the AI works.
                from api.work_agent import process_work_websocket, process_confirm_websocket
                handler = process_work_websocket if message_type == "work" else process_confirm_websocket

                async def send(event, _cid=client_id):
                    await manager.send_personal_message(event, _cid)

                async def run_agent(_data=data, _cid=client_id, _handler=handler, _send=send):
                    response = await _handler(_data, _cid, _send)
                    await manager.send_personal_message(response, _cid)

                asyncio.create_task(run_agent())

            elif message_type == "tts":
                from api.tts_routes import process_tts_websocket
                response = await process_tts_websocket(data, client_id)
                await manager.send_personal_message(response, client_id)

            elif message_type == "task":
                # Handle task execution
                from api.task_routes import process_task_websocket
                response = await process_task_websocket(data, client_id)
                await manager.send_personal_message(response, client_id)
                
            elif message_type == "avatar":
                # Handle avatar control
                from api.avatar_routes import process_avatar_websocket
                response = await process_avatar_websocket(data, client_id)
                await manager.send_personal_message(response, client_id)
                
            elif message_type == "ping":
                # Heartbeat
                await manager.send_personal_message({
                    "type": "pong",
                    "timestamp": data.get("timestamp")
                }, client_id)
                
            else:
                logger.warning(f"Unknown message type: {message_type}")
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, client_id)
    except Exception as e:
        logger.error(f"WebSocket error for {client_id}: {e}")
        manager.disconnect(websocket, client_id)

# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "active_connections": len(manager.active_connections)
    }

# Root endpoint
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "AI Human Assistant API",
        "documentation": "/docs",
        "health": "/health"
    }

# The mount checks the directory at import time, before __main__ runs.
Path("static").mkdir(exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

if __name__ == "__main__":
    # Create static directory if it doesn't exist
    Path("static").mkdir(exist_ok=True)
    
    # Run the server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
        workers=1
    )
