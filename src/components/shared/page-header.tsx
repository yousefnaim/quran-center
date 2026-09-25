import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  description?: React.ReactNode;
  /** Small count shown next to the title (e.g. number of records). */
  count?: number;
  actions?: React.ReactNode;
  className?: string;
};

export function PageHeader({ title, description, count, actions, className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 space-y-1">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-foreground">
          {title}
          {count !== undefined && (
            <span className="tabular rounded-full bg-secondary px-2.5 py-0.5 text-sm font-semibold text-secondary-foreground">
              {count}
            </span>
          )}
        </h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
