import { DownloadIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { StudentFormDialog } from "@/features/students/components/student-form-dialog";
import { StudentsTable } from "@/features/students/components/students-table";
import { StudentsToolbar } from "@/features/students/components/students-toolbar";
import { listStudents } from "@/features/students/queries";
import { parseStudentFilters } from "@/features/students/schemas";

export const metadata: Metadata = { title: "الطلاب" };

export default async function AdminStudentsPage({ searchParams }: PageProps<"/admin/students">) {
  const params = await searchParams;
  const filters = parseStudentFilters(params);
  const [students, halaqaOptions] = await Promise.all([listStudents(filters), listHalaqaOptions()]);

  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ).toString();
  const isFiltered = Boolean(filters.q || filters.halaqa || filters.sponsorship || filters.stage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الطلاب"
        count={students.length}
        description={isFiltered ? "النتائج حسب الفلاتر المحددة" : "جميع طلاب المركز"}
        actions={
          <>
            <Button asChild variant="outline">
              <a href={`/admin/export/students${exportQuery ? `?${exportQuery}` : ""}`} download>
                <DownloadIcon data-icon="inline-start" />
                {isFiltered ? "تصدير النتائج" : "تصدير Excel"}
              </a>
            </Button>
            <StudentFormDialog
              halaqaOptions={halaqaOptions}
              defaultHalaqaId={filters.halaqa && filters.halaqa !== "none" ? filters.halaqa : undefined}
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
      <StudentsToolbar halaqaOptions={halaqaOptions} />
      <StudentsTable students={students} halaqaOptions={halaqaOptions} canDelete isFiltered={isFiltered} />
    </div>
  );
}
