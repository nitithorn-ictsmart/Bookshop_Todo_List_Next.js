import { NextResponse } from "next/server";
import { pingDb } from "@/lib/book-repo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await pingDb();
    return NextResponse.json({ status: "ok", api: "up", db: "up" });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { status: "error", api: "up", db: "down" },
      { status: 503 },
    );
  }
}
