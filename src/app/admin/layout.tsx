import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/features/auth/session";
import { getPendingRegistrationCount } from "@/features/dashboard/queries";
import { getPendingExamRequestCount } from "@/features/exams/queries";
import { getPendingEditCount } from "@/features/profile-edits/queries";
import { getPendingTajweedRequestCount } from "@/features/tajweed/queries";
import { getPendingTeacherRequestCount } from "@/features/teacher-requests/queries";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("admin");
  const [registrations, edits, teacherRequests, tajweedRequests, examRequests] = await Promise.all([
    getPendingRegistrationCount(),
    getPendingEditCount(),
    getPendingTeacherRequestCount(),
    getPendingTajweedRequestCount(),
    getPendingExamRequestCount(),
  ]);

  return (
    <AppShell
      user={{ ...user, role: "admin" }}
      badges={{ approvals: registrations + edits + teacherRequests + tajweedRequests + examRequests }}
    >
      {children}
    </AppShell>
  );
}
