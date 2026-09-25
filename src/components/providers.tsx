"use client";

import { ThemeProvider } from "next-themes";
import { Direction } from "radix-ui";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <Direction.DirectionProvider dir="rtl">
        <TooltipProvider delayDuration={200}>
          {children}
          <Toaster position="top-center" dir="rtl" richColors closeButton />
        </TooltipProvider>
      </Direction.DirectionProvider>
    </ThemeProvider>
  );
}
