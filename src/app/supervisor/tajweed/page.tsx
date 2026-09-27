import { ScrollTextIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { CourseCard } from "@/features/tajweed/components/course-card";
import { listCourses } from "@/features/tajweed/queries";

export const metadata: Metadata = { title: "دورات الأحكام" };

export default async function SupervisorTajweedPage() {
  // RLS: courses with at least one student from the supervisor's stages; counts cover those students only.
  const courses = await listCourses();

  return (
    <div className="space-y-6">
      <PageHeader title="دورات الأحكام" count={courses.length} description="الدورات التي يشارك فيها طلاب من مراحلك" />

      {courses.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ScrollTextIcon />
            </EmptyMedia>
            <EmptyTitle>لا يوجد طلاب من مراحلك في دورات الأحكام</EmptyTitle>
            <EmptyDescription>تظهر الدورات هنا عندما تضيف الإدارة طلاباً من مراحلك إليها.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} href={`/supervisor/tajweed/${course.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
