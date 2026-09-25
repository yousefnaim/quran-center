import { BookOpenTextIcon, DownloadIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { HalaqaCard } from "@/features/halaqat/components/halaqa-card";
import { HalaqaFormDialog } from "@/features/halaqat/components/halaqa-form-dialog";
import { listHalaqat } from "@/features/halaqat/queries";
import { listTeacherOptions } from "@/features/teachers/queries";

export const metadata: Metadata = { title: "الحلقات" };

export default async function AdminHalaqatPage() {
  const [halaqat, teacherOptions] = await Promise.all([listHalaqat(), listTeacherOptions()]);
  const totalStudents = halaqat.reduce((sum, h) => sum + h.student_count, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الحلقات"
        count={halaqat.length}
        description={`${totalStudents} طالب موزّعون على الحلقات`}
        actions={
          <>
            {halaqat.length > 0 && (
              <Button asChild variant="outline">
                <a href="/admin/export/halaqat" download>
                  <DownloadIcon data-icon="inline-start" />
                  تصدير الجدول
                </a>
              </Button>
            )}
            <HalaqaFormDialog
              teacherOptions={teacherOptions}
              trigger={
                <Button variant="gold">
                  <PlusIcon data-icon="inline-start" />
                  حلقة جديدة
                </Button>
              }
            />
          </>
        }
      />

      {halaqat.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenTextIcon />
            </EmptyMedia>
            <EmptyTitle>لا توجد حلقات بعد</EmptyTitle>
            <EmptyDescription>أضف أول حلقة وحدّد اسمها والمحفّظين عليها.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {halaqat.map((halaqa) => (
            <li key={halaqa.id}>
              <HalaqaCard halaqa={halaqa} href={`/admin/halaqat/${halaqa.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
