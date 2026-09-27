import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { StudentsTable } from "@/features/students/components/students-table";
import { StudentsToolbar } from "@/features/students/components/students-toolbar";
import { listStudents } from "@/features/students/queries";
import { parseStudentFilters } from "@/features/students/schemas";

export const metadata: Metadata = { title: "الطلاب" };

export default async function SupervisorStudentsPage({ searchParams }: PageProps<"/supervisor/students">) {
  const params = await searchParams;
  const filters = parseStudentFilters(params);
  // RLS: only students of the supervisor's stages.
  const [students, halaqaOptions] = await Promise.all([listStudents(filters), listHalaqaOptions()]);
  const isFiltered = Boolean(filters.q || filters.halaqa || filters.sponsorship || filters.stage);

  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  ).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="الطلاب"
        count={students.length}
        description="طلاب مراحلك في كل الحلقات — للاطلاع فقط"
        actions={
          <Button asChild variant="outline">
            <a href={`/supervisor/export/students${exportQuery ? `?${exportQuery}` : ""}`} download>
              <DownloadIcon data-icon="inline-start" />
              تصدير Excel
            </a>
          </Button>
        }
      />
      <StudentsToolbar halaqaOptions={halaqaOptions} />
      <StudentsTable students={students} halaqaOptions={halaqaOptions} readOnly isFiltered={isFiltered} />
    </div>
  );
}
