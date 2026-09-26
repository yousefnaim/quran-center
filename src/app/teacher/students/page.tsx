import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { StudentFormDialog } from "@/features/students/components/student-form-dialog";
import { StudentsTable } from "@/features/students/components/students-table";
import { StudentsToolbar } from "@/features/students/components/students-toolbar";
import { listStudents } from "@/features/students/queries";
import { parseStudentFilters } from "@/features/students/schemas";
import { MyPendingRequests } from "@/features/teacher-requests/components/my-pending-requests";
import { listPendingTeacherRequests } from "@/features/teacher-requests/queries";

export const metadata: Metadata = { title: "طلابي" };

export default async function TeacherStudentsPage({ searchParams }: PageProps<"/teacher/students">) {
  const filters = parseStudentFilters(await searchParams);
  // Both queries are scoped by RLS to the teacher's own halaqat.
  const [students, halaqaOptions, requests] = await Promise.all([
    listStudents(filters),
    listHalaqaOptions(),
    listPendingTeacherRequests(),
  ]);
  const isFiltered = Boolean(filters.q || filters.halaqa || filters.sponsorship || filters.stage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="طلابي"
        count={students.length}
        description="طلاب جميع الحلقات المسندة إليك"
        actions={
          halaqaOptions.length > 0 && (
            <StudentFormDialog
              restricted
              halaqaOptions={halaqaOptions}
              trigger={
                <Button variant="gold">
                  <PlusIcon data-icon="inline-start" />
                  طالب جديد
                </Button>
              }
            />
          )
        }
      />
      <MyPendingRequests requests={requests} />
      <StudentsToolbar halaqaOptions={halaqaOptions.length > 1 ? halaqaOptions : undefined} allowUnassigned={false} />
      <StudentsTable
        students={students}
        halaqaOptions={halaqaOptions}
        restricted
        showHalaqa={halaqaOptions.length > 1}
        isFiltered={isFiltered}
      />
    </div>
  );
}
