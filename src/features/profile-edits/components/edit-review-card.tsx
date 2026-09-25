"use client";

import { ArrowLeftIcon, CheckIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { RejectDialog } from "@/components/shared/reject-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { approveProfileEditAction, rejectProfileEditAction } from "../actions";
import { EDITABLE_FIELDS, FIELD_LABELS, formatFieldValue, LTR_FIELDS } from "../fields";
import type { PendingEdit } from "../queries";

function ApproveEditButton({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await approveProfileEditAction(requestId);
          if (result.ok) toast.success(result.message);
          else toast.error(result.message);
        })
      }
    >
      {pending ? <Spinner aria-hidden /> : <CheckIcon data-icon="inline-start" />}
      اعتماد التعديلات
    </Button>
  );
}

/** One pending student edit: current value → proposed value per changed field. */
export function EditReviewCard({ edit }: { edit: PendingEdit }) {
  const fields = EDITABLE_FIELDS.filter((f) => f in edit.changes);
  const name = edit.student.values.full_name;

  return (
    <article className="flex h-full flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="leading-snug font-semibold">{name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <span dir="ltr" className="tabular">
              {edit.student.nationalId}
            </span>
            {edit.student.halaqaName && <> · {edit.student.halaqaName}</>}
          </p>
        </div>
        <p className="shrink-0 text-xs text-muted-foreground">{formatDateTime(edit.createdAt)}</p>
      </header>

      <ul className="mt-4 space-y-2.5">
        {fields.map((field) => {
          const ltr = LTR_FIELDS.has(field);
          const before = edit.student.values[field];
          return (
            <li key={field} className="rounded-xl bg-muted/50 p-3 text-sm">
              <p className="text-xs font-medium text-muted-foreground">{FIELD_LABELS[field]}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  dir={ltr ? "ltr" : undefined}
                  className={cn("text-muted-foreground", before && "line-through", ltr && "tabular")}
                >
                  {formatFieldValue(field, before)}
                </span>
                <ArrowLeftIcon className="size-3.5 shrink-0 text-muted-foreground" aria-label="إلى" />
                <span dir={ltr ? "ltr" : undefined} className={cn("font-semibold text-primary", ltr && "tabular")}>
                  {formatFieldValue(field, edit.changes[field])}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex gap-2 pt-5">
        <ApproveEditButton requestId={edit.id} />
        <RejectDialog
          id={edit.id}
          title="رفض طلب التعديل"
          action={rejectProfileEditAction.bind(null, edit.id)}
          description={
            <>
              ستبقى بيانات <strong className="text-foreground">{name}</strong> كما هي، وسيرى الطالب سبب الرفض في صفحته.
            </>
          }
        />
      </div>
    </article>
  );
}
