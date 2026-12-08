"""
API Routes Package
"""

# Import all route modules to make them available
from . import stt_routes
from . import tts_routes
from . import avatar_routes
from . import task_routes
from . import work_agent

__all__ = [
    'stt_routes',
    'tts_routes', 
    'avatar_routes',
    'task_routes',
    'work_agent'
]
