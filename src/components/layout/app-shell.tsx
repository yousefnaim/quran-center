import { cookies } from "next/headers";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import type { SessionUser } from "@/features/auth/session";
import { ROLE_LABELS } from "@/lib/labels";
import { AppSidebar } from "./app-sidebar";
import { UserMenu } from "./user-menu";

type AppShellProps = {
  user: SessionUser & { role: "admin" | "teacher" | "supervisor" };
  badges?: Partial<Record<"approvals", number>>;
  children: React.ReactNode;
};

export async function AppShell({ user, badges, children }: AppShellProps) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        role={user.role}
        badges={badges}
        footer={<UserMenu fullName={user.fullName} roleLabel={ROLE_LABELS[user.role]} />}
      />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 rounded-t-xl border-b bg-background/80 px-3 backdrop-blur supports-backdrop-filter:bg-background/65 md:px-5">
          <SidebarTrigger className="-ms-1" aria-label="إظهار/إخفاء القائمة" />
          <Separator orientation="vertical" className="me-1 h-5!" />
          <p className="truncate text-sm text-muted-foreground">
            أهلاً، <span className="font-semibold text-foreground">{user.fullName}</span>
          </p>
          <div className="ms-auto flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl flex-1 animate-fade-up px-4 py-6 md:px-6 md:py-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
