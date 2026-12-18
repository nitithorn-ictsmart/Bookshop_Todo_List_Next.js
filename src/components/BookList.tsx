import type { Book } from "@/types/book";

// Server Component: รับข้อมูลที่เซิร์ฟเวอร์ดึงมาแล้วมาแสดงผล
export default function BookList({
  books,
  error,
}: {
  books: Book[];
  error: string | null;
}) {
  if (error) {
    return (
      <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (books.length === 0) {
    return <p className="text-center text-slate-500">ไม่พบหนังสือ</p>;
  }
  return (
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
  );
}
