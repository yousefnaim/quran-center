import type { NextRequest } from "next/server";
import { authorize } from "@/features/auth/session";
import { attendanceExportResponse } from "@/features/attendance/export-response";
export async function GET(request: NextRequest) {
  if (!(await authorize("admin"))) return new Response("Forbidden", { status: 403 });
  return attendanceExportResponse(request, "admin");
}
