#!/bin/sh
set -e

export PORT="${PORT:-8080}"

echo "=== TVK Makkal Sevai Container Starting (Public Port: ${PORT}) ==="

# Render Nginx config with Railway's dynamic $PORT (default 8080)
envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/sites-enabled/default
rm -f /etc/nginx/sites-enabled/default.dpkg-dist /etc/nginx/conf.d/default.conf 2>/dev/null || true

# Start FastAPI backend internally on 127.0.0.1:8000
echo "Starting FastAPI backend on 127.0.0.1:8000..."
cd /app/backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers --forwarded-allow-ips='*' &
BACKEND_PID=$!

# Start Next.js standalone frontend internally on 127.0.0.1:3000
echo "Starting Next.js frontend on 127.0.0.1:3000..."
cd /app/frontend
PORT=3000 HOSTNAME=127.0.0.1 node server.js &
FRONTEND_PID=$!

# Graceful shutdown handler
cleanup() {
    echo "Shutting down services..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    wait "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    exit 0
}
trap cleanup TERM INT

# Wait briefly so upstream ports bind before Nginx accepts healthchecks
sleep 2

# Run Nginx in the foreground on ${PORT}
echo "Starting Nginx reverse proxy on port ${PORT}..."
exec nginx -g "daemon off;"
