import { formatClock } from "@/lib/format";
import { WEEKDAY_LABELS, WEEKDAY_ORDER, type TajweedCourseStatus } from "@/lib/labels";

/** The center's time zone: "today" for sessions and course status follows it, not the server's. */
export const CENTER_TIME_ZONE = "Asia/Hebron";

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CENTER_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

type Schedule = { days: number[]; start_date: string; end_date: string };

/** Today's date in the center as `YYYY-MM-DD`. */
export function centerToday(now = new Date()): string {
  return isoDateFormatter.format(now);
}

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

/** Day of week of a `YYYY-MM-DD` date, 0 = Sunday. */
export function weekdayOf(iso: string): number {
  return toUtcDate(iso).getUTCDay();
}

export function addDays(iso: string, days: number): string {
  const date = toUtcDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function courseStatus(course: Pick<Schedule, "start_date" | "end_date">, today = centerToday()) {
  const status: TajweedCourseStatus =
    today < course.start_date ? "upcoming" : today > course.end_date ? "finished" : "active";
  return status;
}

/** Whether attendance can be taken for `date`: a course day, within the course dates, not in the future. */
export function isSessionDate(course: Schedule, date: string, today = centerToday()): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    date >= course.start_date &&
    date <= course.end_date &&
    date <= today &&
    course.days.includes(weekdayOf(date))
  );
}

/** Session dates that already happened, newest first. */
export function pastSessionDates(course: Schedule, today = centerToday()): string[] {
  const dates: string[] = [];
  let date = course.end_date < today ? course.end_date : today;
  while (date >= course.start_date) {
    if (course.days.includes(weekdayOf(date))) dates.push(date);
    date = addDays(date, -1);
  }
  return dates;
}

/** The next session on or after today, or null when the course has ended. */
export function nextSessionDate(course: Schedule, today = centerToday()): string | null {
  let date = course.start_date > today ? course.start_date : today;
  for (let i = 0; i < 7 && date <= course.end_date; i++) {
    if (course.days.includes(weekdayOf(date))) return date;
    date = addDays(date, 1);
  }
  return null;
}

/** "السبت، الإثنين" in the center's week order. */
export function formatDays(days: readonly number[]): string {
  return WEEKDAY_ORDER.filter((d) => days.includes(d))
    .map((d) => WEEKDAY_LABELS[d])
    .join("، ");
}

/** "16:30:00" → "4:30 م". */
export const formatTime = formatClock;

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}
