# CLAUDE.md — Bookshop API (Next.js)

คู่มือให้ Claude (VS Code) อ่านก่อนทำงานในโปรเจคนี้ ภาพ flow ต้นฉบับ: `Todo_List.jpg`

## 1. ภาพรวม

โปรเจค Bookshop (API ดึงข้อมูลหนังสือ แบบอ่านอย่างเดียว) ต่อยอดจากโปรเจค To Do List เขียนด้วย **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4** ใช้แอปเดียวที่มีทั้งหน้าเว็บและ API (Route Handlers) เก็บข้อมูลใน **PostgreSQL**

> ภาพ flow วาด Frontend กับ API แยกกล่อง แต่ในโค้ดเป็น Next.js แอปเดียว (build เดียว deploy เดียว) ส่วน "Frontend บน Windows" คือรัน Next.js ตัวเดียวกันบน Windows แล้วชี้ API ไป Ubuntu ผ่าน `NEXT_PUBLIC_API_BASE_URL`
> ภาพ `Todo_List.jpg` ยังเขียนว่า Apache — ของจริงใช้ nginx (ควรแก้ภาพให้ตรง)

## 2. สถาปัตยกรรม / Flow (ตามภาพ)

```
Claude in VS Code
      │
      ▼
Windows 192.168.100.98 (เครื่อง dev)
  ├─ IIS (reverse proxy) → Frontend (Next.js :3001)
  ├─ ── API calls ─────────────────────────┐
  └─ git push → GitHub ──(git pull)──┐     │
                                     ▼     ▼
                        Ubuntu 192.168.100.88
                          ├─ nginx (:8081) → Next.js (:3001, pm2)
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
Bookshop_To_do_list/
├─ CLAUDE.md
├─ package.json / tsconfig.json / next.config.mjs   (output: "standalone")
├─ postcss.config.mjs            Tailwind v4 (@tailwindcss/postcss); globals.css มีแค่ @import "tailwindcss"
├─ public/
├─ .env.example  .gitignore  ecosystem.config.cjs   (pm2)
├─ db/schema.sql                 ตาราง books
├─ db/seed.sql                   หนังสือตัวอย่าง 12 เล่ม (idempotent: ON CONFLICT DO NOTHING)
├─ postman/Bookshop.postman_collection.json   Collection + test script (Import เข้า Postman)
├─ scripts/migrate.mjs           รัน schema.sql + seed.sql
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx, page.tsx, globals.css, icon.svg
│  │  └─ api/
│  │     ├─ books/route.ts       GET (list + filter ?author= &publisher=)
│  │     ├─ books/[isbn]/route.ts GET ตาม ISBN
│  │     └─ health/route.ts      ตรวจ API + DB
│  ├─ components/BookList.tsx    UI (client component) ช่องค้นหาเดียว (q)
│  ├─ lib/
│  │  ├─ db.ts                   pg Pool (ตัวเดียวต่อ process)
│  │  ├─ book-repo.ts            SQL ทั้งหมดอยู่ที่นี่
│  │  ├─ validation.ts           ตรวจ input
│  │  └─ api-client.ts           fetch ฝั่ง Frontend (ใช้ NEXT_PUBLIC_API_BASE_URL)
│  ├─ middleware.ts              CORS สำหรับ /api/*
│  └─ types/book.ts
└─ deploy/
   ├─ nginx-bookshop.conf         Ubuntu (พอร์ต 8081)
   ├─ iis-web.config             Windows (URL Rewrite + ARR)
   ├─ setup-iis.ps1              Windows (admin): ARR + IIS site พอร์ต 8081 + task รัน Next.js
   ├─ setup-ubuntu.sh            Ubuntu: ติดตั้งครั้งแรก (แพ็กเกจ, DB, nginx, ufw, pm2)
   └─ deploy.sh                  Ubuntu: pull → ci → migrate → build → pm2 reload
```

## 4. API (อ่านอย่างเดียว ตอบ JSON)

| Method | Path | หน้าที่ | Status |
|---|---|---|---|
| GET | `/api/books` | หนังสือทั้งหมด (เรียงผู้แต่ง → ปี → ISBN) | 200 |
| GET | `/api/books/:isbn` | ค้นด้วย ISBN-13 (ใส่ขีดได้) คืนเล่มเดียว | 200 / 400 ISBN ผิดรูปแบบหรือ check digit ผิด / 404 |
| GET | `/api/books?author=...` | หนังสือของผู้แต่ง (ค้นบางส่วน ไม่สนตัวพิมพ์) | 200 (ไม่พบ = `[]`) / 400 ถ้าค่าว่าง |
| GET | `/api/books?publisher=...` | หนังสือของสำนักพิมพ์ | 200 / 400 |
| GET | `/api/books?year=2019` | หนังสือที่พิมพ์ปีนั้น (ตรงเป๊ะ) | 200 (ไม่พบ = `[]`) / 400 ถ้าไม่ใช่เลข 4 หลัก |
| GET | `/api/books?q=...` | ค้นรวมช่องเดียว: ชื่อ/ผู้แต่ง/สำนักพิมพ์/ISBN/ปี (OR, ค้นบางส่วน) — ใช้ในช่องค้นหาของหน้าเว็บ | 200 / 400 ถ้าค่าว่าง |
| GET | `/api/health` | ตรวจสถานะ | 200 / 503 |

ใช้ `author` + `publisher` + `year` + `q` ร่วมกันได้ (AND)

ตาราง `books`: `isbn` (CHAR 13 ตัวเลขล้วน, PK), `title` (≤200), `author`, `publisher`, `publish_year`
ข้อมูลตัวอย่าง 12 เล่ม (ชื่อ/ผู้แต่งสมมติ): ผู้แต่ง 4 คน คนละ 3 เล่ม (สมชาย ใจดี, Anna Brooks, วิภาวดี รุ่งเรือง, Daniel Reed) สำนักพิมพ์ 4 แห่ง แห่งละ 3 เล่ม (ดอกหญ้า, ใบไม้, Greenleaf Press, Northwind Books)

### ทดสอบด้วย Postman
Import `postman/Bookshop.postman_collection.json` (ตัวแปร `baseUrl` ค่าเริ่มต้น `http://192.168.100.88:8081`; ทดสอบ dev ในเครื่องเปลี่ยนเป็น `http://localhost:3001`) แล้วกด Run collection — มี test script ตรวจ status/โครงสร้าง/จำนวนเล่มให้ทุก request

## 5. Environment variables

| ตัวแปร | ใช้ที่ | ความหมาย |
|---|---|---|
| `DATABASE_URL` | Ubuntu | connection string PostgreSQL |
| `CORS_ALLOWED_ORIGINS` | Ubuntu | origin ที่เรียก API ได้ เช่น `http://192.168.100.98,http://192.168.100.98:8081,http://192.168.100.88,http://192.168.100.88:8081` |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | ว่าง = same-origin (Ubuntu); Windows dev = `http://192.168.100.88:8081` |

- ใช้ `.env.local` (Windows) / `.env.production` (Ubuntu) — **ห้าม commit** ไฟล์ `.env*` ยกเว้น `.env.example`
- `NEXT_PUBLIC_*` ถูกฝังตอน build ถ้าเปลี่ยนต้อง build ใหม่

## 6. คำสั่งที่ใช้บ่อย

```bash
npm install            # ติดตั้ง
npm run dev            # dev server (0.0.0.0:3001)
npm run typecheck      # ตรวจ TypeScript
npm run build          # build production
npm start              # รัน production
npm run db:migrate     # สร้าง/อัปเดตตาราง (ต้องมี DATABASE_URL)
```



## 7. Deploy (Windows → GitHub → Ubuntu)

> **แยกจาก To Do List แล้ว (อยู่เครื่องเดียวกันได้ ไม่ชนกัน):**
>
> | | To Do List (เดิม) | Bookshop |
> |---|---|---|
> | Next.js (127.0.0.1) | 3000 | **3001** |
> | nginx บน Ubuntu | 80 | **8081** |
> | IIS บน Windows | 8080 | **8081** |
> | pm2 / โฟลเดอร์ Ubuntu | `todo-list` / `~/todo-list` | **`bookshop` / `~/bookshop`** |
> | DB / user | `todo_db` / `todo_user` | **`bookshop_db` / `bookshop_user`** |
> | nginx site | `todo` | **`bookshop`** |
> | IIS site / task / โฟลเดอร์ | `TodoList` / `TodoList-Next` | **`Bookshop` / `Bookshop-Next` / `C:\inetpub\bookshop`** |
>
> `.env.production` ของ Bookshop ต้องมี origin `:8081` ใน `CORS_ALLOWED_ORIGINS` (setup-ubuntu.sh ใส่ให้แล้ว)

Repo: `https://github.com/nitithorn-ictsmart/Bookshop_Todo_List_Next.js` (branch `main`) — `origin` ในเครื่องชี้ไปที่นี่แล้ว แต่ต้องสร้าง repo ว่างบน GitHub ก่อน push ครั้งแรก

### 7.1 ตั้งค่า Ubuntu ครั้งแรก (192.168.100.88)

```bash
# ใช้ user ปกติที่มี sudo (ไม่ใช่ root)
git clone https://github.com/nitithorn-ictsmart/Bookshop_Todo_List_Next.js.git ~/bookshop
cd ~/bookshop
bash deploy/setup-ubuntu.sh
```

`deploy/setup-ubuntu.sh` (รันซ้ำได้) ทำตามลำดับ: ติดตั้ง nginx / PostgreSQL / Node 22 / pm2 / ufw → สร้าง DB `bookshop_db` + user `bookshop_user` พร้อมสุ่มรหัสผ่านแล้วเขียน `.env.production` (สิทธิ์ 600) → ติดตั้ง nginx site (พอร์ต 8081 ไม่แตะ site ของ To Do List) → เปิด ufw เฉพาะ SSH + HTTP + 8081 → `deploy.sh` → `pm2 startup` + `pm2 save`
- ถ้า IP ต่างจากค่าเริ่มต้น: `SERVER_IP=... WINDOWS_IP=... bash deploy/setup-ubuntu.sh`
- ถ้า repo เป็น private ต้องตั้ง credential / deploy key บน Ubuntu ก่อน clone
- ไม่เปิดพอร์ต 5432 และ 3001 (Next.js ฟัง 127.0.0.1 เท่านั้น)

### 7.2 Deploy รอบถัดไป

1. Windows: `git push origin main`
2. Ubuntu: `cd ~/bookshop && bash deploy/deploy.sh` (git pull → npm ci → migrate → build → copy `public/` + `.next/static` เข้า standalone → pm2 reload)

### 7.2.1 ถ้า npm บน Ubuntu ช้า / ETIMEDOUT

**สาเหตุที่เคยเจอ (แก้แล้ว 2026-12-18):** VM ใช้ Bridged Adapter (การ์ดจำลอง e1000) บน Realtek ของ Windows host ที่เปิด **RSC (Receive Segment Coalescing)** — host รวมแพ็กเก็ตเป็นเฟรมใหญ่เกิน MTU, VM ทิ้ง (`rx_long_length_errors`) ทำให้ดาวน์โหลดเหลือ ~9 KB/s (หลังแก้ ~11 MB/s)
- ตรวจบน VM: `ethtool -S enp0s3 | grep rx_long_length_errors` (ต้องไม่เพิ่มตอนดาวน์โหลด)
- แก้บน Windows (PowerShell แบบ Administrator): `Disable-NetAdapterRsc -Name "Ethernet"` (ตรวจ: `Get-NetAdapterRsc -Name "Ethernet"` → `IPv4Enabled False`)
- ถ้า Windows อัปเดต/เปลี่ยนไดรเวอร์แล้วอาการกลับมา ให้ตรวจค่านี้ก่อน; ทางเลือกอื่น: เปลี่ยน Adapter Type ของ VM เป็น virtio-net

ถ้าเครือข่ายยังช้าด้วยสาเหตุอื่น ใช้ mirror ชั่วคราวโดยไม่เปลี่ยนค่าถาวร:

```bash
cd ~/bookshop
NODE_OPTIONS="--dns-result-order=ipv4first" \
npm_config_registry=https://registry.npmmirror.com \
npm_config_fetch_retries=5 npm_config_fetch_timeout=120000 \
bash deploy/deploy.sh
```

`package-lock.json` มี hash ของทุกแพ็กเกจ npm จึงตรวจความถูกต้องแม้ดึงจาก mirror

### 7.2.2 pm2 เริ่มเองตอนบูต (ต้องใช้ sudo ทำครั้งเดียว)

```bash
sudo env PATH="$PATH:/usr/bin" pm2 startup systemd -u admin --hp /home/admin
pm2 save
```

### 7.3 ตรวจสอบ

```bash
curl http://192.168.100.88:8081/api/health      # {"status":"ok","api":"up","db":"up"}
pm2 status && pm2 logs bookshop --lines 50
sudo nginx -t && sudo systemctl status nginx
sudo ss -tlnp | grep -E '5432|3001'         # ต้องเป็น 127.0.0.1 เท่านั้น
```

### 7.4 Windows dev (IIS)

**ห้ามวาง rule proxy แบบ catch-all ใน Default Web Site (`C:\inetpub\wwwroot`)** — พอร์ต 80 ของเครื่อง Windows มีเว็บอื่นอยู่ (lcms, visitor_monitor, web_socket, …) จะพังหมด จึงใช้ **IIS site แยก "Bookshop" พอร์ต 8081** โฟลเดอร์ `C:\inetpub\bookshop` (To Do List ใช้ 8080)

- สถานะเครื่อง Windows นี้: IIS รันอยู่, URL Rewrite และ ARR 3.0 ติดตั้งแล้ว (ARR อยู่ที่ `C:\Program Files\IIS\Application Request Routing\` ไม่ใช่ System32)
- ตั้งค่าทั้งหมดในครั้งเดียว: เปิด PowerShell **แบบ Administrator** แล้วรัน
  ```powershell
  cd D:\Project\Next.js\Bookshop_To_do_list
  powershell -ExecutionPolicy Bypass -File deploy\setup-iis.ps1 -ArrMsi <path ของ requestRouter_amd64.msi>
  ```
  (ถ้ายังไม่มีไฟล์ ARR ให้โหลด ARR 3.0 จาก Microsoft: `https://download.microsoft.com/download/E/9/8/E9849D6A-020E-47E4-9FD0-A023E99B54EB/requestRouter_amd64.msi` — สคริปต์ตรวจลายเซ็น Microsoft ให้)
- สคริปต์ทำ: ติดตั้ง ARR → Enable proxy → สร้าง site + app pool พอร์ต 8081 → วาง `web.config` (proxy ไป `127.0.0.1:3001`) → เปิด firewall 8081 → สร้าง Scheduled Task `Bookshop-Next` รัน `next start` ตอนเปิดเครื่อง
- ก่อนรัน: `npm run build` บน Windows โดยมี `.env.local` (`NEXT_PUBLIC_API_BASE_URL=http://192.168.100.88:8081`)
- เปิดใช้ที่ `http://192.168.100.98:8081` (origin นี้ต้องอยู่ใน `CORS_ALLOWED_ORIGINS` บน Ubuntu — ใส่แล้ว)
- เปิดผ่าน `http://localhost:3001` จะโดน CORS ปฏิเสธ ถ้าต้องใช้ให้เพิ่ม origin นั้นบน Ubuntu

> **เปลี่ยน `.env.production` บน Ubuntu:** รัน `bash deploy/deploy.sh` (ลบ + สตาร์ต pm2 ใหม่เพื่อรับ env ใหม่) — `pm2 reload --update-env` ไม่ทับ env เดิม ห้ามพึ่ง

### 7.5 ทดสอบ

- API: Postman collection (ข้อ 4) — `baseUrl` = `http://192.168.100.88:8081`
- **ห้ามยิง `/api/*` ที่ Windows (`:8081` ของ 192.168.100.98 หรือ `127.0.0.1:3001`) เพื่อทดสอบ API** — Next.js บน Windows ไม่มี `DATABASE_URL` จะได้ 500 `internal server error` เสมอ (ปกติ) Windows ทำหน้าที่เสิร์ฟหน้าเว็บเท่านั้น หน้าเว็บเรียก API ไปที่ Ubuntu ผ่าน `NEXT_PUBLIC_API_BASE_URL` — ทดสอบ API ที่ Ubuntu (`192.168.100.88:8081`) เท่านั้น
- หน้าเว็บ: เปิด `http://192.168.100.88:8081` และ `http://192.168.100.98:8081` ต้องเห็นหนังสือ 12 เล่ม พิมพ์ค้นหาผู้แต่ง/สำนักพิมพ์แล้วรายการกรองตาม (F12 ที่ `:8081` ของ Windows ต้องไม่มี error CORS)
- Ubuntu: `pm2 status` (`bookshop` online), `sudo ss -tlnp | grep -E ':8081|:3001|:5432'` (3001, 5432 ต้องเป็น 127.0.0.1), `sudo -u postgres psql bookshop_db -c "SELECT count(*) FROM books;"` (ต้องได้ 12)
- DB ล่ม: `sudo systemctl stop postgresql` → `/api/health` ต้องได้ 503 แล้ว `sudo systemctl start postgresql` (ระวัง: กระทบ To Do List ด้วย)

## 8. Convention สำหรับ Claude

- ใช้ TypeScript strict, alias `@/*` → `src/*`
- SQL อยู่ใน `src/lib/book-repo.ts` เท่านั้น และใช้ parameterized query (`$1, $2`) ห้ามต่อสตริง
- Route Handler ตรวจ input ผ่าน `validation.ts` ก่อนเรียก repo; ส่ง `{ error: string }` พร้อม status ที่ถูกต้อง
- เพิ่ม/แก้ field ของ book ต้องแก้ครบ: `db/schema.sql`, `db/seed.sql`, `types/book.ts`, `book-repo.ts`, `validation.ts`, UI, Postman collection
- แก้ schema ให้เขียนแบบ idempotent (`IF NOT EXISTS`) หรือเพิ่มไฟล์ migration ใหม่ ห้ามลบข้อมูลโดยไม่ถามผู้ใช้
- ห้าม hardcode รหัสผ่าน/ connection string ในโค้ด
- อัปเดตไฟล์นี้ทุกครั้งที่เปลี่ยนโครงสร้างหรือ flow
- UI ใช้ Tailwind utility class (ไม่เขียน CSS แยก)
- CORS: middleware ต้องตอบ preflight `OPTIONS` ด้วย (ทำแล้ว)
- ตอบผู้ใช้เป็นภาษาไทย

## 9. สถานะ

- [x] ปรับจาก To Do List เป็น Bookshop: ตาราง `books`, seed 12 เล่ม, API GET (list / ISBN / author / publisher), หน้าเว็บ, Postman collection (2026-12-18)
- [x] `npm run typecheck` + `npm run build` ผ่าน
- [x] แยกชื่อ/พอร์ต/DB สำหรับ deploy (ข้อ 7) จาก To Do List
- [x] deploy ขึ้น Ubuntu แล้ว (2026-12-18): pm2 `bookshop` :3001, nginx :8081, `bookshop_db` 12 เล่ม, ยิง API ด้วย curl ผ่านครบ (list / ISBN 200,404,400 / author / publisher / ภาษาไทย / CORS) และ To Do List เดิมไม่ถูกกระทบ
- [x] IIS site `Bookshop` :8081 บน Windows รันแล้ว (หน้าเว็บตอบ 200) และยืนยันในเบราว์เซอร์แล้วว่าเห็น 12 เล่ม
- [ ] สร้าง repo `Bookshop_Todo_List_Next.js` บน GitHub แล้ว push
- [ ] ยังไม่ได้รัน Postman collection ในโปรแกรม Postman จริง (ทุกเคสยิงด้วย curl ผ่านแล้ว)
- [x] ไอคอนเว็บ `src/app/icon.svg` (แก้ favicon 404)
- [ ] API ไม่มีระบบล็อกอิน (พอสำหรับ lab ภายใน)
- [ ] ภาพ `Todo_List.jpg` เป็นของโปรเจคเดิม (และยังเขียน Apache)
