"use client";

import { CheckIcon, FlagIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { RejectDialog } from "@/components/shared/reject-dialog";
import { ReviewCard } from "@/components/shared/review-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDate, formatDateTime } from "@/lib/format";
import { approveExamRequestAction, rejectExamRequestAction } from "../actions";
import { formatExamSubject } from "../format";
import type { ExamRecord } from "../types";

function ApproveButton({ recordId }: { recordId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await approveExamRequestAction(recordId);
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

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end font-medium">{children}</dd>
    </div>
  );
}

/** Admin review card for a teacher's exam nomination request. */
export function ExamRequestCard({ request }: { request: ExamRecord }) {
  const name = request.student.full_name;
  return (
    <ReviewCard
      title={name}
      badge={
        <Badge variant="gold">
          <FlagIcon />
          ترشيح لاختبار
        </Badge>
      }
      meta={[
        <span key="id" dir="ltr" className="tabular">
          {request.student.national_id}
        </span>,
        request.student.halaqa?.name ?? "بدون حلقة",
        `من المحفّظ: ${request.requesterName ?? "—"}`,
      ]}
      sentAt={formatDateTime(request.created_at)}
      actions={
        <>
          <ApproveButton recordId={request.id} />
          <RejectDialog
            id={request.id}
            title="رفض طلب الترشيح"
            action={rejectExamRequestAction.bind(null, request.id)}
            description={
              <>
                لن يُرشّح <strong className="text-foreground">{name}</strong> لـ{request.type.name}.
              </>
            }
          />
        </>
      }
    >
      <dl className="divide-y rounded-xl bg-muted/50 px-3">
        <Fact label="الاختبار">{request.type.name}</Fact>
        <Fact label="المقرّر">{formatExamSubject(request.type.scope, request)}</Fact>
        {request.exam_date && <Fact label="الموعد المتوقع">{formatDate(request.exam_date)}</Fact>}
        {request.notes && <Fact label="ملاحظة">{request.notes}</Fact>}
      </dl>
    </ReviewCard>
  );
}
