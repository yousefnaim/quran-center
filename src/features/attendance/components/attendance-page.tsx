import Link from "next/link";
import { z } from "zod";
import { requireRole } from "@/features/auth/session";
import { listHalaqaOptions } from "@/features/halaqat/queries";
import { centerToday } from "@/features/tajweed/schedule";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { dateSchema, type Params } from "../schemas";
import { loadSheet } from "../queries";
import { AttendanceEditor } from "./attendance-editor";
import { AttendanceReports } from "./reports";

export async function AttendancePage({ role, params }: { role: "admin" | "teacher"; params: Params }) {
  await requireRole(role);
  const options = await listHalaqaOptions();
  const first = (key: string) => (Array.isArray(params[key]) ? params[key][0] : params[key]);
  const reports = first("view") === "reports";
  const kind = role === "admin" && first("kind") === "staff" ? "staff" : "students";
  const date = first("date") || centerToday();
  const requested = first("halaqa");
  const halaqaId =
    requested && z.uuid().safeParse(requested).success && options.some((h) => h.id === requested) ? requested : null;
  const invalidScope = kind === "students" && !!requested && !halaqaId;
  const invalidDate = !dateSchema.safeParse(date).success;
  const data =
    !reports && !invalidDate && !invalidScope && (kind === "staff" || halaqaId)
      ? await loadSheet(kind, date, halaqaId)
      : { sheet: null, people: [], changes: [] };
  return (
    <div className="space-y-6">
      <PageHeader title="الحضور والغياب" description="سجّل حضور اليوم، وأكمل الكشوف، وتابع تقارير الفترة" />
      <nav aria-label="أقسام الحضور" className="flex flex-wrap gap-2">
        <Button asChild variant={!reports && kind === "students" ? "default" : "outline"}>
          <Link href={`/${role}/attendance`}>الطلاب</Link>
        </Button>
        {role === "admin" && (
          <Button asChild variant={!reports && kind === "staff" ? "default" : "outline"}>
            <Link href="/admin/attendance?kind=staff">المحفّظون والمشرفون</Link>
          </Button>
        )}
        <Button asChild variant={reports ? "default" : "outline"}>
          <Link href={`/${role}/attendance?view=reports`}>السجل والتقارير</Link>
        </Button>
      </nav>
      {reports ? (
        <AttendanceReports params={params} role={role} options={options} />
      ) : invalidDate || invalidScope ? (
        <p role="alert" className="rounded-xl bg-destructive/10 p-5 text-destructive">
          {invalidScope ? "الحلقة غير موجودة أو لا تملك صلاحية الوصول إليها" : "التاريخ غير صالح أو في المستقبل"}
        </p>
      ) : (
        <AttendanceEditor
          key={`${kind}:${date}:${halaqaId}`}
          data={data}
          kind={kind}
          date={date}
          halaqaId={halaqaId}
          options={options}
          today={centerToday()}
        />
      )}
    </div>
  );
}
