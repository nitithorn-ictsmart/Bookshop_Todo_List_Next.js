import BookList from "@/components/BookList";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-slate-900">Bookshop</h1>
      <BookList />
    </main>
  );
}
