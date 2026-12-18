import { NextResponse } from "next/server";
import { getBookByIsbn } from "@/lib/book-repo";
import { parseIsbn } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ isbn: string }> };

// GET /api/books/9786161000042  (ใส่ขีดได้: 978-616-1000-04-2)
export async function GET(_req: Request, { params }: Ctx) {
  const isbn = parseIsbn((await params).isbn);
  if (isbn === null)
    return NextResponse.json({ error: "invalid ISBN" }, { status: 400 });
  try {
    const book = await getBookByIsbn(isbn);
    return book
      ? NextResponse.json(book)
      : NextResponse.json({ error: "book not found" }, { status: 404 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}
