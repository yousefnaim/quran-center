// Runs a command with variables from .env.local, expanding `@VAR@` in its arguments
// (a placeholder no shell touches, so it works from cmd, PowerShell and sh alike).
// Usage: node scripts/with-env.mjs npx supabase db push --db-url @SUPABASE_DB_URL@
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const [command, ...args] = process.argv.slice(2);
const expanded = args.map((arg) =>
  arg.replace(/@([A-Z0-9_]+)@/g, (_, name) => {
    const value = process.env[name];
    if (!value) {
      console.error(`Missing ${name} in .env.local`);
      process.exit(1);
    }
    return value;
  }),
);

const result = spawnSync(command, expanded, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(result.status ?? 1);
