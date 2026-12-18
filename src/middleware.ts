import { NextResponse, type NextRequest } from "next/server";

// CORS สำหรับ /api/* — Frontend บน Windows (IIS) เรียก API บน Ubuntu ข้ามเครื่อง
function allowedOrigins(): string[] {
  return (process.env.CORS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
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

  const res = NextResponse.next();
  if (allowed) applyCors(res, origin);
  return res;
}

function applyCors(res: NextResponse, origin: string) {
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type");
  res.headers.set("Access-Control-Max-Age", "86400");
  res.headers.set("Vary", "Origin");
}

export const config = {
  matcher: "/api/:path*",
};
