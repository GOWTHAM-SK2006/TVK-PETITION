# ============================================================================
# TVK MAKKAL SEVAI — Single-Container Production Dockerfile (Railway)
# Runs BOTH Next.js 14 Frontend + FastAPI Backend behind Nginx on Port 8080
# Domain: https://tvk-petition-production.up.railway.app
#   /         -> Next.js Frontend (internal 127.0.0.1:3000)
#   /api/v1/* -> FastAPI Backend  (internal 127.0.0.1:8000)
# ============================================================================

# ---------- Stage 1: Build Next.js Frontend (Standalone) ----------
FROM node:20-bookworm-slim AS frontend-builder
WORKDIR /build

COPY frontend/package.json frontend/package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY frontend/ ./

# Same-origin relative API URL works on ANY domain with zero CORS issues!
ARG NEXT_PUBLIC_API_URL=/api/v1
ARG NEXT_PUBLIC_SUPABASE_URL=""
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=""
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ---------- Stage 2: Unified Runtime (FastAPI + Next.js + Nginx) ----------
FROM python:3.12-slim-bookworm AS runner

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=8080

# Install system dependencies: Nginx, envsubst (gettext-base), libstdc++6 (for Node), libpq for Postgres
RUN apt-get update && apt-get install -y --no-install-recommends \
    nginx \
    gettext-base \
    libstdc++6 \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy Node 20 runtime binary from matching Debian Bookworm image
COPY --from=frontend-builder /usr/local/bin/node /usr/local/bin/node

# Install FastAPI backend dependencies & source
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app
RUN mkdir -p /app/backend/private_storage

# Copy Next.js standalone build output
WORKDIR /app/frontend
COPY --from=frontend-builder /build/public ./public
COPY --from=frontend-builder /build/.next/standalone ./
COPY --from=frontend-builder /build/.next/static ./.next/static

# Copy Nginx reverse proxy template & startup entrypoint
WORKDIR /app
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY start.sh /app/start.sh
RUN sed -i 's/\r$//' /app/start.sh && chmod +x /app/start.sh

EXPOSE 8080

CMD ["/app/start.sh"]
