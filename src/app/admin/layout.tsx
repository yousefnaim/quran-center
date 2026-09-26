import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/features/auth/session";
import { getPendingRegistrationCount } from "@/features/dashboard/queries";
import { getPendingEditCount } from "@/features/profile-edits/queries";
import { getPendingTeacherRequestCount } from "@/features/teacher-requests/queries";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("admin");
  const [registrations, edits, teacherRequests] = await Promise.all([
    getPendingRegistrationCount(),
    getPendingEditCount(),
    getPendingTeacherRequestCount(),
  ]);

  return (
    <AppShell user={{ ...user, role: "admin" }} badges={{ approvals: registrations + edits + teacherRequests }}>
      {children}
    </AppShell>
  );
}
