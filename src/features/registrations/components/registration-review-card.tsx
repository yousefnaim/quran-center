import { CakeIcon, GraduationCapIcon, IdCardIcon, PhoneIcon, UserRoundIcon } from "lucide-react";

import { ReviewCard } from "@/components/shared/review-card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/format";
import { STAGE_LABELS } from "@/lib/labels";
import type { listRegistrationRequests } from "../queries";
import { ApproveDialog, RejectRegistrationDialog } from "./review-dialogs";

type RegistrationRequest = Awaited<ReturnType<typeof listRegistrationRequests>>["pending"][number];

function DetailGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2.5">
      <p className="mb-1.5 text-xs font-semibold text-primary">{title}</p>
      <dl className="space-y-1.5">{children}</dl>
    </div>
  );
}

function Detail({
  icon,
  label,
  ltr,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  ltr?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground [&_svg]:size-4" aria-hidden>
        {icon}
      </span>
      <dt className="sr-only">{label}</dt>
      <dd dir={ltr ? "ltr" : undefined} className={ltr ? "tabular" : undefined}>
        {children}
      </dd>
    </div>
  );
}

type Props = { request: RegistrationRequest; halaqaOptions: { id: string; name: string }[] };

/** A student's self-registration waiting for the admin. */
export function RegistrationReviewCard({ request, halaqaOptions }: Props) {
  return (
    <ReviewCard
      title={request.full_name}
      badge={<Badge variant="warning">تسجيل جديد</Badge>}
      sentAt={formatDateTime(request.created_at)}
      actions={
        <>
          <ApproveDialog requestId={request.id} applicantName={request.full_name} halaqaOptions={halaqaOptions} />
          <RejectRegistrationDialog requestId={request.id} applicantName={request.full_name} />
        </>
      }
    >
      <div className="space-y-2">
        <DetailGroup title="الطالب">
          <Detail icon={<IdCardIcon />} label="رقم الهوية" ltr>
            {request.national_id}
          </Detail>
          <Detail icon={<CakeIcon />} label="تاريخ الميلاد">
            {formatDate(request.birth_date)}
          </Detail>
          <Detail icon={<GraduationCapIcon />} label="المرحلة">
            {request.stage ? STAGE_LABELS[request.stage] : "—"}
          </Detail>
        </DetailGroup>
        <DetailGroup title="ولي الأمر">
          <Detail icon={<UserRoundIcon />} label="الاسم">
            {request.guardian_name ?? "—"}
            {request.guardian_relation && <span className="text-muted-foreground"> ({request.guardian_relation})</span>}
          </Detail>
          <Detail icon={<IdCardIcon />} label="هوية ولي الأمر" ltr>
            {request.guardian_national_id ?? "—"}
          </Detail>
          <Detail icon={<PhoneIcon />} label="الجوال" ltr>
            {request.guardian_phone ?? "—"}
          </Detail>
        </DetailGroup>
      </div>
    </ReviewCard>
  );
}
