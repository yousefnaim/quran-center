"use client";

import { CheckIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { RejectDialog } from "@/components/shared/reject-dialog";
import { ChangeRow, ReviewCard } from "@/components/shared/review-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { approveProfileEditAction, rejectProfileEditAction } from "../actions";
import { EDITABLE_FIELDS, FIELD_LABELS, formatFieldValue, LTR_FIELDS, type EditableField } from "../fields";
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
  const show = (field: EditableField, value: string | null | undefined) =>
    value ? formatFieldValue(field, value) : null;

  return (
    <ReviewCard
      title={name}
      badge={<Badge variant="gold">تعديل بيانات</Badge>}
      meta={[
        <span key="id" dir="ltr" className="tabular">
          {edit.student.nationalId}
        </span>,
        edit.student.halaqaName,
      ]}
      sentAt={formatDateTime(edit.createdAt)}
      actions={
        <>
          <ApproveEditButton requestId={edit.id} />
          <RejectDialog
            id={edit.id}
            title="رفض طلب التعديل"
            action={rejectProfileEditAction.bind(null, edit.id)}
            description={
              <>
                ستبقى بيانات <strong className="text-foreground">{name}</strong> كما هي، وسيرى الطالب سبب الرفض في
                صفحته.
              </>
            }
          />
        </>
      }
    >
      <ul className="space-y-2">
        {fields.map((field) => (
          <ChangeRow
            key={field}
            label={FIELD_LABELS[field]}
            before={show(field, edit.student.values[field])}
            after={show(field, edit.changes[field])}
            ltr={LTR_FIELDS.has(field)}
          />
        ))}
      </ul>
    </ReviewCard>
  );
}
