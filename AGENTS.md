<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Quran Center Dashboard — Agent Instructions

Arabic-only (RTL) management dashboard for a Quran memorization center.
Stack: Next.js 16 App Router · Supabase (Postgres + Auth + RLS) · Tailwind v4 ·
shadcn/ui (Radix, RTL) · Zod 4 · TanStack Table v9 · ExcelJS · Vitest.

## Roles

| Role      | Login                  | Can do                                                              |
| --------- | ---------------------- | ------------------------------------------------------------------- |
| `admin`   | national ID + password | everything: halaqat, teachers, students, approvals, Excel export    |
| `teacher` | national ID + password | read halaqat assigned to them, add/edit (not delete) their students |
| `student` | national ID only       | see a welcome page; unknown IDs submit a registration request       |

## Architecture

```text
src/
├── app/                 # routes only: thin pages/layouts composing feature code
├── features/<feature>/  # auth, students, teachers, halaqat, registrations, dashboard, exports
│   ├── schemas.ts       # Zod input validation (shared by client + server)
│   ├── queries.ts       # server-only reads (RLS-scoped client)
│   ├── actions.ts       # "use server" mutations
│   └── components/      # feature UI
├── components/ui        # shadcn primitives (generated, lightly themed)
├── components/shared    # cross-feature UI (DataTable, FormField, ConfirmDialog…)
├── components/layout    # AppShell, sidebar, user menu
├── lib/                 # env, supabase clients, formatting, labels, helpers
└── proxy.ts             # session refresh + optimistic role routing
supabase/migrations      # schema, RLS, RPCs — the source of truth for data rules
supabase/tests           # pgTAP RLS tests
scripts/seed.ts          # admin + demo data via the Admin API
```

## Rules

- **Authorization is layered**: proxy (optimistic, JWT `app_metadata.role`) →
  `requireRole()` in layouts/pages → `authorize()` in every Server Action and
  Route Handler → RLS in Postgres. Never skip the action-level check.
- Default to `createClient()` from `lib/supabase/server.ts` (RLS applies).
  `createAdminClient()` (service role) is only for auth-user management and the
  unauthenticated student/registration flows, always after validation.
- Every mutation: Zod-parse → authorize → mutate → `revalidatePath` → return
  `ActionResult`. Field errors use the form field names.
- Multi-step writes that must be atomic live in SQL functions (`save_halaqa`,
  `set_teacher_halaqat`, `approve_registration`).
- Schema changes go in a **new** migration file, then `npm run db:types`.
  Never hand-edit `database.types.ts` once the local DB runs.
- Auth users use synthetic emails from `features/auth/credentials.ts`.
  Student passwords are derived from `AUTH_SECRET`; student accounts are created
  lazily on first login.
- Design tokens live in `src/app/globals.css` (brand = emerald, gold = sand,
  from the logo). Use semantic classes (`bg-primary`, `text-muted-foreground`,
  `bg-gold`…), never raw hex values.
- RTL: use logical utilities (`ps/pe/ms/me/start/end`). Numbers, IDs and phones
  render with `dir="ltr"` and the `tabular` utility.
- Shared labels (roles, sponsorship, statuses, app name) are in `lib/labels.ts`;
  page copy is Arabic inline.
- Forms use `useFormAction` (no React auto-reset, inline field errors, toasts).
- Tables use `DataTable` with stable (memoized) columns; add a mobile card.

## Checks before handing off

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:db     # needs SUPABASE_DB_URL in .env.local
npm run build
```
