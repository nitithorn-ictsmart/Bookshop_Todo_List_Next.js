# CLAUDE.md — To Do List Project CRUD (Next.js)

คู่มือให้ Claude (VS Code) อ่านก่อนทำงานในโปรเจคนี้ ภาพ flow ต้นฉบับ: `Todo_List.jpg`

## 1. ภาพรวม

โปรเจค Todo List (CRUD) เขียนด้วย **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4** ใช้แอปเดียวที่มีทั้งหน้าเว็บและ API (Route Handlers) เก็บข้อมูลใน **PostgreSQL**

> ภาพ flow วาด Frontend กับ API แยกกล่อง แต่ในโค้ดเป็น Next.js แอปเดียว (build เดียว deploy เดียว) ส่วน "Frontend บน Windows" คือรัน Next.js ตัวเดียวกันบน Windows แล้วชี้ API ไป Ubuntu ผ่าน `NEXT_PUBLIC_API_BASE_URL`
> ภาพ `Todo_List.jpg` ยังเขียนว่า Apache — ของจริงใช้ nginx (ควรแก้ภาพให้ตรง)

## 2. สถาปัตยกรรม / Flow (ตามภาพ)

```
Claude in VS Code
      │
      ▼
Windows 192.168.100.98 (เครื่อง dev)
  ├─ IIS (reverse proxy) → Frontend (Next.js :3000)
  ├─ ── API calls ─────────────────────────┐
  └─ git push → GitHub ──(git pull)──┐     │
                                     ▼     ▼
                        Ubuntu 192.168.100.88
                          ├─ nginx (:80) → Next.js (:3000, pm2)
                          │     ├─ Frontend
                          │     └─ API (/api/*)
                          └─ PostgreSQL (localhost:5432)
```

- **Windows (dev):** เขียนโค้ด, รัน Frontend ผ่าน IIS แล้วเรียก API บน Ubuntu ข้ามเครื่อง (ต้องมี CORS)
- **GitHub:** ทางเดียวที่โค้ดไปถึง Ubuntu (Windows push → Ubuntu pull) ห้ามแก้โค้ดบน Ubuntu ตรง ๆ
- **Ubuntu (server):** nginx เป็น reverse proxy หน้า Next.js, Next.js ให้บริการทั้ง Frontend และ API, ต่อ PostgreSQL ในเครื่อง
- **ไม่ใช้ Apache** — เปลี่ยนเป็น **nginx** แล้ว
- PostgreSQL ฟังเฉพาะ localhost ห้ามเปิดพอร์ต 5432 ออกเครือข่าย

## 3. โครงสร้างไฟล์

```
To_do_list/
├─ CLAUDE.md
├─ package.json / tsconfig.json / next.config.mjs   (output: "standalone")
├─ postcss.config.mjs            Tailwind v4 (@tailwindcss/postcss); globals.css มีแค่ @import "tailwindcss"
├─ public/
├─ .env.example  .gitignore  ecosystem.config.cjs   (pm2)
├─ db/schema.sql                 ตาราง todos
├─ scripts/migrate.mjs           รัน schema.sql
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx, page.tsx, globals.css
│  │  └─ api/
│  │     ├─ todos/route.ts       GET (list), POST (create)
│  │     ├─ todos/[id]/route.ts  GET, PATCH, DELETE
│  │     └─ health/route.ts      ตรวจ API + DB
│  ├─ components/TodoApp.tsx     UI (client component)
│  ├─ lib/
│  │  ├─ db.ts                   pg Pool (ตัวเดียวต่อ process)
│  │  ├─ todo-repo.ts            SQL ทั้งหมดอยู่ที่นี่
│  │  ├─ validation.ts           ตรวจ input
│  │  └─ api-client.ts           fetch ฝั่ง Frontend (ใช้ NEXT_PUBLIC_API_BASE_URL)
│  ├─ middleware.ts              CORS สำหรับ /api/*
│  └─ types/todo.ts
└─ deploy/
   ├─ nginx-todo.conf            Ubuntu
   ├─ iis-web.config             Windows (URL Rewrite + ARR)
   └─ deploy.sh                  Ubuntu: pull → ci → migrate → build → pm2 reload
```

## 4. API

| Method | Path | หน้าที่ | Status |
|---|---|---|---|
| GET | `/api/todos` | รายการทั้งหมด | 200 |
| POST | `/api/todos` | สร้าง `{title, description?}` | 201 / 400 |
| GET | `/api/todos/:id` | ดูรายการเดียว | 200 / 404 |
| PATCH | `/api/todos/:id` | แก้ `{title?, description?, completed?}` | 200 / 400 / 404 |
| DELETE | `/api/todos/:id` | ลบ | 204 / 404 |
| GET | `/api/health` | ตรวจสถานะ | 200 / 503 |

ตาราง `todos`: `id`, `title` (≤200), `description`, `completed`, `created_at`, `updated_at`

## 5. Environment variables

| ตัวแปร | ใช้ที่ | ความหมาย |
|---|---|---|
| `DATABASE_URL` | Ubuntu | connection string PostgreSQL |
| `CORS_ALLOWED_ORIGINS` | Ubuntu | origin ที่เรียก API ได้ เช่น `http://192.168.100.98,http://192.168.100.88` |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | ว่าง = same-origin (Ubuntu); Windows dev = `http://192.168.100.88` |

- ใช้ `.env.local` (Windows) / `.env.production` (Ubuntu) — **ห้าม commit** ไฟล์ `.env*` ยกเว้น `.env.example`
- `NEXT_PUBLIC_*` ถูกฝังตอน build ถ้าเปลี่ยนต้อง build ใหม่

## 6. คำสั่งที่ใช้บ่อย

```bash
npm install            # ติดตั้ง
npm run dev            # dev server (0.0.0.0:3000)
npm run typecheck      # ตรวจ TypeScript
npm run build          # build production
npm start              # รัน production
npm run db:migrate     # สร้าง/อัปเดตตาราง (ต้องมี DATABASE_URL)
```

## 7. Deploy (Windows → GitHub → Ubuntu)

1. Windows: `git push origin main`
2. Ubuntu: `bash deploy/deploy.sh` (git pull → npm ci → migrate → build → `pm2 reload`; pm2 รัน `.next/standalone/server.js` และ deploy.sh copy `public/` + `.next/static` เข้า standalone ให้)
3. nginx (ครั้งแรก):
   ```bash
   sudo apt install nginx
   sudo cp deploy/nginx-todo.conf /etc/nginx/sites-available/todo
   sudo ln -s /etc/nginx/sites-available/todo /etc/nginx/sites-enabled/todo
   sudo nginx -t && sudo systemctl reload nginx
   sudo ufw allow 'Nginx HTTP'
   ```
4. ตรวจ: `curl http://192.168.100.88/api/health`

## 8. Convention สำหรับ Claude

- ใช้ TypeScript strict, alias `@/*` → `src/*`
- SQL อยู่ใน `src/lib/todo-repo.ts` เท่านั้น และใช้ parameterized query (`$1, $2`) ห้ามต่อสตริง
- Route Handler ตรวจ input ผ่าน `validation.ts` ก่อนเรียก repo; ส่ง `{ error: string }` พร้อม status ที่ถูกต้อง
- เพิ่ม/แก้ field ของ todo ต้องแก้ครบ: `db/schema.sql`, `types/todo.ts`, `todo-repo.ts`, `validation.ts`, UI
- แก้ schema ให้เขียนแบบ idempotent (`IF NOT EXISTS`) หรือเพิ่มไฟล์ migration ใหม่ ห้ามลบข้อมูลโดยไม่ถามผู้ใช้
- ห้าม hardcode รหัสผ่าน/ connection string ในโค้ด
- อัปเดตไฟล์นี้ทุกครั้งที่เปลี่ยนโครงสร้างหรือ flow
- UI ใช้ Tailwind utility class (ไม่เขียน CSS แยก)
- CORS: middleware ต้องตอบ preflight `OPTIONS` ด้วย (ทำแล้ว)
- ตอบผู้ใช้เป็นภาษาไทย

## 9. สถานะ

- [x] วางแผนสถาปัตยกรรมและโครงสร้างไฟล์
- [x] สร้างโค้ดโปรเจคทั้งหมด (typecheck + build ผ่านบน Windows)
- [ ] ทดสอบกับ PostgreSQL บน Ubuntu
- [ ] ตั้งค่า nginx / IIS / pm2
- [ ] IIS บน Windows: ติดตั้ง URL Rewrite + ARR, เปิด Enable proxy, วาง `deploy/iis-web.config`
