import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalendarRangeIcon,
  ClockIcon,
  MapPinIcon,
  UserRoundIcon,
} from "lucide-react";

import { formatDate } from "@/lib/format";
import { formatDays, formatTimeRange, nextSessionDate } from "../schedule";
import type { TajweedCourse } from "../queries";

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm font-medium">{children}</dd>
      </div>
    </div>
  );
}

/** Schedule, place and teachers of a course. */
export function CourseDetails({ course }: { course: TajweedCourse }) {
  const next = course.status === "finished" ? null : nextSessionDate(course);

  return (
    <section aria-label="تفاصيل الدورة" className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Detail icon={<CalendarDaysIcon />} label="الأيام">
          {formatDays(course.days)}
        </Detail>
        <Detail icon={<ClockIcon />} label="الوقت">
          <span className="tabular">{formatTimeRange(course.start_time, course.end_time)}</span>
        </Detail>
        <Detail icon={<MapPinIcon />} label="المكان">
          {course.location}
        </Detail>
        <Detail icon={<CalendarRangeIcon />} label="مدة الدورة">
          من {formatDate(course.start_date)} إلى {formatDate(course.end_date)}
        </Detail>
        <Detail icon={<CalendarCheckIcon />} label="الجلسة القادمة">
          {next ? formatDate(next) : "انتهت الدورة"}
        </Detail>
        <Detail icon={<UserRoundIcon />} label="المحفّظون">
          {course.teachers.length ? course.teachers.map((t) => t.full_name).join("، ") : "لا يوجد"}
        </Detail>
      </dl>
      {course.notes && (
        <p className="mt-4 rounded-xl bg-accent/60 px-4 py-3 text-sm text-accent-foreground ring-1 ring-gold-200 dark:ring-gold-800">
          {course.notes}
        </p>
      )}
    </section>
  );
}
