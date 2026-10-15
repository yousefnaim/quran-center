import { FlagIcon, GraduationCapIcon, ListChecksIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ExamStatsRow } from "@/features/exams/components/exam-stats";
import { ExamTypesDialog } from "@/features/exams/components/exam-types-dialog";
import { ExamsTable } from "@/features/exams/components/exams-table";
import { ExamsToolbar } from "@/features/exams/components/exams-toolbar";
import { NominateDialog } from "@/features/exams/components/nominate-dialog";
import {
  getExamStats,
  listExamCourseOptions,
  listExamRecords,
  listExamTypes,
  listNomineeOptions,
  listOpenExamRecords,
} from "@/features/exams/queries";
import { parseExamFilters } from "@/features/exams/schemas";
import { centerYear } from "@/features/exams/stats";
import { listHalaqaOptions } from "@/features/halaqat/queries";

export const metadata: Metadata = { title: "الاختبارات" };

export default async function AdminExamsPage({ searchParams }: PageProps<"/admin/exams">) {
  const filters = parseExamFilters(await searchParams);
  const [records, types, courses, halaqaOptions, students, openRecords, stats] = await Promise.all([
    listExamRecords(filters),
    listExamTypes(),
    listExamCourseOptions(),
    listHalaqaOptions(),
    listNomineeOptions(),
    listOpenExamRecords(),
    getExamStats(centerYear(), { withPending: true }),
  ]);
  const activeTypes = types.filter((t) => t.is_active);
  const isFiltered = Boolean(filters.q || filters.halaqa || filters.type || filters.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الاختبارات"
        count={records.length}
        description="ترشيحات الطلاب ونتائجهم في اختبارات المركز"
        actions={
          <>
            <ExamTypesDialog
              types={types}
              trigger={
                <Button variant="outline">
                  <ListChecksIcon data-icon="inline-start" />
                  أنواع الاختبارات
                </Button>
              }
            />
            <NominateDialog
              mode="admin"
              types={activeTypes}
              courses={courses}
              students={students}
              openRecords={openRecords}
              trigger={
                <Button variant="gold">
                  <FlagIcon data-icon="inline-start" />
                  ترشيح طلاب
                </Button>
              }
            />
          </>
        }
      />

      {types.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <GraduationCapIcon />
            </EmptyMedia>
            <EmptyTitle>ابدأ بتعريف أنواع الاختبارات</EmptyTitle>
            <EmptyDescription>
              من زر «أنواع الاختبارات» أضف مثلاً «الاختبار المركزي» بمجال الأجزاء، أو «اختبار الأحكام» المرتبط بدورات
              الأحكام، ثم رشّح الطلاب.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <ExamTypesDialog
              types={types}
              trigger={
                <Button variant="gold">
                  <PlusIcon data-icon="inline-start" />
                  أضف أول نوع
                </Button>
              }
            />
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <ExamStatsRow stats={stats} />
          <ExamsToolbar typeOptions={types} halaqaOptions={halaqaOptions} />
          <ExamsTable records={records} courses={courses} editable isFiltered={isFiltered} />
        </>
      )}
    </div>
  );
}
