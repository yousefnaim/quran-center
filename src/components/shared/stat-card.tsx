import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: "brand" | "gold" | "success" | "warning" | "muted";
  hint?: string;
  href?: string;
};

const TONES = {
  brand: "bg-secondary text-primary",
  gold: "bg-accent text-accent-foreground",
  success: "bg-success/12 text-success",
  warning: "bg-warning/20 text-warning-foreground dark:text-warning",
  muted: "bg-muted text-muted-foreground",
} as const;

export function StatCard({ label, value, icon: Icon, tone = "brand", hint, href }: StatCardProps) {
  const body = (
    <div
      className={cn(
        "group relative flex h-full items-center gap-4 overflow-hidden rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border transition-all",
        href && "hover:-translate-y-0.5 hover:shadow-lift hover:ring-primary/30",
      )}
    >
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl", TONES[tone])}>
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="tabular text-3xl leading-tight font-bold text-foreground">{value}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );

  return href ? (
    <Link
      href={href}
      className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {body}
    </Link>
  ) : (
    body
  );
}
