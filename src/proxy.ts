import { NextResponse, type NextRequest } from "next/server";

import { isAppRole, ROLE_HOME, roleForPath } from "@/features/auth/routes";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Optimistic routing only: refreshes the session and bounces users away from
 * areas of other roles using the role stamped in the JWT app_metadata.
 * Authoritative checks happen again in layouts, actions and RLS.
 */
export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const appMetadata = claims?.app_metadata as { role?: unknown } | undefined;
  const role = isAppRole(appMetadata?.role) ? appMetadata.role : null;
  const requiredRole = roleForPath(pathname);

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (requiredRole && !claims) return redirectTo("/login");
  if (requiredRole && role && role !== requiredRole) return redirectTo(ROLE_HOME[role]);
  if (pathname === "/login" && role) return redirectTo(ROLE_HOME[role]);

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|icon.png|apple-icon.png|favicon.ico).*)"],
};
