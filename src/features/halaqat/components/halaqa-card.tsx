import { BookOpenTextIcon, UserRoundIcon, UsersRoundIcon } from "lucide-react";
import Link from "next/link";

import type { HalaqaOverview } from "../queries";

/** Summary card linking to a halaqa's detail page. */
export function HalaqaCard({ halaqa, href }: { halaqa: HalaqaOverview; href: string }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border transition-all hover:-translate-y-0.5 hover:shadow-lift hover:ring-primary/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <BookOpenTextIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="line-clamp-2 leading-snug font-semibold">{halaqa.name}</h3>
          {halaqa.notes && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{halaqa.notes}</p>}
        </div>
      </div>

      <div className="mt-auto space-y-2 pt-5 text-sm">
        <p className="flex items-start gap-2 text-muted-foreground">
          <UserRoundIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="line-clamp-2">
            {halaqa.teachers.length ? halaqa.teachers.map((t) => t.full_name).join("، ") : "لا يوجد محفّظ"}
          </span>
        </p>
        <p className="flex items-center gap-2">
          <UsersRoundIcon className="size-4 text-muted-foreground" aria-hidden />
          <span className="tabular font-semibold">{halaqa.student_count}</span>
          <span className="text-muted-foreground">طالب</span>
        </p>
      </div>
    </Link>
  );
}
