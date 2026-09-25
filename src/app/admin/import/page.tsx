import { FileSpreadsheetIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export const metadata: Metadata = { title: "استيراد" };

/** Placeholder: Excel import will be designed once the source file format is agreed. */
export default function ImportPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="استيراد البيانات" description="استيراد الطلاب والمحفّظين من ملفات Excel" />
      <Empty className="rounded-2xl border border-dashed bg-card py-20">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileSpreadsheetIcon />
          </EmptyMedia>
          <EmptyTitle>قريباً</EmptyTitle>
          <EmptyDescription>سيتم تفعيل استيراد ملفات Excel في تحديث قادم.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
