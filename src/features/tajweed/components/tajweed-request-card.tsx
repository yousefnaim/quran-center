"use client";

import { CalendarCogIcon, CheckIcon, UserRoundMinusIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { RejectDialog } from "@/components/shared/reject-dialog";
import { ChangeRow, ReviewCard } from "@/components/shared/review-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { approveTajweedRequestAction, rejectTajweedRequestAction } from "../actions";
import { COURSE_FIELD_LABELS, formatCourseValue } from "../fields";
import type { TajweedRequestItem } from "../queries";
import { REQUESTABLE_COURSE_FIELDS } from "../schemas";

function ApproveButton({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await approveTajweedRequestAction(requestId);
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

/** Admin review card for a teacher's course change or student removal request. */
export function TajweedRequestCard({ request }: { request: TajweedRequestItem }) {
  const isRemoval = request.kind === "remove_student";
  const fields = REQUESTABLE_COURSE_FIELDS.filter((f) => f in request.changes);

  return (
    <ReviewCard
      title={isRemoval ? (request.student?.fullName ?? "—") : request.course.name}
      badge={
        <Badge variant={isRemoval ? "destructive" : "gold"}>
          {isRemoval ? <UserRoundMinusIcon /> : <CalendarCogIcon />}
          {isRemoval ? "إزالة من دورة" : "تعديل دورة"}
        </Badge>
      }
      meta={[isRemoval ? `الدورة: ${request.course.name}` : null, `من المحفّظ: ${request.requesterName ?? "—"}`]}
      sentAt={formatDateTime(request.createdAt)}
      actions={
        <>
          <ApproveButton requestId={request.id} />
          <RejectDialog
            id={request.id}
            title={isRemoval ? "رفض إزالة الطالب" : "رفض تعديل الدورة"}
            action={rejectTajweedRequestAction.bind(null, request.id)}
            description={
              isRemoval ? (
                <>
                  سيبقى <strong className="text-foreground">{request.student?.fullName}</strong> في الدورة.
                </>
              ) : (
                <>
                  ستبقى <strong className="text-foreground">{request.course.name}</strong> ببياناتها الحالية.
                </>
              )
            }
          />
        </>
      }
    >
      <div className="space-y-2">
        {isRemoval ? (
          <p className="rounded-xl bg-muted/50 px-3 py-2.5">
            طلب المحفّظ إزالة الطالب
            {request.student?.nationalId && (
              <>
                {" "}
                (
                <span dir="ltr" className="tabular">
                  {request.student.nationalId}
                </span>
                )
              </>
            )}{" "}
            من الدورة، ويُحذف سجل حضوره فيها عند الاعتماد.
          </p>
        ) : (
          <ul className="space-y-2">
            {fields.map((field) => (
              <ChangeRow
                key={field}
                label={COURSE_FIELD_LABELS[field]}
                before={formatCourseValue(field, request.course[field])}
                after={formatCourseValue(field, request.changes[field])}
              />
            ))}
          </ul>
        )}
        {request.reason && (
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">السبب:</span> {request.reason}
          </p>
        )}
      </div>
    </ReviewCard>
  );
}
