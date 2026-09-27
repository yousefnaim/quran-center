import { Badge } from "@/components/ui/badge";
import { TAJWEED_LEVEL_LABELS, TAJWEED_STATUS_LABELS, type TajweedCourseStatus } from "@/lib/labels";

const STATUS_VARIANTS = { active: "success", upcoming: "gold", finished: "secondary" } as const;

export function CourseStatusBadge({ status }: { status: TajweedCourseStatus }) {
  return <Badge variant={STATUS_VARIANTS[status]}>{TAJWEED_STATUS_LABELS[status]}</Badge>;
}

export function CourseLevelBadge({ level }: { level: keyof typeof TAJWEED_LEVEL_LABELS }) {
  return <Badge variant="outline">مستوى {TAJWEED_LEVEL_LABELS[level]}</Badge>;
}
