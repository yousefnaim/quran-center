import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { SupervisorFormDialog } from "@/features/supervisors/components/supervisor-form-dialog";
import { SupervisorsTable } from "@/features/supervisors/components/supervisors-table";
import { listSupervisors } from "@/features/supervisors/queries";

export const metadata: Metadata = { title: "المشرفون" };

export default async function AdminSupervisorsPage() {
  const supervisors = await listSupervisors();

  return (
    <div className="space-y-6">
      <PageHeader
        title="المشرفون"
        count={supervisors.length}
        description="يتابع كل مشرف طلاب مراحله الدراسية في الحلقات ودورات الأحكام، بصلاحية اطلاع فقط"
        actions={
          <SupervisorFormDialog
            trigger={
              <Button variant="gold">
                <PlusIcon data-icon="inline-start" />
                مشرف جديد
              </Button>
            }
          />
        }
      />
      <SupervisorsTable supervisors={supervisors} />
    </div>
  );
}
