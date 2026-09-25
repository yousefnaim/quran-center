import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type StepperProps = {
  steps: readonly { title: string }[];
  /** Zero-based index of the active step. */
  current: number;
  className?: string;
};

/** Horizontal progress indicator for multi-step forms (direction-aware). */
export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol className={cn("flex items-start", className)} aria-label="خطوات النموذج">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step.title} className="flex flex-1 items-start last:flex-none">
            <div className="flex flex-col items-center gap-2 text-center">
              <span
                aria-current={active ? "step" : undefined}
                className={cn(
                  "grid size-9 place-items-center rounded-full text-sm font-bold ring-2 transition-colors duration-300",
                  done && "bg-primary text-primary-foreground ring-primary",
                  active && "bg-primary text-primary-foreground ring-primary/25 ring-offset-2 ring-offset-card",
                  !done && !active && "bg-muted text-muted-foreground ring-border",
                )}
              >
                {done ? <CheckIcon className="size-4" aria-hidden /> : <span className="tabular">{index + 1}</span>}
              </span>
              <span
                className={cn(
                  "max-w-28 text-xs leading-tight font-medium",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {step.title}
                <span className="sr-only">{done ? " (مكتملة)" : active ? " (الحالية)" : ""}</span>
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className="mx-2 mt-[1.125rem] h-0.5 flex-1 overflow-hidden rounded-full bg-border" aria-hidden>
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                  style={{ width: done ? "100%" : "0%" }}
                />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
