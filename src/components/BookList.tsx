"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { Book } from "@/types/book";

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";

export default function BookList() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");

  useEffect(() => {
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const data = await api.list({
          author: author.trim() || undefined,
          publisher: publisher.trim() || undefined,
        });
        if (!stale) {
          setBooks(data);
          setError(null);
        }
      } catch (e) {
        if (!stale) setError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ");
      } finally {
        if (!stale) setLoading(false);
      }
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [author, publisher]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-sm sm:grid-cols-2">
        <input
          className={input}
          placeholder="ค้นหาผู้แต่ง"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <input
          className={input}
          placeholder="ค้นหาสำนักพิมพ์"
          value={publisher}
          onChange={(e) => setPublisher(e.target.value)}
        />
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-center text-slate-500">กำลังโหลด...</p>
      ) : books.length === 0 ? (
        <p className="text-center text-slate-500">ไม่พบหนังสือ</p>
      ) : (
        <>
          <p className="text-sm text-slate-500">พบ {books.length} เล่ม</p>
          <ul className="space-y-2">
            {books.map((b) => (
              <li key={b.isbn} className="rounded-xl bg-white p-4 shadow-sm">
                <p className="break-words font-medium">{b.title}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {b.author} · {b.publisher} · {b.publish_year}
                </p>
                <p className="mt-1 font-mono text-xs text-slate-400">ISBN {b.isbn}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
