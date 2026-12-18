import { NextResponse } from "next/server";
import { createTodo, listTodos } from "@/lib/todo-repo";
import { validateCreate } from "@/lib/validation";

export const dynamic = "force-dynamic";

function serverError(err: unknown) {
  console.error(err);
  return NextResponse.json({ error: "internal server error" }, { status: 500 });
}

export async function GET() {
  try {
    return NextResponse.json(await listTodos());
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const parsed = validateCreate(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    return NextResponse.json(await createTodo(parsed.value), { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}
