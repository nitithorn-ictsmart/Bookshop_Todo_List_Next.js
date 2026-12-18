import type { Book, BookFilter } from "@/types/book";

// ว่าง = same-origin; Windows dev = http://192.168.100.88 (ฝังตอน build)
const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok) {
    let message = `request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      /* ไม่มี body */
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  list: (filter: BookFilter = {}) => {
    const qs = new URLSearchParams();
    if (filter.author) qs.set("author", filter.author);
    if (filter.publisher) qs.set("publisher", filter.publisher);
    if (filter.q) qs.set("q", filter.q);
    if (filter.year !== undefined) qs.set("year", String(filter.year));
    const s = qs.toString();
    return request<Book[]>(`/api/books${s ? `?${s}` : ""}`);
  },
  byIsbn: (isbn: string) => request<Book>(`/api/books/${encodeURIComponent(isbn)}`),
};
