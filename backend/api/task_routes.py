"""
Task Routes
Handles task execution and browser automation
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional, List, Dict, Any
import asyncio
import logging
import json
import tempfile
import os
from pathlib import Path

logger = logging.getLogger(__name__)

router = APIRouter()

# Global task executor instance
task_executor = None

class TaskExecutor:
    """Task Executor for browser automation and form filling"""
    
    def __init__(self):
        self.browser = None
        self.context = None
        self.page = None
        self.initialized = False
        self.screenshot_path = None
        
    async def initialize(self):
        """Initialize the browser"""
        try:
            from playwright.async_api import async_playwright
            self.playwright = async_playwright()
            self.browser = await self.playwright.chromium.launch(headless=False)
            self.context = await self.browser.new_context(
                viewport={"width": 1280, "height": 720}
            )
            self.page = await self.context.new_page()
            self.initialized = True
            logger.info("Browser initialized for task execution")
        except ImportError:
            logger.error("Playwright not installed. Install with: pip install playwright")
            raise
        except Exception as e:
            logger.error(f"Error initializing browser: {e}")
            raise
    
    async def close(self):
        """Close the browser"""
        if self.browser:
            await self.browser.close()
            self.initialized = False
            logger.info("Browser closed")
    
    async def navigate(self, url: str) -> dict:
        """Navigate to a URL"""
        if not self.initialized:
            await self.initialize()
            
        try:
            logger.info(f"Navigating to: {url}")
            await self.page.goto(url, wait_until="domcontentloaded")
            
            # Take screenshot
            self.screenshot_path = f"screenshot_{int(time.time())}.png"
            await self.page.screenshot(path=self.screenshot_path)
            
            return {
                "status": "success",
                "url": url,
                "title": await self.page.title(),
                "screenshot": self.screenshot_path
            }
        except Exception as e:
            logger.error(f"Navigation error: {e}")
            raise
    
    async def fill_form(self, form_data: Dict[str, str]) -> dict:
        """Fill a form with provided data"""
        if not self.initialized:
            await self.initialize()
            
        try:
            logger.info(f"Filling form with {len(form_data)} fields")
            
            results = []
            for field_name, value in form_data.items():
                try:
                    # Try different selector strategies
                    selectors = [
                        f"[name='{field_name}']",
                        f"[id='{field_name}']",
                        f"[placeholder*='{field_name}']",
                        f"text={field_name}",
                        f"[aria-label='{field_name}']"
                    ]
                    
                    filled = False
                    for selector in selectors:
                        try:
                            element = await self.page.query_selector(selector)
                            if element:
                                await element.fill(value)
                                filled = True
                                results.append({
                                    "field": field_name,
                                    "value": value,
                                    "status": "success",
                                    "selector": selector
                                })
                                break
                        except Exception:
                            continue
                    
                    if not filled:
                        results.append({
                            "field": field_name,
                            "value": value,
                            "status": "failed",
                            "error": "Field not found"
                        })
                        
                except Exception as e:
                    results.append({
                        "field": field_name,
                        "value": value,
                        "status": "error",
                        "error": str(e)
                    })
            
            # Take screenshot
            self.screenshot_path = f"screenshot_{int(time.time())}.png"
            await self.page.screenshot(path=self.screenshot_path)
            
            return {
                "status": "success",
                "results": results,
                "screenshot": self.screenshot_path
            }
            
        except Exception as e:
            logger.error(f"Form filling error: {e}")
            raise
    
    async def click_element(self, selector: str) -> dict:
        """Click an element"""
        if not self.initialized:
            await self.initialize()
            
        try:
            logger.info(f"Clicking element: {selector}")
            element = await self.page.query_selector(selector)
            
            if element:
                await element.click()
                
                # Take screenshot
                self.screenshot_path = f"screenshot_{int(time.time())}.png"
                await self.page.screenshot(path=self.screenshot_path)
                
                return {
                    "status": "success",
                    "selector": selector,
                    "screenshot": self.screenshot_path
                }
            else:
                return {
                    "status": "failed",
                    "selector": selector,
                    "error": "Element not found"
                }
        except Exception as e:
            logger.error(f"Click error: {e}")
            return {
                "status": "error",
                "selector": selector,
                "error": str(e)
            }
    
    async def execute_script(self, script: str) -> dict:
        """Execute JavaScript on the page"""
        if not self.initialized:
            await self.initialize()
            
        try:
            logger.info("Executing JavaScript")
            result = await self.page.evaluate(script)
            
            return {
                "status": "success",
                "result": result
            }
        except Exception as e:
            logger.error(f"Script execution error: {e}")
            return {
                "status": "error",
                "error": str(e)
            }
    
    async def get_page_content(self) -> dict:
        """Get current page content"""
        if not self.initialized:
            await self.initialize()
            
        try:
            content = await self.page.content()
            title = await self.page.title()
            url = self.page.url
            
            # Take screenshot
            self.screenshot_path = f"screenshot_{int(time.time())}.png"
            await self.page.screenshot(path=self.screenshot_path)
            
            return {
                "status": "success",
                "url": url,
                "title": title,
                "content": content[:10000],  # Limit content size
                "screenshot": self.screenshot_path
            }
        except Exception as e:
            logger.error(f"Content retrieval error: {e}")
            raise
    
    async def take_screenshot(self) -> dict:
        """Take a screenshot of the current page"""
        if not self.initialized:
            await self.initialize()
            
        try:
            self.screenshot_path = f"screenshot_{int(time.time())}.png"
            await self.page.screenshot(path=self.screenshot_path)
            
            # Read screenshot as base64
            with open(self.screenshot_path, "rb") as f:
                screenshot_data = f.read()
            
            import base64
            screenshot_base64 = base64.b64encode(screenshot_data).decode("utf-8")
            
            return {
                "status": "success",
                "screenshot": screenshot_base64,
                "path": self.screenshot_path
            }
        except Exception as e:
            logger.error(f"Screenshot error: {e}")
            raise
    
    async def fill_police_complaint(self, complaint_data: Dict[str, str]) -> dict:
        """Example: Fill a police complaint form"""
        if not self.initialized:
            await self.initialize()
            
        try:
            logger.info("Filling police complaint form")
            
            # Navigate to police complaint portal (example URL)
            await self.page.goto("https://example.com/police-complaint", wait_until="domcontentloaded")
            
            # Fill complaint details
            await self.page.fill("[name='complaint_type']", complaint_data.get("type", "theft"))
            await self.page.fill("[name='description']", complaint_data.get("description", ""))
            await self.page.fill("[name='date']", complaint_data.get("date", ""))
            await self.page.fill("[name='time']", complaint_data.get("time", ""))
            await self.page.fill("[name='location']", complaint_data.get("location", ""))
            
            # Fill personal details
            await self.page.fill("[name='name']", complaint_data.get("name", ""))
            await self.page.fill("[name='phone']", complaint_data.get("phone", ""))
            await self.page.fill("[name='email']", complaint_data.get("email", ""))
            await self.page.fill("[name='address']", complaint_data.get("address", ""))
            
            # Take screenshot
            self.screenshot_path = f"screenshot_{int(time.time())}.png"
            await self.page.screenshot(path=self.screenshot_path)
            
            return {
                "status": "success",
                "message": "Police complaint form filled",
                "screenshot": self.screenshot_path
            }
            
        except Exception as e:
            logger.error(f"Police complaint error: {e}")
            raise

# Initialize executor
def get_task_executor():
    global task_executor
    if task_executor is None:
        task_executor = TaskExecutor()
    return task_executor

async def process_task_websocket(data: dict, client_id: str) -> dict:
    """Process task execution from WebSocket"""
    try:
        action = data.get("action")
        
        executor = get_task_executor()
        
        if action == "navigate":
            url = data.get("url", "")
            if not url:
                return {
                    "type": "error",
                    "error": "URL is required",
                    "client_id": client_id
                }
            result = await executor.navigate(url)
            return {
                "type": "task_result",
                "action": "navigate",
                "data": result,
                "client_id": client_id,
                "status": "success"
            }
        elif action == "fill_form":
            form_data = data.get("form_data", {})
            result = await executor.fill_form(form_data)
            return {
                "type": "task_result",
                "action": "fill_form",
                "data": result,
                "client_id": client_id,
                "status": "success"
            }
        elif action == "click":
            selector = data.get("selector", "")
            if not selector:
                return {
                    "type": "error",
                    "error": "Selector is required",
                    "client_id": client_id
                }
            result = await executor.click_element(selector)
            return {
                "type": "task_result",
                "action": "click",
                "data": result,
                "client_id": client_id,
                "status": "success"
            }
        elif action == "screenshot":
            result = await executor.take_screenshot()
            return {
                "type": "task_result",
                "action": "screenshot",
                "data": result,
                "client_id": client_id,
                "status": "success"
            }
        elif action == "execute":
            script = data.get("script", "")
            result = await executor.execute_script(script)
            return {
                "type": "task_result",
                "action": "execute",
                "data": result,
                "client_id": client_id,
                "status": "success"
            }
        else:
            return {
                "type": "error",
                "error": f"Unknown action: {action}",
                "client_id": client_id
            }
        
    except Exception as e:
        logger.error(f"Task WebSocket error: {e}")
        return {
            "type": "error",
            "error": str(e),
            "client_id": client_id
        }

# Import time for screenshots
import time

@router.post("/navigate")
async def navigate(url: str):
    """
    Navigate to a URL
    
    - **url**: URL to navigate to
    """
    try:
        if not url:
            raise HTTPException(status_code=400, detail="URL is required")
            
        executor = get_task_executor()
        result = await executor.navigate(url)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Navigation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/fill-form")
async def fill_form(form_data: Dict[str, str]):
    """
    Fill a form with provided data
    
    - **form_data**: Dictionary of field names and values
    """
    try:
        if not form_data:
            raise HTTPException(status_code=400, detail="Form data is required")
            
        executor = get_task_executor()
        result = await executor.fill_form(form_data)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Form filling error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/click")
async def click_element(selector: str):
    """
    Click an element on the page
    
    - **selector**: CSS selector for the element
    """
    try:
        if not selector:
            raise HTTPException(status_code=400, detail="Selector is required")
            
        executor = get_task_executor()
        result = await executor.click_element(selector)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Click error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/screenshot")
async def get_screenshot():
    """Take a screenshot of the current page"""
    try:
        executor = get_task_executor()
        result = await executor.take_screenshot()
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Screenshot error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/execute")
async def execute_script(script: str):
    """
    Execute JavaScript on the page
    
    - **script**: JavaScript code to execute
    """
    try:
        if not script:
            raise HTTPException(status_code=400, detail="Script is required")
            
        executor = get_task_executor()
        result = await executor.execute_script(script)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Script execution error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/page-content")
async def get_page_content():
    """Get current page content"""
    try:
        executor = get_task_executor()
        result = await executor.get_page_content()
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Content retrieval error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/police-complaint")
async def file_police_complaint(complaint_data: Dict[str, str]):
    """
    Fill a police complaint form
    
    - **complaint_data**: Complaint details
    """
    try:
        if not complaint_data:
            raise HTTPException(status_code=400, detail="Complaint data is required")
            
        executor = get_task_executor()
        result = await executor.fill_police_complaint(complaint_data)
        
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Police complaint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/close")
async def close_browser():
    """Close the browser"""
    try:
        executor = get_task_executor()
        await executor.close()
        
        return JSONResponse(content={
            "status": "success",
            "message": "Browser closed"
        })
    except Exception as e:
        logger.error(f"Close error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
