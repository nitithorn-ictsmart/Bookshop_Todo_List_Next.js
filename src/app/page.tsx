import BookList from "@/components/BookList";
import SearchBox from "@/components/SearchBox";
import { searchBooks } from "@/lib/books-source";
import { FILTER_MAX } from "@/lib/validation";
import type { Book } from "@/types/book";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export default async function Home({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const q = raw?.trim().slice(0, FILTER_MAX) || undefined;

  let books: Book[] = [];
  let error: string | null = null;
  try {
    books = await searchBooks({ q });
  } catch (err) {
    console.error(err);
    error = "โหลดข้อมูลไม่สำเร็จ";
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-slate-900">Bookshop</h1>
      <div className="space-y-6">
        <SearchBox initial={q ?? ""} />
        <BookList books={books} error={error} />
      </div>
    </main>
  );
}
