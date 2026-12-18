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

# ลบแล้วสตาร์ตใหม่ เพื่อให้ได้ env ใหม่จาก .env.production เสมอ
# (pm2 reload --update-env ไม่ทับ env เดิมที่ pm2 จำไว้ — เคยทำให้ CORS ไม่อัปเดต)
pm2 delete bookshop >/dev/null 2>&1 || true
pm2 start ecosystem.config.cjs
pm2 save
echo "deploy เสร็จ — ตรวจ: curl http://localhost:8081/api/health"
