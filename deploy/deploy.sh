#!/usr/bin/env bash
# รันบน Ubuntu: pull → ci → migrate → build → pm2 reload
set -euo pipefail

cd "$(dirname "$0")/.."

ENV_FILE=".env.production"
[ -f "$ENV_FILE" ] || { echo "ไม่พบ $ENV_FILE"; exit 1; }

set -a; . "./$ENV_FILE"; set +a   # โหลด DATABASE_URL, NEXT_PUBLIC_*

git pull --ff-only origin main
npm ci
npm run db:migrate
npm run build

# standalone ไม่ copy static/public ให้เอง
cp -r public .next/standalone/ 2>/dev/null || true
mkdir -p .next/standalone/.next
rm -rf .next/standalone/.next/static
cp -r .next/static .next/standalone/.next/static

if pm2 describe todo-list >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save
echo "deploy เสร็จ — ตรวจ: curl http://localhost/api/health"
