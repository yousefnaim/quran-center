import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/features/auth/session";
import { getPendingRegistrationCount } from "@/features/dashboard/queries";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("admin");
  const pending = await getPendingRegistrationCount();

  return (
    <AppShell user={{ ...user, role: "admin" }} badges={{ approvals: pending }}>
      {children}
    </AppShell>
  );
}
