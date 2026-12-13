// Run the morning search from a laptop: POSTGRES_URL=... npm run daily  (add --send to email too)
import { runDaily } from "../lib/daily.ts";
import { sql } from "../lib/db.ts";

const report = await runDaily({ send: process.argv.includes("--send") });
console.log(JSON.stringify(report, null, 2));
await sql.end();
