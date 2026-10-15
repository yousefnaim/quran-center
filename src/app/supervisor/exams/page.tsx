import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { ExamStatsRow } from "@/features/exams/components/exam-stats";
import { ExamsTable } from "@/features/exams/components/exams-table";
import { ExamsToolbar } from "@/features/exams/components/exams-toolbar";
import { getExamStats, listExamRecords, listExamTypes } from "@/features/exams/queries";
import { parseExamFilters } from "@/features/exams/schemas";
import { centerYear } from "@/features/exams/stats";
import { listHalaqaOptions } from "@/features/halaqat/queries";

export const metadata: Metadata = { title: "الاختبارات" };

export default async function SupervisorExamsPage({ searchParams }: PageProps<"/supervisor/exams">) {
  const filters = parseExamFilters(await searchParams);
  // RLS: only students of the supervisor's stages.
  const [records, types, halaqaOptions, stats] = await Promise.all([
    listExamRecords(filters),
    listExamTypes(),
    listHalaqaOptions(),
    getExamStats(centerYear()),
  ]);
  const isFiltered = Boolean(filters.q || filters.halaqa || filters.type || filters.status);

  return (
    <div className="space-y-6">
      <PageHeader title="الاختبارات" count={records.length} description="ترشيحات طلاب مراحلك ونتائجهم — للاطلاع فقط" />
      <ExamStatsRow stats={stats} />
      <ExamsToolbar typeOptions={types} halaqaOptions={halaqaOptions} />
      <ExamsTable records={records} isFiltered={isFiltered} />
    </div>
  );
}
