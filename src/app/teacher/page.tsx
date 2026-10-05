import { BookOpenTextIcon, ScrollTextIcon, UsersRoundIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { requireRole } from "@/features/auth/session";
import { HalaqaCard } from "@/features/halaqat/components/halaqa-card";
import { listHalaqat } from "@/features/halaqat/queries";
import { listCourses } from "@/features/tajweed/queries";
import { getMyAttendance } from "@/features/attendance/personal-queries";
import { PersonalAttendanceHistory } from "@/features/attendance/components/personal-attendance";

export const metadata: Metadata = { title: "حلقاتي" };

export default async function TeacherHomePage() {
  const user = await requireRole("teacher");
  const [halaqat, courses, attendance] = await Promise.all([listHalaqat(), listCourses(), getMyAttendance()]);
  const totalStudents = halaqat.reduce((sum, h) => sum + h.student_count, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`السلام عليكم، ${user.fullName.split(" ")[0]}`}
        description="حلقاتك ودوراتك وطلابك في مكان واحد"
      />

      <section className="grid gap-4 sm:grid-cols-3" aria-label="إحصائيات">
        <StatCard label="حلقاتي" value={halaqat.length} icon={BookOpenTextIcon} />
        <StatCard label="طلابي" value={totalStudents} icon={UsersRoundIcon} tone="gold" href="/teacher/students" />
        <StatCard
          label="دورات الأحكام"
          value={courses.length}
          icon={ScrollTextIcon}
          hint={courses.length ? `${courses.filter((c) => c.status === "active").length} جارية` : undefined}
          href="/teacher/tajweed"
        />
      </section>

      <PersonalAttendanceHistory rows={attendance} role="teacher" />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">الحلقات المسندة إليك</h2>
        {halaqat.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed bg-card py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BookOpenTextIcon />
              </EmptyMedia>
              <EmptyTitle>لم تُسند إليك أي حلقة بعد</EmptyTitle>
              <EmptyDescription>تواصل مع إدارة المركز لربطك بحلقتك.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {halaqat.map((halaqa) => (
              <li key={halaqa.id}>
                <HalaqaCard halaqa={halaqa} href={`/teacher/halaqat/${halaqa.id}`} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
