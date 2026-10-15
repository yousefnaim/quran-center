import { BanIcon, CircleCheckBigIcon, CircleXIcon, ClockIcon, FlagIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EXAM_GRADE_LABELS, EXAM_SCOPE_LABELS, EXAM_STATUS_LABELS } from "@/lib/labels";
import type { ExamGrade, ExamScope, ExamStatus } from "../types";

const scoreFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

const STATUS_STYLES = {
  requested: { variant: "warning", icon: ClockIcon },
  candidate: { variant: "gold", icon: FlagIcon },
  passed: { variant: "success", icon: CircleCheckBigIcon },
  failed: { variant: "destructive", icon: CircleXIcon },
  rejected: { variant: "secondary", icon: BanIcon },
} as const;

export function ExamStatusBadge({ status }: { status: ExamStatus }) {
  const { variant, icon: Icon } = STATUS_STYLES[status];
  return (
    <Badge variant={variant}>
      <Icon aria-hidden />
      {EXAM_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ExamScopeBadge({ scope }: { scope: ExamScope }) {
  return <Badge variant="outline">{EXAM_SCOPE_LABELS[scope]}</Badge>;
}

/** «94 · ممتاز» — the score with its grade, or a dash before any result. */
export function ExamScore({ score, grade }: { score: number | null; grade: ExamGrade | null }) {
  if (score === null) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span dir="ltr" className="tabular font-semibold">
        {scoreFormatter.format(score)}
      </span>
      {grade && <Badge variant="outline">{EXAM_GRADE_LABELS[grade]}</Badge>}
    </span>
  );
}
