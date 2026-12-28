FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1
WORKDIR /app

RUN pip install --no-cache-dir uv

COPY servers/backend/src/pyproject.toml servers/backend/src/uv.lock /app/servers/backend/src/
RUN uv sync --project /app/servers/backend/src --no-dev

COPY servers /app/servers

EXPOSE 5000
CMD ["uv", "run", "--project", "/app/servers/backend/src", "uvicorn", "servers.backend.src.fastapi_app:app", "--host", "0.0.0.0", "--port", "5000"]
