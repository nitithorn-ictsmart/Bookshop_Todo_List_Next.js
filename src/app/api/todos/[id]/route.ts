import { NextResponse } from "next/server";
import { deleteTodo, getTodo, updateTodo } from "@/lib/todo-repo";
import { parseId, validateUpdate } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ error: "todo not found" }, { status: 404 });
const badId = () => NextResponse.json({ error: "invalid id" }, { status: 400 });

function serverError(err: unknown) {
  console.error(err);
  return NextResponse.json({ error: "internal server error" }, { status: 500 });
}

export async function GET(_req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (id === null) return notFound();
  try {
    const todo = await getTodo(id);
    return todo ? NextResponse.json(todo) : notFound();
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (id === null) return notFound();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const parsed = validateUpdate(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const todo = await updateTodo(id, parsed.value);
    return todo ? NextResponse.json(todo) : notFound();
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (id === null) return notFound();
  try {
    return (await deleteTodo(id))
      ? new NextResponse(null, { status: 204 })
      : notFound();
  } catch (err) {
    return serverError(err);
  }
}
