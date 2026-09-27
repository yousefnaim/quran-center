import { ArrowRightIcon, DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { CourseLevelBadge, CourseStatusBadge } from "@/features/tajweed/components/course-badges";
import { CourseDetails } from "@/features/tajweed/components/course-details";
import { CourseRoster } from "@/features/tajweed/components/course-roster";
import { getCourse, getCourseRoster } from "@/features/tajweed/queries";

export const metadata: Metadata = { title: "دورة الأحكام" };

export default async function SupervisorCoursePage({ params }: PageProps<"/supervisor/tajweed/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  // The roster RPC returns only students of the supervisor's stages.
  const [course, roster] = await Promise.all([getCourse(id), getCourseRoster(id)]);
  if (!course) notFound();

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/supervisor/tajweed">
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
            <span>· طلاب مراحلك في الدورة</span>
          </span>
        }
        actions={
          <Button asChild variant="outline">
            <a href={`/supervisor/export/tajweed/${course.id}`} download>
              <DownloadIcon data-icon="inline-start" />
              تصدير Excel
            </a>
          </Button>
        }
      />

      <CourseDetails course={course} />
      <CourseRoster courseId={course.id} students={roster} mode="supervisor" />
    </div>
  );
}
