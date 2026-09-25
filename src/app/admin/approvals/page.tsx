import { CakeIcon, ClipboardCheckIcon, IdCardIcon, PhoneIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { ApproveDialog, RejectDialog } from "@/features/registrations/components/review-dialogs";
import { listRegistrationRequests } from "@/features/registrations/queries";
import { formatDate, formatDateTime } from "@/lib/format";
import { REGISTRATION_STATUS_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "طلبات الاعتماد" };

export default async function ApprovalsPage() {
  const [{ pending, reviewed }, halaqaOptions] = await Promise.all([listRegistrationRequests(), listHalaqaOptions()]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="طلبات الاعتماد"
        count={pending.length}
        description="طلاب سجّلوا برقم هوية غير موجود في النظام وينتظرون الاعتماد"
      />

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
                  <h2 className="leading-snug font-semibold">{request.full_name}</h2>
                  <Badge variant="warning" className="shrink-0">
                    جديد
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">أُرسل {formatDateTime(request.created_at)}</p>

                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <IdCardIcon className="size-4 text-muted-foreground" aria-hidden />
                    <dt className="sr-only">رقم الهوية</dt>
                    <dd dir="ltr" className="tabular">
                      {request.national_id}
                    </dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <CakeIcon className="size-4 text-muted-foreground" aria-hidden />
                    <dt className="sr-only">تاريخ الميلاد</dt>
                    <dd>{formatDate(request.birth_date)}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <PhoneIcon className="size-4 text-muted-foreground" aria-hidden />
                    <dt className="sr-only">هاتف ولي الأمر</dt>
                    <dd dir="ltr" className="tabular">
                      {request.guardian_phone ?? "—"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-auto flex gap-2 pt-5">
                  <ApproveDialog
                    requestId={request.id}
                    applicantName={request.full_name}
                    halaqaOptions={halaqaOptions}
                  />
                  <RejectDialog requestId={request.id} applicantName={request.full_name} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {reviewed.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">آخر القرارات</CardTitle>
            <CardDescription>آخر 20 طلباً تمت مراجعتها</CardDescription>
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
