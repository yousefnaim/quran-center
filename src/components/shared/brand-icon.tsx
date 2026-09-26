import type { SimpleIcon } from "simple-icons";

import { cn } from "@/lib/utils";

/** Renders a Simple Icons brand glyph in the current text color. */
export function BrandIcon({ icon, className }: { icon: SimpleIcon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={cn("size-5 shrink-0", className)}>
      <path d={icon.path} />
    </svg>
  );
}
