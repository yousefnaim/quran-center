import {
  CalendarDaysIcon,
  CalendarRangeIcon,
  ClockIcon,
  MapPinIcon,
  ScrollTextIcon,
  UserRoundIcon,
} from "lucide-react";

import { formatDate } from "@/lib/format";
import { formatDays, formatTimeRange, nextSessionDate } from "../schedule";
import type { MyTajweedCourse } from "../queries";
import { CourseLevelBadge, CourseStatusBadge } from "./course-badges";

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-muted-foreground [&_svg]:size-4" aria-hidden>
        {icon}
      </span>
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

/** The student's tajweed courses with schedule, place, teachers and own attendance. */
export function StudentTajweedCourses({ courses }: { courses: MyTajweedCourse[] }) {
  if (courses.length === 0) return null;

  return (
    <section aria-labelledby="tajweed-title" className="space-y-3">
      <h2 id="tajweed-title" className="flex items-center gap-2 text-lg font-semibold">
        <ScrollTextIcon className="size-5 text-primary" aria-hidden />
        دورات الأحكام
      </h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {courses.map((course) => {
          const next = course.status === "finished" ? null : nextSessionDate(course);
          const total = course.present + course.absent + course.excused;
          return (
            <li key={course.id} className="flex flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
              <div className="flex items-start justify-between gap-3">
                <h3 className="leading-snug font-semibold">{course.name}</h3>
                <CourseStatusBadge status={course.status} />
              </div>
              <div className="mt-1.5">
                <CourseLevelBadge level={course.level} />
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <Row icon={<CalendarDaysIcon />} label="الأيام">
                  {formatDays(course.days)}
                </Row>
                <Row icon={<ClockIcon />} label="الوقت">
                  <span className="tabular">{formatTimeRange(course.start_time, course.end_time)}</span>
                </Row>
                <Row icon={<MapPinIcon />} label="المكان">
                  {course.location}
                </Row>
                <Row icon={<CalendarRangeIcon />} label="مدة الدورة">
                  من {formatDate(course.start_date)} إلى {formatDate(course.end_date)}
                </Row>
                {course.teachers.length > 0 && (
                  <Row icon={<UserRoundIcon />} label="المحفّظ">
                    {course.teachers.join("، ")}
                  </Row>
                )}
              </dl>

              {course.notes && <p className="mt-3 text-xs text-muted-foreground">{course.notes}</p>}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                <span className="text-muted-foreground">
                  {next ? (
                    <>
                      الجلسة القادمة: <span className="font-medium text-foreground">{formatDate(next)}</span>
                    </>
                  ) : (
                    "انتهت الدورة"
                  )}
                </span>
                {total > 0 && (
                  <span className="text-muted-foreground">
                    حضرت <span className="tabular font-semibold text-foreground">{course.present}</span> من{" "}
                    <span className="tabular font-semibold text-foreground">{total}</span> جلسة
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
