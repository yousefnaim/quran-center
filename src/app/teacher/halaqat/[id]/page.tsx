import { ArrowRightIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { WhatsAppGroupButton } from "@/features/halaqat/components/whatsapp-group-button";
import { getHalaqa, listHalaqaOptions } from "@/features/halaqat/queries";
import { StudentFormDialog } from "@/features/students/components/student-form-dialog";
import { StudentsTable } from "@/features/students/components/students-table";
import { listStudents } from "@/features/students/queries";
import { MyPendingRequests } from "@/features/teacher-requests/components/my-pending-requests";
import { listPendingTeacherRequests } from "@/features/teacher-requests/queries";

export const metadata: Metadata = { title: "الحلقة" };

export default async function TeacherHalaqaPage({ params }: PageProps<"/teacher/halaqat/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  // RLS returns nothing for halaqat the teacher is not assigned to.
  const [halaqa, students, halaqaOptions, requests] = await Promise.all([
    getHalaqa(id),
    listStudents({ halaqa: id }),
    listHalaqaOptions(),
    listPendingTeacherRequests(),
  ]);
  if (!halaqa) notFound();

  const coTeachers = halaqa.teachers.map((t) => t.full_name).join("، ");

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/teacher">
          <ArrowRightIcon data-icon="inline-start" />
          حلقاتي
        </Link>
      </Button>
      <PageHeader
        title={halaqa.name}
        count={students.length}
        description={coTeachers ? `المحفّظون: ${coTeachers}` : undefined}
        actions={
          <>
            {halaqa.whatsapp_url && <WhatsAppGroupButton url={halaqa.whatsapp_url} />}
            <StudentFormDialog
              restricted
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
      <MyPendingRequests
        requests={requests.filter((r) =>
          r.kind === "create" ? r.payload.halaqa_id === id : r.student?.values.halaqa_id === id,
        )}
      />
      <StudentsTable students={students} halaqaOptions={halaqaOptions} restricted showHalaqa={false} />
    </div>
  );
}
