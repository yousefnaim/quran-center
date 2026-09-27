import type { NextRequest } from "next/server";

import { authorize } from "@/features/auth/session";
import { studentsExportResponse } from "@/features/exports/responses";
import { parseStudentFilters } from "@/features/students/schemas";

/** GET /admin/export/students?halaqa=&sponsorship=&q= → .xlsx of the filtered roster. */
export async function GET(request: NextRequest) {
  const user = await authorize("admin");
  if (!user) return new Response("Forbidden", { status: 403 });

  return studentsExportResponse(parseStudentFilters(Object.fromEntries(request.nextUrl.searchParams)));
}
