import { ClockIcon, FlagIcon, PercentIcon, TrophyIcon } from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import { cn } from "@/lib/utils";
import { formatResultCount } from "../format";
import { passRate } from "../stats";
import type { ExamStatCounts } from "../types";

export function ExamStatsRow({ stats }: { stats: ExamStatCounts }) {
  const rate = passRate(stats.passedThisYear, stats.failedThisYear);
  const results = stats.passedThisYear + stats.failedThisYear;

  return (
    <section
      aria-label="إحصائيات الاختبارات"
      className={cn("grid gap-4 sm:grid-cols-2", stats.pending === null ? "lg:grid-cols-3" : "xl:grid-cols-4")}
    >
      <StatCard label="المرشّحون الآن" value={stats.candidates} icon={FlagIcon} tone="gold" />
      <StatCard label="الناجحون هذا العام" value={stats.passedThisYear} icon={TrophyIcon} tone="success" />
      <StatCard
        label="نسبة النجاح هذا العام"
        value={rate === null ? "—" : `${rate}%`}
        icon={PercentIcon}
        tone="brand"
        hint={results ? `من ${formatResultCount(results)}` : "لا توجد نتائج بعد"}
      />
      {stats.pending !== null && (
        <StatCard
          label="ترشيحات بانتظار الاعتماد"
          value={stats.pending}
          icon={ClockIcon}
          tone={stats.pending > 0 ? "warning" : "muted"}
          href="/admin/approvals#exams-title"
        />
      )}
    </section>
  );
}
