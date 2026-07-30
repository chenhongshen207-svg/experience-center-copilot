FROM python:3.14-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p /var/data

# Default values — override via Render env vars
ENV DATABASE_URL=sqlite+aiosqlite:////var/data/copilot.db
ENV CORS_ORIGINS=https://*.vercel.app

EXPOSE 8000

CMD ["sh", "-c", "python -m app.init_db && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
