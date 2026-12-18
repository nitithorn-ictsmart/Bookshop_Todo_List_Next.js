import type { BookFilter } from "@/types/book";

export const FILTER_MAX = 100;

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

// รับ ISBN-13 (มี/ไม่มีขีด/ช่องว่าง) คืนค่าตัวเลขล้วน 13 หลัก; ตรวจ check digit ด้วย
export function parseIsbn(raw: string): string | null {
  const isbn = raw.replace(/[-\s]/g, "");
  if (!/^\d{13}$/.test(isbn)) return null;
  const sum = [...isbn].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0 ? isbn : null;
}

export function parseFilter(params: URLSearchParams): Result<BookFilter> {
  const out: BookFilter = {};
  for (const key of ["author", "publisher", "q"] as const) {
    const v = params.get(key);
    if (v === null) continue;
    const t = v.trim();
    if (!t) return { ok: false, error: `${key} must not be empty` };
    if (t.length > FILTER_MAX)
      return { ok: false, error: `${key} must be at most ${FILTER_MAX} characters` };
    out[key] = t;
  }
  const y = params.get("year");
  if (y !== null) {
    const t = y.trim();
    if (!/^\d{4}$/.test(t)) return { ok: false, error: "year must be a 4-digit year" };
    out.year = Number(t);
  }
  return { ok: true, value: out };
}
