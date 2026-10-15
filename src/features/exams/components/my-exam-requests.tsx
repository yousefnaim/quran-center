"use client";

import { BanIcon, ClockIcon, XIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { cancelExamRequestAction } from "../actions";
import { formatExamSubject } from "../format";
import type { ExamRecord } from "../types";

function CancelButton({ recordId }: { recordId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await cancelExamRequestAction(recordId);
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

const describe = (r: ExamRecord) => `${r.type.name} — ${formatExamSubject(r.type.scope, r)}`;

/** A teacher's nomination requests: waiting ones, and the ones rejected in the last two weeks. */
export function MyExamRequests({ requests }: { requests: ExamRecord[] }) {
  const waiting = requests.filter((r) => r.status === "requested");
  const rejected = requests.filter((r) => r.status === "rejected");
  if (requests.length === 0) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {waiting.length > 0 && (
        <section
          aria-labelledby="my-exam-requests-title"
          className="rounded-2xl bg-card bg-linear-to-b from-warning/10 to-warning/10 p-4 shadow-soft ring-1 ring-warning/40"
        >
          <h2 id="my-exam-requests-title" className="flex items-center gap-2 text-sm font-semibold">
            <ClockIcon className="size-4 text-warning-foreground dark:text-warning" aria-hidden />
            ترشيحات بانتظار اعتماد الإدارة
            <span className="tabular rounded-full bg-warning/25 px-2 py-0.5 text-xs">{waiting.length}</span>
          </h2>
          <ul className="mt-3 divide-y divide-warning/20">
            {waiting.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">{request.student.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {describe(request)} · {formatDateTime(request.created_at)}
                  </p>
                </div>
                <CancelButton recordId={request.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {rejected.length > 0 && (
        <section
          aria-labelledby="my-rejected-exam-requests-title"
          className="rounded-2xl bg-card bg-linear-to-b from-destructive/8 to-destructive/8 p-4 shadow-soft ring-1 ring-destructive/25"
        >
          <h2 id="my-rejected-exam-requests-title" className="flex items-center gap-2 text-sm font-semibold">
            <BanIcon className="size-4 text-destructive" aria-hidden />
            ترشيحات لم تُعتمد
          </h2>
          <ul className="mt-3 divide-y divide-destructive/15">
            {rejected.map((request) => (
              <li key={request.id} className="py-2.5 text-sm first:pt-0 last:pb-0">
                <p className="font-medium">{request.student.full_name}</p>
                <p className="text-xs text-muted-foreground">{describe(request)}</p>
                <p className="mt-0.5 text-xs text-destructive">
                  {request.rejection_reason ? `السبب: ${request.rejection_reason}` : "تواصل مع الإدارة لمعرفة السبب."}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
