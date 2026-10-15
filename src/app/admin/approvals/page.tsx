import {
  ClipboardCheckIcon,
  GraduationCapIcon,
  ScrollTextIcon,
  UserRoundCheckIcon,
  UserRoundPenIcon,
} from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExamRequestCard } from "@/features/exams/components/exam-request-card";
import { listPendingExamRequests } from "@/features/exams/queries";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { EditReviewCard } from "@/features/profile-edits/components/edit-review-card";
import { listPendingEdits } from "@/features/profile-edits/queries";
import { RegistrationReviewCard } from "@/features/registrations/components/registration-review-card";
import { listRegistrationRequests } from "@/features/registrations/queries";
import { TajweedRequestCard } from "@/features/tajweed/components/tajweed-request-card";
import { listPendingTajweedRequests } from "@/features/tajweed/queries";
import { TeacherRequestCard } from "@/features/teacher-requests/components/teacher-request-card";
import { listPendingTeacherRequests } from "@/features/teacher-requests/queries";
import { formatDateTime } from "@/lib/format";
import { REGISTRATION_STATUS_LABELS } from "@/lib/labels";

export const metadata: Metadata = { title: "طلبات الاعتماد" };

function ReviewSection({
  id,
  title,
  count,
  empty,
  children,
}: {
  id: string;
  title: string;
  count: number;
  empty: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="flex items-center gap-2 text-lg font-semibold">
        {title}
        <span className="tabular rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
          {count}
        </span>
      </h2>
      {count === 0 ? empty : <ul className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</ul>}
    </section>
  );
}

function EmptySection({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <Empty className="rounded-2xl border border-dashed bg-card py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export default async function ApprovalsPage() {
  const [{ pending, reviewed }, halaqaOptions, edits, teacherRequests, tajweedRequests, examRequests] =
    await Promise.all([
      listRegistrationRequests(),
      listHalaqaOptions(),
      listPendingEdits(),
      listPendingTeacherRequests(),
      listPendingTajweedRequests(),
      listPendingExamRequests(),
    ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="طلبات الاعتماد"
        count={pending.length + edits.length + teacherRequests.length + tajweedRequests.length + examRequests.length}
        description="تسجيلات الطلاب الجدد، وطلبات المحفّظين، ودورات الأحكام، وترشيحات الاختبارات، وتعديلات الطلاب على بياناتهم"
      />

      <ReviewSection
        id="registrations-title"
        title="تسجيلات جديدة"
        count={pending.length}
        empty={
          <EmptySection
            icon={<ClipboardCheckIcon />}
            title="لا توجد طلبات جديدة"
            description="ستظهر هنا تسجيلات الطلاب الجدد فور إرسالها."
          />
        }
      >
        {pending.map((request) => (
          <li key={request.id}>
            <RegistrationReviewCard request={request} halaqaOptions={halaqaOptions} />
          </li>
        ))}
      </ReviewSection>

      <ReviewSection
        id="teacher-requests-title"
        title="طلبات المحفّظين"
        count={teacherRequests.length}
        empty={
          <EmptySection
            icon={<UserRoundCheckIcon />}
            title="لا توجد طلبات من المحفّظين"
            description="عندما يضيف محفّظ طالباً أو يعدّل بياناته يظهر الطلب هنا."
          />
        }
      >
        {teacherRequests.map((request) => (
          <li key={request.id}>
            <TeacherRequestCard request={request} halaqaOptions={halaqaOptions} />
          </li>
        ))}
      </ReviewSection>

      <ReviewSection
        id="tajweed-requests-title"
        title="طلبات دورات الأحكام"
        count={tajweedRequests.length}
        empty={
          <EmptySection
            icon={<ScrollTextIcon />}
            title="لا توجد طلبات على دورات الأحكام"
            description="عندما يطلب محفّظ تعديل موعد دورته أو إزالة طالب منها يظهر الطلب هنا."
          />
        }
      >
        {tajweedRequests.map((request) => (
          <li key={request.id}>
            <TajweedRequestCard request={request} />
          </li>
        ))}
      </ReviewSection>

      <ReviewSection
        id="exams-title"
        title="ترشيحات الاختبارات"
        count={examRequests.length}
        empty={
          <EmptySection
            icon={<GraduationCapIcon />}
            title="لا توجد ترشيحات بانتظار الاعتماد"
            description="عندما يرشّح محفّظ طالباً لاختبار يظهر الطلب هنا."
          />
        }
      >
        {examRequests.map((request) => (
          <li key={request.id}>
            <ExamRequestCard request={request} />
          </li>
        ))}
      </ReviewSection>

      <ReviewSection
        id="edits-title"
        title="تعديلات الطلاب على بياناتهم"
        count={edits.length}
        empty={
          <EmptySection
            icon={<UserRoundPenIcon />}
            title="لا توجد تعديلات بانتظار الاعتماد"
            description="عندما يعدّل طالب بياناته من صفحته تظهر التعديلات هنا للمراجعة."
          />
        }
      >
        {edits.map((edit) => (
          <li key={edit.id}>
            <EditReviewCard edit={edit} />
          </li>
        ))}
      </ReviewSection>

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
