import {
  CakeIcon,
  ClipboardCheckIcon,
  GraduationCapIcon,
  IdCardIcon,
  PhoneIcon,
  UserRoundCheckIcon,
  UserRoundIcon,
  UserRoundPenIcon,
} from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { EditReviewCard } from "@/features/profile-edits/components/edit-review-card";
import { listPendingEdits } from "@/features/profile-edits/queries";
import { ApproveDialog, RejectRegistrationDialog } from "@/features/registrations/components/review-dialogs";
import { listRegistrationRequests } from "@/features/registrations/queries";
import { TeacherRequestCard } from "@/features/teacher-requests/components/teacher-request-card";
import { listPendingTeacherRequests } from "@/features/teacher-requests/queries";
import { formatDate, formatDateTime } from "@/lib/format";
import { REGISTRATION_STATUS_LABELS, STAGE_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "طلبات الاعتماد" };

function DetailGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <p className="mb-2 text-xs font-semibold text-primary">{title}</p>
      <div className="space-y-1.5">{children}</div>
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

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="-mb-4 flex items-center gap-2 text-lg font-semibold">
      {title}
      <span className="tabular rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
        {count}
      </span>
    </h2>
  );
}

export default async function ApprovalsPage() {
  const [{ pending, reviewed }, halaqaOptions, edits, teacherRequests] = await Promise.all([
    listRegistrationRequests(),
    listHalaqaOptions(),
    listPendingEdits(),
    listPendingTeacherRequests(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="طلبات الاعتماد"
        count={pending.length + edits.length + teacherRequests.length}
        description="تسجيلات الطلاب الجدد وتعديلات الطلاب على بياناتهم"
      />

      <SectionTitle title="تسجيلات جديدة" count={pending.length} />
      {pending.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardCheckIcon />
            </EmptyMedia>
            <EmptyTitle>لا توجد طلبات جديدة</EmptyTitle>
            <EmptyDescription>ستظهر هنا تسجيلات الطلاب الجدد فور إرسالها.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pending.map((request) => (
            <li key={request.id}>
              <article className="flex h-full flex-col rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="leading-snug font-semibold">{request.full_name}</h3>
                  <Badge variant="warning" className="shrink-0">
                    جديد
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">أُرسل {formatDateTime(request.created_at)}</p>

                <dl className="mt-4 grid gap-3 text-sm">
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
                      {request.guardian_relation && (
                        <span className="text-muted-foreground"> ({request.guardian_relation})</span>
                      )}
                    </Detail>
                    <Detail icon={<IdCardIcon />} label="هوية ولي الأمر" ltr>
                      {request.guardian_national_id ?? "—"}
                    </Detail>
                    <Detail icon={<PhoneIcon />} label="الجوال" ltr>
                      {request.guardian_phone ?? "—"}
                    </Detail>
                  </DetailGroup>
                </dl>

                <div className="mt-auto flex gap-2 pt-5">
                  <ApproveDialog
                    requestId={request.id}
                    applicantName={request.full_name}
                    halaqaOptions={halaqaOptions}
                  />
                  <RejectRegistrationDialog requestId={request.id} applicantName={request.full_name} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle title="طلبات المحفّظين" count={teacherRequests.length} />
      {teacherRequests.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UserRoundCheckIcon />
            </EmptyMedia>
            <EmptyTitle>لا توجد طلبات من المحفّظين</EmptyTitle>
            <EmptyDescription>عندما يضيف محفّظ طالباً أو يعدّل بياناته يظهر الطلب هنا.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teacherRequests.map((request) => (
            <li key={request.id}>
              <TeacherRequestCard request={request} halaqaOptions={halaqaOptions} />
            </li>
          ))}
        </ul>
      )}

      <SectionTitle title="تعديلات الطلاب على بياناتهم" count={edits.length} />
      {edits.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UserRoundPenIcon />
            </EmptyMedia>
            <EmptyTitle>لا توجد تعديلات بانتظار الاعتماد</EmptyTitle>
            <EmptyDescription>عندما يعدّل طالب بياناته من صفحته تظهر التعديلات هنا للمراجعة.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {edits.map((edit) => (
            <li key={edit.id}>
              <EditReviewCard edit={edit} />
            </li>
          ))}
        </ul>
      )}

      {reviewed.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">آخر قرارات التسجيل</CardTitle>
            <CardDescription>آخر 20 طلب تسجيل تمت مراجعتها</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-5">الاسم</TableHead>
                  <TableHead>رقم الهوية</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>السبب</TableHead>
                  <TableHead className="pe-5">تاريخ المراجعة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviewed.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="ps-5 font-medium">{request.full_name}</TableCell>
                    <TableCell dir="ltr" className="tabular text-end text-muted-foreground">
                      {request.national_id}
                    </TableCell>
                    <TableCell>
                      <Badge variant={request.status === "approved" ? "success" : "destructive"}>
                        {REGISTRATION_STATUS_LABELS[request.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {request.rejection_reason ?? "—"}
                    </TableCell>
                    <TableCell className="pe-5 text-muted-foreground">{formatDateTime(request.reviewed_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
