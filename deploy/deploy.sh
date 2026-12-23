#!/usr/bin/env bash
# Production deploy/update script to run on EC2 inside /srv/fashion-marketplace
# Usage: bash deploy/deploy.sh
set -euo pipefail

APP_DIR="/srv/fashion-marketplace"
BACKEND_DIR="$APP_DIR/backend"
VENV="$BACKEND_DIR/.venv"

cd "$APP_DIR"

echo "==> 1. Pulling latest code from Git..."
git pull --ff-only

echo "==> 2. Updating Python backend dependencies..."
"$VENV/bin/pip" install --upgrade pip
"$VENV/bin/pip" install -r "$BACKEND_DIR/requirements/prod.txt"

echo "==> 3. Running Django deploy checks, migrations, and static collection..."
cd "$BACKEND_DIR"
export DJANGO_SETTINGS_MODULE=config.settings.prod
"$VENV/bin/python" manage.py check --deploy
"$VENV/bin/python" manage.py migrate --noinput
"$VENV/bin/python" manage.py collectstatic --noinput

echo "==> 4. Building Shop Owner Dashboard (React/Vite)..."
cd "$APP_DIR/frontend/shop"
npm ci
npm run build

echo "==> 5. Building Customer Web Storefront (React/Vite)..."
cd "$APP_DIR/frontend/customer"
npm ci
npm run build

echo "==> 6. Restarting Gunicorn and reloading Nginx..."
sudo systemctl restart gunicorn-fashion
sudo nginx -t
sudo systemctl reload nginx

echo "==> Deploy complete!"
