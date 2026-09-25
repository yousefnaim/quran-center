import Image from "next/image";

import { APP_NAME, APP_SUBTITLE } from "@/lib/labels";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  /** Show the center name next to the emblem. */
  withText?: boolean;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
};

const SIZES = {
  sm: { box: "size-9", px: 36 },
  md: { box: "size-11", px: 44 },
  lg: { box: "size-20", px: 80 },
} as const;

export function Logo({ className, withText = false, size = "md", priority }: LogoProps) {
  const { box, px } = SIZES[size];

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className={cn("grid shrink-0 place-items-center rounded-xl bg-card shadow-soft ring-1 ring-border", box)}>
        <Image
          src="/brand/emblem.png"
          alt={APP_NAME}
          width={px}
          height={px}
          priority={priority}
          className="h-auto w-[78%] object-contain"
        />
      </span>
      {withText && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-bold text-foreground">{APP_NAME}</span>
          <span className="block truncate text-xs text-gold-700 dark:text-gold-300">{APP_SUBTITLE}</span>
        </span>
      )}
    </div>
  );
}
