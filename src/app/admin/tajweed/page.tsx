import { PlusIcon, ScrollTextIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { CourseCard } from "@/features/tajweed/components/course-card";
import { CourseFormDialog } from "@/features/tajweed/components/course-form-dialog";
import { listCourses } from "@/features/tajweed/queries";
import { listTeacherOptions } from "@/features/teachers/queries";

export const metadata: Metadata = { title: "دورات الأحكام" };

export default async function AdminTajweedPage() {
  const [courses, teacherOptions] = await Promise.all([listCourses(), listTeacherOptions()]);
  const active = courses.filter((c) => c.status === "active").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="دورات الأحكام"
        count={courses.length}
        description={`${active} دورة جارية الآن`}
        actions={
          <CourseFormDialog
            teacherOptions={teacherOptions}
            trigger={
              <Button variant="gold">
                <PlusIcon data-icon="inline-start" />
                دورة جديدة
              </Button>
            }
          />
        }
      />

      {courses.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ScrollTextIcon />
            </EmptyMedia>
            <EmptyTitle>لا توجد دورات أحكام بعد</EmptyTitle>
            <EmptyDescription>أنشئ أول دورة وحدّد موعدها ومكانها والمحفّظين عليها، ثم أضف الطلاب.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} href={`/admin/tajweed/${course.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
