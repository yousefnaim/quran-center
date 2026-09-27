import type { NextRequest } from "next/server";

import { authorize } from "@/features/auth/session";
import { studentsExportResponse } from "@/features/exports/responses";
import { parseStudentFilters } from "@/features/students/schemas";

/** GET /supervisor/export/students?halaqa=&stage=&q= → .xlsx of the supervisor's students (RLS: their stages). */
export async function GET(request: NextRequest) {
  const user = await authorize("supervisor");
  if (!user) return new Response("Forbidden", { status: 403 });

  return studentsExportResponse(parseStudentFilters(Object.fromEntries(request.nextUrl.searchParams)), "طلاب مراحلي");
}
