import { NextResponse, type NextRequest } from "next/server";

// /api/* : (1) ตรวจ API Key  (2) CORS
// ข้อ (1): ทุก endpoint ต้องมี header X-API-Key ที่ตรงกับ API_KEYS (คั่นด้วย , เพื่อหมุนเวียน key ได้)
//          ยกเว้น OPTIONS (preflight) และ /api/health
//          ไม่ได้ตั้ง API_KEYS = ปฏิเสธทุกคำขอ (fail closed)
const PUBLIC_PATHS = new Set(["/api/health"]);

function allowedOrigins(): string[] {
  return (process.env.CORS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function apiKeys(): string[] {
  return (process.env.API_KEYS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// เปรียบเทียบแบบใช้เวลาคงที่ (ไม่รั่วข้อมูลจากความเร็วในการตอบ)
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function hasValidKey(req: NextRequest): boolean {
  const given = req.headers.get("x-api-key") ?? "";
  if (!given) return false;
  let ok = false;
  for (const k of apiKeys()) if (safeEqual(given, k)) ok = true;
  return ok;
}

export function middleware(req: NextRequest) {
  const origin = req.headers.get("origin");
  const allowed = origin !== null && allowedOrigins().includes(origin);

  // preflight
  if (req.method === "OPTIONS") {
    const res = new NextResponse(null, { status: allowed ? 204 : 403 });
    if (allowed) applyCors(res, origin);
    return res;
  }

  if (!PUBLIC_PATHS.has(req.nextUrl.pathname) && !hasValidKey(req)) {
    const res = NextResponse.json({ error: "unauthorized" }, { status: 401 });
    if (allowed) applyCors(res, origin);
    return res;
  }

  const res = NextResponse.next();
  if (allowed) applyCors(res, origin);
  return res;
}

function applyCors(res: NextResponse, origin: string) {
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type,X-API-Key");
  res.headers.set("Access-Control-Max-Age", "86400");
  res.headers.set("Vary", "Origin");
}

export const config = {
  matcher: "/api/:path*",
};
