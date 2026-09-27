import type { NextRequest } from "next/server";
import { z } from "zod";

import { authorize } from "@/features/auth/session";
import { courseExportResponse } from "@/features/exports/responses";

/** GET /admin/export/tajweed/:id → .xlsx of the course roster with attendance. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/admin/export/tajweed/[id]">) {
  const user = await authorize("admin");
  if (!user) return new Response("Forbidden", { status: 403 });

  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return courseExportResponse(id);
}
