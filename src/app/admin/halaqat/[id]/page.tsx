import { ArrowRightIcon, DownloadIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteHalaqaButton } from "@/features/halaqat/components/delete-halaqa-button";
import { HalaqaFormDialog } from "@/features/halaqat/components/halaqa-form-dialog";
import { WhatsAppGroupButton } from "@/features/halaqat/components/whatsapp-group-button";
import { getHalaqa, listHalaqaOptions } from "@/features/halaqat/queries";
import { StudentFormDialog } from "@/features/students/components/student-form-dialog";
import { StudentsTable } from "@/features/students/components/students-table";
import { listStudents } from "@/features/students/queries";
import { listTeacherOptions } from "@/features/teachers/queries";

export async function generateMetadata({ params }: PageProps<"/admin/halaqat/[id]">): Promise<Metadata> {
  const { id } = await params;
  const halaqa = z.uuid().safeParse(id).success ? await getHalaqa(id) : null;
  return { title: halaqa?.name ?? "الحلقة" };
}

export default async function AdminHalaqaPage({ params }: PageProps<"/admin/halaqat/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [halaqa, students, halaqaOptions, teacherOptions] = await Promise.all([
    getHalaqa(id),
    listStudents({ halaqa: id }),
    listHalaqaOptions(),
    listTeacherOptions(),
  ]);
  if (!halaqa) notFound();

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/admin/halaqat">
          <ArrowRightIcon data-icon="inline-start" />
          الحلقات
        </Link>
      </Button>

      <PageHeader
        title={halaqa.name}
        count={students.length}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            المحفّظون:
            {halaqa.teachers.length ? (
              halaqa.teachers.map((t) => (
                <Badge key={t.id} variant="secondary">
                  {t.full_name}
                </Badge>
              ))
            ) : (
              <span>لا يوجد</span>
            )}
          </span>
        }
        actions={
          <>
            {halaqa.whatsapp_url && <WhatsAppGroupButton url={halaqa.whatsapp_url} />}
            <Button asChild variant="outline">
              <a href={`/admin/export/students?halaqa=${halaqa.id}`} download>
                <DownloadIcon data-icon="inline-start" />
                تصدير Excel
              </a>
            </Button>
            <HalaqaFormDialog
              halaqa={halaqa}
              teacherOptions={teacherOptions}
              trigger={
                <Button variant="outline">
                  <PencilIcon data-icon="inline-start" />
                  تعديل
                </Button>
              }
            />
            <DeleteHalaqaButton
              halaqaId={halaqa.id}
              halaqaName={halaqa.name}
              hasStudents={students.length > 0}
              trigger={
                <Button variant="destructive" size="icon" aria-label="حذف الحلقة">
                  <Trash2Icon />
                </Button>
              }
            />
            <StudentFormDialog
              halaqaOptions={halaqaOptions}
              defaultHalaqaId={halaqa.id}
              trigger={
                <Button variant="gold">
                  <PlusIcon data-icon="inline-start" />
                  طالب جديد
                </Button>
              }
            />
          </>
        }
      />

      {halaqa.notes && (
        <p className="rounded-xl bg-accent/60 px-4 py-3 text-sm text-accent-foreground ring-1 ring-gold-200 dark:ring-gold-800">
          {halaqa.notes}
        </p>
      )}

      <StudentsTable students={students} halaqaOptions={halaqaOptions} canDelete showHalaqa={false} />
    </div>
  );
}
