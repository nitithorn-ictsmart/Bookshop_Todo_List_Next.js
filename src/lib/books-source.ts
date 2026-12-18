import { listBooks } from "@/lib/book-repo";
import type { Book, BookFilter } from "@/types/book";

// ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น (Server Component) — เบราว์เซอร์ไม่เคยเรียก /api เอง
//  - Ubuntu : ไม่ตั้ง UPSTREAM_API_URL → query DB ตรง ๆ
//  - Windows: ตั้ง UPSTREAM_API_URL + UPSTREAM_API_KEY → เรียก API ของ Ubuntu พร้อม key
//             (ตัวแปรสองตัวนี้ไม่ขึ้นต้นด้วย NEXT_PUBLIC_ จึงไม่ถูกส่งไปที่เบราว์เซอร์)
export async function searchBooks(filter: BookFilter): Promise<Book[]> {
  const upstream = (process.env.UPSTREAM_API_URL ?? "").replace(/\/$/, "");
  if (!upstream) return listBooks(filter);

  const qs = new URLSearchParams();
  if (filter.q) qs.set("q", filter.q);
  const res = await fetch(`${upstream}/api/books${qs.size ? `?${qs}` : ""}`, {
    headers: { "X-API-Key": process.env.UPSTREAM_API_KEY ?? "" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`upstream API responded ${res.status}`);
  return (await res.json()) as Book[];
}
