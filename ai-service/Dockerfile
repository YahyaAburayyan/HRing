FROM python:3.11-slim

RUN apt-get update && apt-get install -y gcc libpq-dev tesseract-ocr poppler-utils && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY alembic.ini .
COPY alembic/ ./alembic/
COPY app/ ./app/

EXPOSE 8000

# Shell form so ${PORT} expands. Railway (and Render) inject PORT and route to it;
# locally / in docker-compose PORT is unset, so we fall back to 8000.
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
