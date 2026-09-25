import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/features/auth/session";

export default async function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  const user = await requireRole("teacher");
  return <AppShell user={{ ...user, role: "teacher" }}>{children}</AppShell>;
}
