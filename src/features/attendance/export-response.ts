import "server-only";
import type { NextRequest } from "next/server";
import { authorize } from "@/features/auth/session";
import { xlsxResponse } from "@/features/exports/students-workbook";
import { readReportFilters } from "./schemas";
import { reportDetails } from "./queries";
import { buildAttendanceWorkbook } from "./workbook";

export async function attendanceExportResponse(request: NextRequest, role: "admin" | "teacher") {
  const user = await authorize(role);
  if (!user) return new Response("Forbidden", { status: 403 });
  const parsed = readReportFilters(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return new Response("فلاتر غير صالحة", { status: 400 });
  if (role === "teacher" && parsed.data.kind !== "students") return new Response("Forbidden", { status: 403 });
  const rows = await reportDetails(parsed.data);
  const buffer = await buildAttendanceWorkbook(rows, `${parsed.data.from} — ${parsed.data.to}`);
  return xlsxResponse(buffer, `الحضور ${parsed.data.from} - ${parsed.data.to}.xlsx`);
}
