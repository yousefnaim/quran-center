// Runs supabase/tests/*.sql (pgTAP) against SUPABASE_DB_URL without Docker.
// Each file wraps itself in begin … rollback, so no data is left behind.
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

process.loadEnvFile(".env.local");
const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Missing SUPABASE_DB_URL in .env.local");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

let failed = 0;
try {
  for (const file of readdirSync("supabase/tests")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    console.log(`# ${file}`);
    const results = await client.query(readFileSync(`supabase/tests/${file}`, "utf8")).catch(async (error) => {
      await client.query("rollback").catch(() => undefined);
      throw error;
    });
    for (const result of [results].flat()) {
      for (const row of result.rows ?? []) {
        for (const value of Object.values(row)) {
          if (typeof value !== "string") continue;
          for (const line of value.split("\n")) {
            if (/^(not )?ok |^1\.\.\d+|^#/.test(line)) console.log(line);
            if (line.startsWith("not ok") || /Looks like you (failed|planned)/.test(line)) failed++;
          }
        }
      }
    }
  }
} finally {
  await client.end();
}

if (failed) {
  console.error(`\n✗ ${failed} failing line(s)`);
  process.exit(1);
}
console.log("\n✓ all database tests passed");
