import { ScrollTextIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { CourseCard } from "@/features/tajweed/components/course-card";
import { MyTajweedRequests } from "@/features/tajweed/components/my-tajweed-requests";
import { listCourses, listPendingTajweedRequests } from "@/features/tajweed/queries";

export const metadata: Metadata = { title: "دورات الأحكام" };

export default async function TeacherTajweedPage() {
  // RLS: only the courses assigned to this teacher, and their own requests.
  const [courses, requests] = await Promise.all([listCourses(), listPendingTajweedRequests()]);

  return (
    <div className="space-y-6">
      <PageHeader title="دورات الأحكام" count={courses.length} description="الدورات المسندة إليك وطلابها" />
      <MyTajweedRequests requests={requests} />

      {courses.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ScrollTextIcon />
            </EmptyMedia>
            <EmptyTitle>لم تُسند إليك أي دورة أحكام</EmptyTitle>
            <EmptyDescription>تسند إدارة المركز دورات الأحكام إلى المحفّظين.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} href={`/teacher/tajweed/${course.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
