"use client";

import { ArrowLeftIcon, CheckIcon, UserRoundPlusIcon, UserRoundPenIcon } from "lucide-react";
import { useMemo, useTransition } from "react";
import { toast } from "sonner";

import { RejectDialog } from "@/components/shared/reject-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { approveTeacherRequestAction, rejectTeacherRequestAction } from "../actions";
import {
  formatRequestValue,
  LTR_REQUEST_FIELDS,
  REQUEST_FIELD_LABELS,
  REQUEST_FIELDS,
  type ApprovalField,
} from "../fields";
import type { TeacherRequestItem } from "../queries";

function ApproveButton({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await approveTeacherRequestAction(requestId);
          if (result.ok) toast.success(result.message);
          else toast.error(result.message);
        })
      }
    >
      {pending ? <Spinner aria-hidden /> : <CheckIcon data-icon="inline-start" />}
      اعتماد
    </Button>
  );
}

type Props = { request: TeacherRequestItem; halaqaOptions: { id: string; name: string }[] };

/** Admin review card for a teacher's "add student" or "change details" request. */
export function TeacherRequestCard({ request, halaqaOptions }: Props) {
  const halaqaNames = useMemo(() => new Map(halaqaOptions.map((h) => [h.id, h.name])), [halaqaOptions]);
  const isCreate = request.kind === "create";
  const name = isCreate ? String(request.payload.full_name ?? "—") : (request.student?.fullName ?? "—");
  const fields = REQUEST_FIELDS.filter((f) => f in request.payload);
  const value = (field: (typeof fields)[number], v: unknown) =>
    formatRequestValue(field, (v ?? null) as string | number | null, halaqaNames);

  return (
    <article className="flex h-full flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge variant={isCreate ? "success" : "gold"} className="mb-2">
            {isCreate ? <UserRoundPlusIcon /> : <UserRoundPenIcon />}
            {isCreate ? "طالب جديد" : "تعديل بيانات"}
          </Badge>
          <h3 className="leading-snug font-semibold">{name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            من المحفّظ: {request.requesterName ?? "—"} · {formatDateTime(request.createdAt)}
          </p>
        </div>
      </header>

      <ul className="mt-4 space-y-2 text-sm">
        {fields.map((field) => {
          const ltr = LTR_REQUEST_FIELDS.has(field);
          const proposed = value(field, request.payload[field]);
          const before = !isCreate && request.student ? request.student.values[field as ApprovalField] : undefined;
          return (
            <li key={field} className={cn("rounded-xl bg-muted/50 px-3", isCreate ? "py-2" : "py-2.5")}>
              {isCreate ? (
                <div className="flex items-baseline justify-between gap-3">
                  <span className="shrink-0 text-xs text-muted-foreground">{REQUEST_FIELD_LABELS[field]}</span>
                  <span dir={ltr ? "ltr" : undefined} className={cn("min-w-0 text-end font-medium", ltr && "tabular")}>
                    {proposed}
                  </span>
                </div>
              ) : (
                <>
                  <p className="text-xs font-medium text-muted-foreground">{REQUEST_FIELD_LABELS[field]}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      dir={ltr ? "ltr" : undefined}
                      className={cn("text-muted-foreground", before && "line-through", ltr && "tabular")}
                    >
                      {value(field, before)}
                    </span>
                    <ArrowLeftIcon className="size-3.5 shrink-0 text-muted-foreground" aria-label="إلى" />
                    <span dir={ltr ? "ltr" : undefined} className={cn("font-semibold text-primary", ltr && "tabular")}>
                      {proposed}
                    </span>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex gap-2 pt-5">
        <ApproveButton requestId={request.id} />
        <RejectDialog
          id={request.id}
          title={isCreate ? "رفض إضافة الطالب" : "رفض التعديل"}
          action={rejectTeacherRequestAction.bind(null, request.id)}
          description={
            <>
              سيبقى {isCreate ? "الطالب غير مضاف" : "الطالب ببياناته الحالية"}:{" "}
              <strong className="text-foreground">{name}</strong>
            </>
          }
        />
      </div>
    </article>
  );
}
