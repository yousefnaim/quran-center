import { CalendarDaysIcon, ClockIcon, MapPinIcon, ScrollTextIcon, UserRoundIcon, UsersRoundIcon } from "lucide-react";
import Link from "next/link";

import { formatDays, formatTimeRange } from "../schedule";
import type { TajweedCourse } from "../queries";
import { CourseLevelBadge, CourseStatusBadge } from "./course-badges";

/** Summary card linking to a course's detail page. */
export function CourseCard({ course, href }: { course: TajweedCourse; href: string }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border transition-all hover:-translate-y-0.5 hover:shadow-lift hover:ring-primary/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <ScrollTextIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 leading-snug font-semibold">{course.name}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <CourseStatusBadge status={course.status} />
            <CourseLevelBadge level={course.level} />
          </div>
        </div>
      </div>

      <dl className="mt-auto space-y-2 pt-5 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <dt className="sr-only">الأيام</dt>
          <CalendarDaysIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <dd>{formatDays(course.days)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">الوقت</dt>
          <ClockIcon className="size-4 shrink-0" aria-hidden />
          <dd className="tabular">{formatTimeRange(course.start_time, course.end_time)}</dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="sr-only">المكان</dt>
          <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <dd className="line-clamp-1">{course.location}</dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="sr-only">المحفّظون</dt>
          <UserRoundIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <dd className="line-clamp-2">
            {course.teachers.length ? course.teachers.map((t) => t.full_name).join("، ") : "لا يوجد محفّظ"}
          </dd>
        </div>
        <div className="flex items-center gap-2 text-foreground">
          <dt className="sr-only">الطلاب</dt>
          <UsersRoundIcon className="size-4 text-muted-foreground" aria-hidden />
          <dd>
            <span className="tabular font-semibold">{course.student_count}</span>{" "}
            <span className="text-muted-foreground">طالب</span>
          </dd>
        </div>
      </dl>
    </Link>
  );
}
