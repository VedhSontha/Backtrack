// Applies SQL files to the Supabase Postgres database.
// Usage: node scripts/db-apply.mjs supabase/migrations/0001_init.sql [more.sql ...]
// Reads SUPABASE_DB_URL from .env.local. Prints NOTICE lines (used by supabase/tests/rls.sql).
import { readFileSync } from "node:fs";
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local" });
const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("SUPABASE_DB_URL is not set in .env.local");
  process.exit(1);
}
const files = process.argv.slice(2);
if (!files.length) {
  console.error("Pass at least one .sql file");
  process.exit(1);
}
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
client.on("notice", (n) => console.log("NOTICE:", n.message));
await client.connect();
try {
  for (const f of files) {
    console.log(`-- applying ${f}`);
    await client.query(readFileSync(f, "utf8"));
    console.log(`-- ok ${f}`);
  }
} catch (e) {
  console.error("ERROR:", e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
