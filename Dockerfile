# Stage 1: Build React + Vite frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Python Flask + Gunicorn production runtime
FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ ./backend/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

ENV FLASK_ENV=production
ENV FLASK_DEBUG=false
ENV PORT=5000

EXPOSE 5000
CMD ["sh", "-c", "cd backend && gunicorn app:app --bind 0.0.0.0:${PORT:-5000} --workers 2"]
