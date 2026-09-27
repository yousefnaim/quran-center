import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/features/auth/session";

export default async function SupervisorLayout({ children }: LayoutProps<"/supervisor">) {
  const user = await requireRole("supervisor");
  return <AppShell user={{ ...user, role: "supervisor" }}>{children}</AppShell>;
}
