"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type CheckboxListProps = {
  name: string;
  options: { id: string; label: string }[];
  defaultSelected?: string[];
  emptyText: string;
  className?: string;
  "aria-labelledby"?: string;
};

/** Multi-select as a scrollable list of checkboxes; posts every checked id under `name`. */
export function CheckboxList({
  name,
  options,
  defaultSelected = [],
  emptyText,
  className,
  ...aria
}: CheckboxListProps) {
  if (options.length === 0) {
    return <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <ScrollArea className={cn("max-h-48 rounded-lg border bg-card", className)}>
      <ul className="divide-y" role="group" {...aria}>
        {options.map((option) => (
          <li key={option.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted/60">
              <Checkbox name={name} value={option.id} defaultChecked={defaultSelected.includes(option.id)} />
              <span className="truncate">{option.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
