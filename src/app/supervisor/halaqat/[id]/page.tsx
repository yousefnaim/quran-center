import { ArrowRightIcon, DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getHalaqa, listHalaqaOptions } from "@/features/halaqat/queries";
import { StudentsTable } from "@/features/students/components/students-table";
import { listStudents } from "@/features/students/queries";

export const metadata: Metadata = { title: "الحلقة" };

export default async function SupervisorHalaqaPage({ params }: PageProps<"/supervisor/halaqat/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [halaqa, students, halaqaOptions] = await Promise.all([
    getHalaqa(id),
    listStudents({ halaqa: id }),
    listHalaqaOptions(),
  ]);
  if (!halaqa) notFound();

  const teachers = halaqa.teachers.map((t) => t.full_name).join("، ");

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/supervisor/halaqat">
          <ArrowRightIcon data-icon="inline-start" />
          الحلقات
        </Link>
      </Button>
      <PageHeader
        title={halaqa.name}
        count={students.length}
        description={`${teachers ? `المحفّظون: ${teachers} · ` : ""}طلاب مراحلك في الحلقة`}
        actions={
          <Button asChild variant="outline">
            <a href={`/supervisor/export/students?halaqa=${halaqa.id}`} download>
              <DownloadIcon data-icon="inline-start" />
              تصدير Excel
            </a>
          </Button>
        }
      />
      <StudentsTable students={students} halaqaOptions={halaqaOptions} readOnly showHalaqa={false} />
    </div>
  );
}
