#!/bin/sh
set -e

# Handle Railway setup where user puts Postgres port (5432/6543) in `PORT`
if [ "$PORT" = "5432" ] || [ "$PORT" = "6543" ] || [ -z "$PORT" ]; then
    export DB_PORT="${DB_PORT:-${PORT:-5432}}"
    export NGINX_PORT="${APP_PORT:-8080}"
else
    export NGINX_PORT="$PORT"
fi

echo "=== TVK Makkal Sevai Container Starting ==="
echo "Nginx Public Port : ${NGINX_PORT}"
echo "Database Port     : ${DB_PORT:-5432}"

# Render Nginx config with public HTTP port (8080 by default)
envsubst '${NGINX_PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/sites-enabled/default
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

sleep 2

# Run Nginx in the foreground on ${NGINX_PORT}
echo "Starting Nginx reverse proxy on port ${NGINX_PORT}..."
exec nginx -g "daemon off;"
