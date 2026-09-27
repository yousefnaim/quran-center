import { BadgeCheckIcon, BookOpenTextIcon, DownloadIcon, ScrollTextIcon, UsersRoundIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/features/auth/session";
import { HalaqaDistribution } from "@/features/dashboard/components/halaqa-distribution";
import { listHalaqat } from "@/features/halaqat/queries";
import { listStudents } from "@/features/students/queries";
import { getMyStages } from "@/features/supervisors/queries";
import { listCourses } from "@/features/tajweed/queries";
import { STAGE_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "لوحة المتابعة" };

export default async function SupervisorHomePage() {
  const user = await requireRole("supervisor");
  // RLS limits students (and so halaqa counts and courses) to the supervisor's stages.
  const [stages, students, halaqat, courses] = await Promise.all([
    getMyStages(user.id),
    listStudents(),
    listHalaqat({ orderBy: "students" }),
    listCourses(),
  ]);
  const withStudents = halaqat.filter((h) => h.student_count > 0);
  const perStage = stages.map((stage) => `${STAGE_LABELS[stage]}: ${students.filter((s) => s.stage === stage).length}`);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`السلام عليكم، ${user.fullName.split(" ")[0]}`}
        description={`متابعة طلاب المرحلة ${stages.map((s) => STAGE_LABELS[s]).join(" و")} في الحلقات ودورات الأحكام`}
        actions={
          <Button asChild variant="outline">
            <a href="/supervisor/export/students" download>
              <DownloadIcon data-icon="inline-start" />
              تصدير طلابي (Excel)
            </a>
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="إحصائيات">
        <StatCard
          label="الطلاب"
          value={students.length}
          icon={UsersRoundIcon}
          href="/supervisor/students"
          hint={stages.length > 1 ? perStage.join(" · ") : undefined}
        />
        <StatCard
          label="الحلقات"
          value={withStudents.length}
          icon={BookOpenTextIcon}
          tone="gold"
          href="/supervisor/halaqat"
          hint="حلقات فيها طلاب من مراحلك"
        />
        <StatCard
          label="دورات الأحكام"
          value={courses.length}
          icon={ScrollTextIcon}
          href="/supervisor/tajweed"
          hint={`${courses.filter((c) => c.status === "active").length} جارية`}
        />
        <StatCard
          label="مكفولون"
          value={students.filter((s) => s.sponsorship === "sponsored").length}
          icon={BadgeCheckIcon}
          tone="success"
          href="/supervisor/students?sponsorship=sponsored"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">توزيع طلابك على الحلقات</CardTitle>
          <CardDescription>عدد طلاب مراحلك في كل حلقة</CardDescription>
        </CardHeader>
        <CardContent>
          {withStudents.length === 0 ? (
            <p className="text-sm text-muted-foreground">لا يوجد طلاب من مراحلك في الحلقات بعد.</p>
          ) : (
            <HalaqaDistribution halaqat={withStudents} hrefBase="/supervisor/halaqat" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
