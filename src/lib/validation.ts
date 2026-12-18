import type { CreateTodoInput, UpdateTodoInput } from "@/types/todo";

export const TITLE_MAX = 200;

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function checkTitle(v: unknown): Result<string> {
  if (typeof v !== "string") return { ok: false, error: "title must be a string" };
  const title = v.trim();
  if (!title) return { ok: false, error: "title is required" };
  if (title.length > TITLE_MAX)
    return { ok: false, error: `title must be at most ${TITLE_MAX} characters` };
  return { ok: true, value: title };
}

export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

export function validateCreate(body: unknown): Result<CreateTodoInput> {
  if (!isObject(body)) return { ok: false, error: "body must be a JSON object" };
  const title = checkTitle(body.title);
  if (!title.ok) return title;
  let description = "";
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== "string")
      return { ok: false, error: "description must be a string" };
    description = body.description.trim();
  }
  return { ok: true, value: { title: title.value, description } };
}

export function validateUpdate(body: unknown): Result<UpdateTodoInput> {
  if (!isObject(body)) return { ok: false, error: "body must be a JSON object" };
  const out: UpdateTodoInput = {};
  if (body.title !== undefined) {
    const title = checkTitle(body.title);
    if (!title.ok) return title;
    out.title = title.value;
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string")
      return { ok: false, error: "description must be a string" };
    out.description = body.description.trim();
  }
  if (body.completed !== undefined) {
    if (typeof body.completed !== "boolean")
      return { ok: false, error: "completed must be a boolean" };
    out.completed = body.completed;
  }
  if (Object.keys(out).length === 0)
    return { ok: false, error: "no updatable fields provided" };
  return { ok: true, value: out };
}
