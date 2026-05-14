"""Compatibility shim for `servers.backend` package.
"""
from .src.fastapi_app import app as app
from .src import database as database
from .src import config as config
from .src import utils as utils

__all__ = [
    'app', 'database', 'config', 'utils'
]
