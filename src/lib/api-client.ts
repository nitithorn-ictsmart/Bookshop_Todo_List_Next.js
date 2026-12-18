import type { Todo, UpdateTodoInput } from "@/types/todo";

// ว่าง = same-origin; Windows dev = http://192.168.100.88 (ฝังตอน build)
const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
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
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  list: () => request<Todo[]>("/api/todos"),
  create: (input: { title: string; description?: string }) =>
    request<Todo>("/api/todos", { method: "POST", body: JSON.stringify(input) }),
  update: (id: number, input: UpdateTodoInput) =>
    request<Todo>(`/api/todos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  remove: (id: number) => request<void>(`/api/todos/${id}`, { method: "DELETE" }),
};
