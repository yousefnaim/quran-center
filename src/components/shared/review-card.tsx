import { ArrowLeftIcon, ClockIcon } from "lucide-react";
import { Fragment } from "react";

import { cn } from "@/lib/utils";

type ReviewCardProps = {
  title: React.ReactNode;
  /** Short facts under the title (ID, halaqa, sender), joined by dots. */
  meta?: React.ReactNode[];
  /** When the request was sent, already formatted. */
  sentAt: string;
  badge?: React.ReactNode;
  actions: React.ReactNode;
  children: React.ReactNode;
};

/** Shared frame for every card on the approvals page. */
export function ReviewCard({ title, meta = [], badge, actions, children, sentAt }: ReviewCardProps) {
  const facts = meta.filter(Boolean);
  return (
    <article className="flex h-full flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="leading-snug font-semibold text-pretty">{title}</h3>
          {facts.length > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
              {facts.map((item, i) => (
                <Fragment key={i}>
                  {i > 0 && <span aria-hidden>·</span>}
                  <span>{item}</span>
                </Fragment>
              ))}
            </p>
          )}
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <ClockIcon className="size-3" aria-hidden />
            {sentAt}
          </p>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </header>

      <div className="mt-4 flex-1 text-sm">{children}</div>

      <footer className="mt-5 flex flex-wrap gap-2 border-t pt-4">{actions}</footer>
    </article>
  );
}

type ChangeRowProps = {
  label: string;
  /** Current value, or null when the field is empty today. */
  before: string | null;
  /** Proposed value, or null when the change clears the field. */
  after: string | null;
  ltr?: boolean;
};

/** One field of a change request: what it is now and what it becomes. */
export function ChangeRow({ label, before, after, ltr }: ChangeRowProps) {
  const dir = ltr ? "ltr" : undefined;
  const tag = !before ? "إضافة" : !after ? "حذف" : null;

  return (
    <li className="rounded-xl bg-muted/50 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {tag && (
          <span
            className={cn(
              "rounded-full px-2 py-px text-[0.6875rem] font-medium",
              before ? "bg-destructive/10 text-destructive" : "bg-success/12 text-success",
            )}
          >
            {tag}
          </span>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        {before && (
          <>
            <span
              dir={dir}
              className={cn("text-muted-foreground line-through decoration-destructive/50", ltr && "tabular")}
            >
              {before}
            </span>
            {after && <ArrowLeftIcon className="size-3.5 shrink-0 text-muted-foreground" aria-label="إلى" />}
          </>
        )}
        {after && (
          <span dir={dir} className={cn("font-semibold text-primary", ltr && "tabular")}>
            {after}
          </span>
        )}
      </div>
    </li>
  );
}
