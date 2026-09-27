/** Landing page for each role. Safe to import from the proxy (no server-only deps). */
export const ROLE_HOME = {
  admin: "/admin",
  teacher: "/teacher",
  supervisor: "/supervisor",
  student: "/student",
} as const;

export type AppRole = keyof typeof ROLE_HOME;

export const PROTECTED_PREFIXES = Object.values(ROLE_HOME);

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && value in ROLE_HOME;
}

/** Which role may open a given pathname, or null for public paths. */
export function roleForPath(pathname: string): AppRole | null {
  for (const [role, prefix] of Object.entries(ROLE_HOME) as [AppRole, string][]) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return role;
  }
  return null;
}
