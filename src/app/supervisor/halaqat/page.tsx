import { BookOpenTextIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { HalaqaCard } from "@/features/halaqat/components/halaqa-card";
import { listHalaqat } from "@/features/halaqat/queries";

export const metadata: Metadata = { title: "الحلقات" };

export default async function SupervisorHalaqatPage() {
  // Student counts follow RLS: only students of the supervisor's stages are counted.
  const halaqat = (await listHalaqat()).filter((h) => h.student_count > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="الحلقات" count={halaqat.length} description="الحلقات التي فيها طلاب من مراحلك، مع عددهم" />

      {halaqat.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenTextIcon />
            </EmptyMedia>
            <EmptyTitle>لا توجد حلقات فيها طلاب من مراحلك</EmptyTitle>
            <EmptyDescription>تظهر الحلقات هنا عند تسجيل طلاب من مراحلك فيها.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {halaqat.map((halaqa) => (
            <li key={halaqa.id}>
              <HalaqaCard halaqa={halaqa} href={`/supervisor/halaqat/${halaqa.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
