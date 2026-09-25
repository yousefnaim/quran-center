import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { TeacherFormDialog } from "@/features/teachers/components/teacher-form-dialog";
import { TeachersTable } from "@/features/teachers/components/teachers-table";
import { listTeachers } from "@/features/teachers/queries";

export const metadata: Metadata = { title: "المحفّظون" };

export default async function AdminTeachersPage() {
  const [teachers, halaqaOptions] = await Promise.all([listTeachers(), listHalaqaOptions()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="المحفّظون"
        count={teachers.length}
        description="حسابات المحفّظين وإسنادهم إلى الحلقات"
        actions={
          <TeacherFormDialog
            halaqaOptions={halaqaOptions}
            trigger={
              <Button variant="gold">
                <PlusIcon data-icon="inline-start" />
                محفّظ جديد
              </Button>
            }
          />
        }
      />
      <TeachersTable teachers={teachers} halaqaOptions={halaqaOptions} />
    </div>
  );
}
