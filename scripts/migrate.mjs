import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("ไม่พบ DATABASE_URL (ตั้งค่าใน environment ก่อนรัน)");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const sql = ["schema.sql", "seed.sql"]
  .map((f) => readFileSync(join(here, "..", "db", f), "utf8"))
  .join("\n");

const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  await client.query(sql);
  console.log("migrate สำเร็จ");
} catch (err) {
  console.error("migrate ล้มเหลว:", err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
