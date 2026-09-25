"use client";

import { RotateCcwIcon, TriangleAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-[60svh] place-items-center p-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <TriangleAlertIcon className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-bold">تعذّر تحميل الصفحة</h1>
        <p className="mt-2 text-sm text-muted-foreground">حدث خطأ غير متوقع. حاول مرة أخرى بعد لحظات.</p>
        <Button className="mt-6" onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" />
          إعادة المحاولة
        </Button>
      </div>
    </div>
  );
}
