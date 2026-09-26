"use client";

import { CheckIcon, UserRoundPenIcon, UserRoundPlusIcon } from "lucide-react";
import { useMemo, useTransition } from "react";
import { toast } from "sonner";

import { RejectDialog } from "@/components/shared/reject-dialog";
import { ChangeRow, ReviewCard } from "@/components/shared/review-card";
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
  type RequestField,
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
  const fields = REQUEST_FIELDS.filter((f) => f in request.payload && !(isCreate && f === "full_name"));
  const show = (field: RequestField, v: unknown) =>
    v === null || v === undefined || v === "" ? null : formatRequestValue(field, v as string | number, halaqaNames);

  return (
    <ReviewCard
      title={name}
      badge={
        <Badge variant={isCreate ? "success" : "gold"}>
          {isCreate ? <UserRoundPlusIcon /> : <UserRoundPenIcon />}
          {isCreate ? "طالب جديد" : "تعديل بيانات"}
        </Badge>
      }
      meta={[`من المحفّظ: ${request.requesterName ?? "—"}`]}
      sentAt={formatDateTime(request.createdAt)}
      actions={
        <>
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
        </>
      }
    >
      {isCreate ? (
        <dl className="divide-y rounded-xl bg-muted/50 px-3">
          {fields.map((field) => {
            const ltr = LTR_REQUEST_FIELDS.has(field);
            return (
              <div key={field} className="flex items-baseline justify-between gap-3 py-2">
                <dt className="shrink-0 text-xs text-muted-foreground">{REQUEST_FIELD_LABELS[field]}</dt>
                <dd dir={ltr ? "ltr" : undefined} className={cn("min-w-0 text-end font-medium", ltr && "tabular")}>
                  {show(field, request.payload[field]) ?? "—"}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <ul className="space-y-2">
          {fields.map((field) => (
            <ChangeRow
              key={field}
              label={REQUEST_FIELD_LABELS[field]}
              before={show(field, request.student?.values[field as ApprovalField])}
              after={show(field, request.payload[field])}
              ltr={LTR_REQUEST_FIELDS.has(field)}
            />
          ))}
        </ul>
      )}
    </ReviewCard>
  );
}
