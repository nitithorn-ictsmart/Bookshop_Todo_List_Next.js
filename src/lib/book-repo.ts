import { getPool } from "@/lib/db";
import type { Book, BookFilter } from "@/types/book";

const COLUMNS = "isbn, title, author, publisher, publish_year";

// escape % _ \ เพื่อให้ค่าที่ผู้ใช้ส่งมาเป็นข้อความธรรมดา ไม่ใช่ wildcard ของ LIKE
const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

export async function listBooks(filter: BookFilter = {}): Promise<Book[]> {
  const where: string[] = [];
  const params: string[] = [];
  if (filter.author) {
    params.push(like(filter.author));
    where.push(`author ILIKE $${params.length}`);
  }
  if (filter.publisher) {
    params.push(like(filter.publisher));
    where.push(`publisher ILIKE $${params.length}`);
  }
  const { rows } = await getPool().query<Book>(
    `SELECT ${COLUMNS} FROM books
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY author, publish_year, isbn`,
    params,
  );
  return rows;
}

export async function getBookByIsbn(isbn: string): Promise<Book | null> {
  const { rows } = await getPool().query<Book>(
    `SELECT ${COLUMNS} FROM books WHERE isbn = $1`,
    [isbn],
  );
  return rows[0] ?? null;
}

export async function pingDb(): Promise<void> {
  await getPool().query("SELECT 1");
}
