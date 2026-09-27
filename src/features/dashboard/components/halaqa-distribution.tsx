import Link from "next/link";

import type { HalaqaOverview } from "@/features/halaqat/queries";

/** Horizontal bar chart of students per halaqa (pure CSS, RTL-aware). */
export function HalaqaDistribution({
  halaqat,
  hrefBase = "/admin/halaqat",
}: {
  halaqat: HalaqaOverview[];
  hrefBase?: string;
}) {
  const max = Math.max(1, ...halaqat.map((h) => h.student_count));

  return (
    <ul className="space-y-3.5" aria-label="توزيع الطلاب على الحلقات">
      {halaqat.map((h) => {
        const pct = Math.round((h.student_count / max) * 100);
        return (
          <li key={h.id}>
            <Link
              href={`${hrefBase}/${h.id}`}
              className="group block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-medium group-hover:text-primary">{h.name}</span>
                <span className="tabular shrink-0 font-semibold text-muted-foreground">{h.student_count}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-linear-to-l from-brand-500 to-brand-700 transition-all group-hover:from-gold-400 group-hover:to-gold-600"
                  style={{ width: `${Math.max(pct, 3)}%` }}
                />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
