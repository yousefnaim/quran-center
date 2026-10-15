import { FlagIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/session";
import { ExamStatsRow } from "@/features/exams/components/exam-stats";
import { ExamsTable } from "@/features/exams/components/exams-table";
import { ExamsToolbar } from "@/features/exams/components/exams-toolbar";
import { MyExamRequests } from "@/features/exams/components/my-exam-requests";
import { NominateDialog } from "@/features/exams/components/nominate-dialog";
import {
  getExamStats,
  listExamCourseOptions,
  listExamRecords,
  listExamTypes,
  listMyExamRequests,
  listNomineeOptions,
  listOpenExamRecords,
} from "@/features/exams/queries";
import { parseExamFilters } from "@/features/exams/schemas";
import { centerYear } from "@/features/exams/stats";
import { listHalaqaOptions } from "@/features/halaqat/queries";

export const metadata: Metadata = { title: "الاختبارات" };

export default async function TeacherExamsPage({ searchParams }: PageProps<"/teacher/exams">) {
  const user = await requireRole("teacher");
  const filters = parseExamFilters(await searchParams);
  // Every query is scoped by RLS to the teacher's own halaqat.
  const [records, types, courses, halaqaOptions, students, openRecords, stats, myRequests] = await Promise.all([
    listExamRecords(filters),
    listExamTypes(),
    listExamCourseOptions(),
    listHalaqaOptions(),
    listNomineeOptions(),
    listOpenExamRecords(),
    getExamStats(centerYear()),
    listMyExamRequests(user.id),
  ]);
  const activeTypes = types.filter((t) => t.is_active);
  const isFiltered = Boolean(filters.q || filters.halaqa || filters.type || filters.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الاختبارات"
        count={records.length}
        description="ترشيحات طلابك ونتائجهم، وطلب ترشيح طلاب جدد للإدارة"
        actions={
          activeTypes.length > 0 && students.length > 0 ? (
            <NominateDialog
              mode="teacher"
              types={activeTypes}
              courses={courses}
              students={students}
              openRecords={openRecords}
              trigger={
                <Button variant="gold">
                  <FlagIcon data-icon="inline-start" />
                  طلب ترشيح
                </Button>
              }
            />
          ) : (
            <Button
              variant="gold"
              disabled
              title={activeTypes.length === 0 ? "لم تحدد الإدارة أنواع اختبارات بعد" : "لا يوجد طلاب في حلقاتك"}
            >
              <FlagIcon data-icon="inline-start" />
              طلب ترشيح
            </Button>
          )
        }
      />
      <MyExamRequests requests={myRequests} />
      <ExamStatsRow stats={stats} />
      <ExamsToolbar typeOptions={types} halaqaOptions={halaqaOptions.length > 1 ? halaqaOptions : undefined} />
      <ExamsTable records={records} showHalaqa={halaqaOptions.length > 1} isFiltered={isFiltered} />
    </div>
  );
}
