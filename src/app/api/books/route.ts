import { NextResponse } from "next/server";
import { listBooks } from "@/lib/book-repo";
import { parseFilter } from "@/lib/validation";

export const dynamic = "force-dynamic";

// GET /api/books                      หนังสือทั้งหมด
// GET /api/books?author=Anna%20Brooks หนังสือของผู้แต่ง (ค้นบางส่วนได้ ไม่สนตัวพิมพ์)
// GET /api/books?publisher=Greenleaf  หนังสือของสำนักพิมพ์
// GET /api/books?year=2019            หนังสือที่พิมพ์ปีนั้น (ตัวเลข 4 หลัก)
// GET /api/books?q=anna              ค้นรวม ชื่อ/ผู้แต่ง/สำนักพิมพ์/ISBN/ปี (ช่องค้นหาในหน้าเว็บ)
export async function GET(req: Request) {
  const parsed = parseFilter(new URL(req.url).searchParams);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    return NextResponse.json(await listBooks(parsed.value));
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}
