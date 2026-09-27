"use client";

import { ClockIcon, XIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { cancelTajweedRequestAction } from "../actions";
import { COURSE_FIELD_LABELS } from "../fields";
import type { TajweedRequestItem } from "../queries";
import { REQUESTABLE_COURSE_FIELDS } from "../schemas";

function CancelButton({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await cancelTajweedRequestAction(requestId);
          if (result.ok) toast.success(result.message);
          else toast.error(result.message);
        })
      }
    >
      {pending ? <Spinner aria-hidden /> : <XIcon data-icon="inline-start" />}
      إلغاء
    </Button>
  );
}

/** A teacher's own course requests still waiting for the admin. */
export function MyTajweedRequests({ requests }: { requests: TajweedRequestItem[] }) {
  if (requests.length === 0) return null;

  return (
    <section
      aria-labelledby="my-tajweed-requests-title"
      className="rounded-2xl bg-card bg-linear-to-b from-warning/10 to-warning/10 p-4 shadow-soft ring-1 ring-warning/40"
    >
      <h2 id="my-tajweed-requests-title" className="flex items-center gap-2 text-sm font-semibold">
        <ClockIcon className="size-4 text-warning-foreground dark:text-warning" aria-hidden />
        بانتظار اعتماد الإدارة
        <span className="tabular rounded-full bg-warning/25 px-2 py-0.5 text-xs">{requests.length}</span>
      </h2>
      <ul className="mt-3 divide-y divide-warning/20">
        {requests.map((request) => (
          <li key={request.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">
                {request.kind === "remove_student"
                  ? `إزالة طالب: ${request.student?.fullName ?? "—"}`
                  : `تعديل الدورة: ${REQUESTABLE_COURSE_FIELDS.filter((f) => f in request.changes)
                      .map((f) => COURSE_FIELD_LABELS[f])
                      .join("، ")}`}
              </p>
              <p className="text-xs text-muted-foreground">{formatDateTime(request.createdAt)}</p>
            </div>
            <CancelButton requestId={request.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}
