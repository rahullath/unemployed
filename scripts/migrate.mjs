// Applies db/schema.sql before each build. With no database configured it does nothing,
// so a plain `next build` on a laptop still works.
import { readFileSync } from "node:fs";
import postgres from "postgres";

const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL || process.env.DATABASE_URL;
if (!url) {
  console.log("migrate: no database variables set, skipping");
  process.exit(0);
}
const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
try {
  await sql.unsafe(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  console.log("migrate: schema is up to date");
} finally {
  await sql.end();
}
