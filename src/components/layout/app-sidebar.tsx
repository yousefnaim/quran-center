"use client";

import {
  BookOpenTextIcon,
  CalendarCheckIcon,
  ClipboardCheckIcon,
  FileSpreadsheetIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  UserRoundCheckIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/shared/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { ROLE_HOME, type AppRole } from "@/features/auth/routes";

type NavItem = { href: string; label: string; icon: LucideIcon; badgeKey?: "approvals"; exact?: boolean };

const NAV: Record<Exclude<AppRole, "student">, { label: string; items: NavItem[] }[]> = {
  admin: [
    {
      label: "الإدارة",
      items: [
        { href: "/admin", label: "لوحة التحكم", icon: LayoutDashboardIcon, exact: true },
        { href: "/admin/approvals", label: "طلبات الاعتماد", icon: ClipboardCheckIcon, badgeKey: "approvals" },
      ],
    },
    {
      label: "المركز",
      items: [
        { href: "/admin/students", label: "الطلاب", icon: UsersRoundIcon },
        { href: "/admin/attendance", label: "الحضور والغياب", icon: CalendarCheckIcon },
        { href: "/admin/teachers", label: "المحفّظون", icon: UserRoundCheckIcon },
        { href: "/admin/halaqat", label: "الحلقات", icon: BookOpenTextIcon },
        { href: "/admin/tajweed", label: "دورات الأحكام", icon: ScrollTextIcon },
        { href: "/admin/exams", label: "الاختبارات", icon: GraduationCapIcon },
        { href: "/admin/supervisors", label: "المشرفون", icon: ShieldCheckIcon },
      ],
    },
    {
      label: "البيانات",
      items: [{ href: "/admin/import", label: "استيراد", icon: FileSpreadsheetIcon }],
    },
  ],
  teacher: [
    {
      label: "المحفّظ",
      items: [
        { href: "/teacher", label: "حلقاتي", icon: BookOpenTextIcon, exact: true },
        { href: "/teacher#my-attendance", label: "حضوري", icon: CalendarCheckIcon },
        { href: "/teacher/students", label: "طلابي", icon: UsersRoundIcon },
        { href: "/teacher/attendance", label: "الحضور والغياب", icon: CalendarCheckIcon },
        { href: "/teacher/tajweed", label: "دورات الأحكام", icon: ScrollTextIcon },
        { href: "/teacher/exams", label: "الاختبارات", icon: GraduationCapIcon },
      ],
    },
  ],
  supervisor: [
    {
      label: "المتابعة",
      items: [
        { href: "/supervisor", label: "لوحة المتابعة", icon: LayoutDashboardIcon, exact: true },
        { href: "/supervisor/students", label: "الطلاب", icon: UsersRoundIcon },
        { href: "/supervisor/halaqat", label: "الحلقات", icon: BookOpenTextIcon },
        { href: "/supervisor/tajweed", label: "دورات الأحكام", icon: ScrollTextIcon },
        { href: "/supervisor/exams", label: "الاختبارات", icon: GraduationCapIcon },
      ],
    },
  ],
};

type AppSidebarProps = {
  role: Exclude<AppRole, "student">;
  badges?: Partial<Record<"approvals", number>>;
  footer?: React.ReactNode;
};

export function AppSidebar({ role, badges, footer }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Sidebar side="right" collapsible="icon" variant="inset">
      <SidebarHeader className="pb-2">
        <Link
          href={ROLE_HOME[role]}
          className="rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Logo withText size="sm" priority className="group-data-[collapsible=icon]:[&>span:last-child]:hidden" />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {NAV[role].map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const badge = item.badgeKey ? badges?.[item.badgeKey] : undefined;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item)}
                        tooltip={item.label}
                        className="h-10 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-soft"
                      >
                        <Link href={item.href} onClick={() => isMobile && setOpenMobile(false)}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {badge ? (
                        <SidebarMenuBadge className="tabular rounded-full bg-gold px-1.5 text-gold-foreground peer-data-[active=true]/menu-button:bg-sidebar-primary-foreground peer-data-[active=true]/menu-button:text-sidebar-primary">
                          {badge}
                        </SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {footer && <SidebarFooter>{footer}</SidebarFooter>}
      <SidebarRail />
    </Sidebar>
  );
}
