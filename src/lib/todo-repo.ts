import { getPool } from "@/lib/db";
import type { CreateTodoInput, Todo, UpdateTodoInput } from "@/types/todo";

const COLUMNS = "id, title, description, completed, created_at, updated_at";

export async function listTodos(): Promise<Todo[]> {
  const { rows } = await getPool().query<Todo>(
    `SELECT ${COLUMNS} FROM todos ORDER BY created_at DESC, id DESC`,
  );
  return rows;
}

export async function getTodo(id: number): Promise<Todo | null> {
  const { rows } = await getPool().query<Todo>(
    `SELECT ${COLUMNS} FROM todos WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createTodo(input: CreateTodoInput): Promise<Todo> {
  const { rows } = await getPool().query<Todo>(
    `INSERT INTO todos (title, description) VALUES ($1, $2) RETURNING ${COLUMNS}`,
    [input.title, input.description],
  );
  return rows[0];
}

export async function updateTodo(
  id: number,
  input: UpdateTodoInput,
): Promise<Todo | null> {
  // COALESCE: field ที่ไม่ส่งมา (null) คงค่าเดิมไว้
  const { rows } = await getPool().query<Todo>(
    `UPDATE todos
        SET title       = COALESCE($2, title),
            description = COALESCE($3, description),
            completed   = COALESCE($4, completed),
            updated_at  = NOW()
      WHERE id = $1
      RETURNING ${COLUMNS}`,
    [id, input.title ?? null, input.description ?? null, input.completed ?? null],
  );
  return rows[0] ?? null;
}

export async function deleteTodo(id: number): Promise<boolean> {
  const result = await getPool().query("DELETE FROM todos WHERE id = $1", [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function pingDb(): Promise<void> {
  await getPool().query("SELECT 1");
}
