"""
Main entry point for the FastAPI backend.
Simply exports the application from fastapi_main.py to ensure consistency.
"""
from .fastapi_main import fastapi_app as app

# Ensure worker setup is handled (usually via @app.on_event('startup') in fastapi_main)
