import type { NextRequest } from "next/server";
import { z } from "zod";

import { authorize } from "@/features/auth/session";
import { courseExportResponse } from "@/features/exports/responses";

/** GET /supervisor/export/tajweed/:id → .xlsx of the course roster, limited to the supervisor's stages. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/supervisor/export/tajweed/[id]">) {
  const user = await authorize("supervisor");
  if (!user) return new Response("Forbidden", { status: 403 });

  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return courseExportResponse(id);
}
