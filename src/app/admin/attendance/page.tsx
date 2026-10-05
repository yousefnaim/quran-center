import type { Metadata } from "next";
import { AttendancePage } from "@/features/attendance/components/attendance-page";
export const metadata: Metadata = { title: "الحضور والغياب" };
export default async function Page({ searchParams }: PageProps<"/admin/attendance">) {
  return <AttendancePage role="admin" params={await searchParams} />;
}
