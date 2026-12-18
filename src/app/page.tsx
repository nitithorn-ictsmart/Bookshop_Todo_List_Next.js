import TodoApp from "@/components/TodoApp";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-slate-900">To Do List</h1>
      <TodoApp />
    </main>
  );
}
