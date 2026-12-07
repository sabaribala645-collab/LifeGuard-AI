FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DATA_DIR=/data
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng tesseract-ocr-tam && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
RUN useradd --uid 10001 --create-home lifeguard && install -d -o lifeguard -g lifeguard /data
COPY --chown=lifeguard:lifeguard backend/api backend/api
COPY --chown=lifeguard:lifeguard backend/worker backend/worker
COPY --chown=lifeguard:lifeguard backend/__init__.py backend/
COPY --chown=lifeguard:lifeguard database/migrations database/migrations
COPY --chown=lifeguard:lifeguard alembic.ini .
USER lifeguard
CMD ["sh","-c","exec uvicorn backend.api.main:app --host 0.0.0.0 --port ${PORT:-8100}"]
