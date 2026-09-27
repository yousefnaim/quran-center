import { ArrowRightIcon, PencilIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { AttendanceSheet } from "@/features/tajweed/components/attendance-sheet";
import { CourseLevelBadge, CourseStatusBadge } from "@/features/tajweed/components/course-badges";
import { CourseDetails } from "@/features/tajweed/components/course-details";
import { CourseRoster } from "@/features/tajweed/components/course-roster";
import { MyTajweedRequests } from "@/features/tajweed/components/my-tajweed-requests";
import { RequestCourseUpdateDialog } from "@/features/tajweed/components/request-course-update-dialog";
import {
  getAttendanceSheetData,
  getCourse,
  getCourseRoster,
  listPendingTajweedRequests,
} from "@/features/tajweed/queries";

export const metadata: Metadata = { title: "دورة الأحكام" };

export default async function TeacherCoursePage({ params, searchParams }: PageProps<"/teacher/tajweed/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  // RLS returns nothing for courses the teacher does not run.
  const [course, roster, requests] = await Promise.all([
    getCourse(id),
    getCourseRoster(id),
    listPendingTajweedRequests(id),
  ]);
  if (!course) notFound();

  const { session } = await searchParams;
  const attendance = await getAttendanceSheetData(course, typeof session === "string" ? session : undefined);
  const pendingUpdate = requests.find((r) => r.kind === "update_course");
  const pendingRemovalIds = requests.flatMap((r) => (r.kind === "remove_student" && r.student ? [r.student.id] : []));

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/teacher/tajweed">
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
          <RequestCourseUpdateDialog
            course={course}
            pending={pendingUpdate && { changes: pendingUpdate.changes, reason: pendingUpdate.reason }}
            trigger={
              <Button variant="outline">
                <PencilIcon data-icon="inline-start" />
                {pendingUpdate ? "تعديل طلبي" : "طلب تعديل الموعد أو المكان"}
              </Button>
            }
          />
        }
      />

      <MyTajweedRequests requests={requests} />
      <CourseDetails course={course} />
      <AttendanceSheet courseId={course.id} students={roster} {...attendance} />
      <CourseRoster courseId={course.id} students={roster} mode="teacher" pendingRemovalIds={pendingRemovalIds} />
    </div>
  );
}
