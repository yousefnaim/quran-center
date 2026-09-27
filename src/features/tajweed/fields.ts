import { formatDate } from "@/lib/format";
import { formatDays, formatTime } from "./schedule";
import type { RequestableCourseField } from "./schemas";

export const COURSE_FIELD_LABELS: Record<RequestableCourseField, string> = {
  location: "المكان",
  days: "الأيام",
  start_time: "من الساعة",
  end_time: "إلى الساعة",
  start_date: "تاريخ البداية",
  end_date: "تاريخ النهاية",
  notes: "ملاحظات",
};

/** Human-readable value of a course field, or null when empty. */
export function formatCourseValue(field: RequestableCourseField, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  switch (field) {
    case "days":
      return Array.isArray(value) ? formatDays(value as number[]) : null;
    case "start_time":
    case "end_time":
      return formatTime(String(value));
    case "start_date":
    case "end_date":
      return formatDate(String(value));
    default:
      return String(value);
  }
}
