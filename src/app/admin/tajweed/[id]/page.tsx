import {
  ArrowRightIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  PencilIcon,
  Trash2Icon,
  UserRoundPlusIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { AttendanceSheet } from "@/features/tajweed/components/attendance-sheet";
import { CourseLevelBadge, CourseStatusBadge } from "@/features/tajweed/components/course-badges";
import { CourseDetails } from "@/features/tajweed/components/course-details";
import { CourseFormDialog } from "@/features/tajweed/components/course-form-dialog";
import { CourseRoster } from "@/features/tajweed/components/course-roster";
import { DeleteCourseButton } from "@/features/tajweed/components/delete-course-button";
import { EnrollStudentsDialog } from "@/features/tajweed/components/enroll-students-dialog";
import {
  getAttendanceSheetData,
  getCourse,
  getCourseRoster,
  getPendingTajweedRequestCount,
  listEnrollableStudents,
} from "@/features/tajweed/queries";
import { listTeacherOptions } from "@/features/teachers/queries";

export async function generateMetadata({ params }: PageProps<"/admin/tajweed/[id]">): Promise<Metadata> {
  const { id } = await params;
  const course = z.uuid().safeParse(id).success ? await getCourse(id) : null;
  return { title: course?.name ?? "دورة الأحكام" };
}

export default async function AdminCoursePage({ params, searchParams }: PageProps<"/admin/tajweed/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [course, roster, enrollable, teacherOptions, pendingRequests] = await Promise.all([
    getCourse(id),
    getCourseRoster(id),
    listEnrollableStudents(id),
    listTeacherOptions(),
    getPendingTajweedRequestCount(id),
  ]);
  if (!course) notFound();

  const { session } = await searchParams;
  const attendance = await getAttendanceSheetData(course, typeof session === "string" ? session : undefined);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/admin/tajweed">
          <ArrowRightIcon data-icon="inline-start" />
          دورات الأحكام
        </Link>
      </Button>

      <PageHeader
        title={course.name}
        count={roster.length}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            <CourseStatusBadge status={course.status} />
            <CourseLevelBadge level={course.level} />
          </span>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <a href={`/admin/export/tajweed/${course.id}`} download>
                <DownloadIcon data-icon="inline-start" />
                تصدير Excel
              </a>
            </Button>
            <CourseFormDialog
              course={course}
              teacherOptions={teacherOptions}
              trigger={
                <Button variant="outline">
                  <PencilIcon data-icon="inline-start" />
                  تعديل
                </Button>
              }
            />
            <DeleteCourseButton
              courseId={course.id}
              courseName={course.name}
              studentCount={roster.length}
              trigger={
                <Button variant="destructive" size="icon" aria-label="حذف الدورة">
                  <Trash2Icon />
                </Button>
              }
            />
            <EnrollStudentsDialog
              courseId={course.id}
              courseName={course.name}
              students={enrollable}
              trigger={
                <Button variant="gold">
                  <UserRoundPlusIcon data-icon="inline-start" />
                  إضافة طلاب
                </Button>
              }
            />
          </>
        }
      />

      {pendingRequests > 0 && (
        <Link
          href="/admin/approvals#tajweed-requests-title"
          className="flex items-center gap-3 rounded-2xl bg-card bg-linear-to-b from-warning/10 to-warning/10 p-4 text-sm shadow-soft ring-1 ring-warning/40 transition-shadow hover:ring-warning/70"
        >
          <ClipboardCheckIcon className="size-5 shrink-0 text-warning-foreground dark:text-warning" aria-hidden />
          <span className="flex-1">
            للمحفّظين <span className="tabular font-semibold">{pendingRequests}</span> طلب على هذه الدورة بانتظار
            اعتمادك
          </span>
          <span className="font-medium text-primary">مراجعة</span>
        </Link>
      )}

      <CourseDetails course={course} />
      <CourseRoster courseId={course.id} students={roster} mode="admin" />
      <AttendanceSheet courseId={course.id} students={roster} {...attendance} />
    </div>
  );
}
