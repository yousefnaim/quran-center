import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DatePicker } from "@/components/shared/date-picker";
import { FormField } from "@/components/shared/form-field";
import { formatDate, formatDateTime } from "@/lib/format";
import { listSheets, reportDetails } from "../queries";
import { readReportFilters, type Params } from "../schemas";
import { summarizeAttendance } from "../model";
import { AttendanceReportTable } from "./report-table";
import { AttendanceSelect } from "./attendance-select";

export async function AttendanceReports({
  params,
  role,
  options,
}: {
  params: Params;
  role: "admin" | "teacher";
  options: { id: string; name: string }[];
}) {
  const parsed = readReportFilters(params);
  if (!parsed.success)
    return (
      <div role="alert" className="rounded-xl bg-destructive/10 p-5 text-destructive">
        فلاتر التقرير غير صالحة.{" "}
        <Link href={`/${role}/attendance?view=reports`} className="underline">
          إعادة ضبط الفلاتر
        </Link>
      </div>
    );
  const filters = { ...parsed.data, kind: role === "teacher" ? ("students" as const) : parsed.data.kind };
  const [sheets, details] = await Promise.all([listSheets(filters), reportDetails(filters)]);
  const exportParams = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) exportParams.set(key, String(value));
  return (
    <div className="space-y-6">
      <form
        key={JSON.stringify(filters)}
        method="get"
        className="grid gap-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4"
      >
        <input type="hidden" name="view" value="reports" />
        {role === "admin" ? (
          <FormField id="kind" label="نوع التقرير">
            <AttendanceSelect
              id="kind"
              name="kind"
              defaultValue={filters.kind}
              options={[
                { value: "students", label: "الطلاب" },
                { value: "staff", label: "المحفّظون والمشرفون" },
              ]}
            />
          </FormField>
        ) : (
          <input type="hidden" name="kind" value="students" />
        )}
        <FormField id="from" label="من تاريخ">
          <DatePicker id="from" name="from" defaultValue={filters.from} />
        </FormField>
        <FormField id="to" label="إلى تاريخ">
          <DatePicker id="to" name="to" defaultValue={filters.to} />
        </FormField>
        <FormField id="report-halaqa" label="الحلقة (تقارير الطلاب)">
          <AttendanceSelect
            id="report-halaqa"
            name="halaqa"
            defaultValue={filters.halaqa ?? "all"}
            options={[{ value: "all", label: "كل الحلقات" }, ...options.map((h) => ({ value: h.id, label: h.name }))]}
          />
        </FormField>
        {role === "admin" && (
          <FormField id="report-role" label="الدور (تقارير الموظفين)">
            <AttendanceSelect
              id="report-role"
              name="role"
              defaultValue={filters.role ?? "all"}
              options={[
                { value: "all", label: "الجميع" },
                { value: "teacher", label: "محفّظ" },
                { value: "supervisor", label: "مشرف" },
              ]}
            />
          </FormField>
        )}
        <FormField id="report-q" label="الاسم أو الهوية">
          <Input id="report-q" name="q" defaultValue={filters.q} placeholder="بحث في التقرير" maxLength={120} />
        </FormField>
        <FormField id="report-state" label="حالة الكشف في السجل">
          <AttendanceSelect
            id="report-state"
            name="state"
            defaultValue={filters.state}
            options={[
              { value: "all", label: "الجميع" },
              { value: "draft", label: "مسودة" },
              { value: "completed", label: "مكتمل" },
            ]}
          />
        </FormField>
        <div className="flex items-end gap-2">
          <Button type="submit">عرض النتائج</Button>
          <Button asChild variant="outline">
            <Link href={`/${role}/attendance?view=reports`}>مسح الفلاتر</Link>
          </Button>
        </div>
      </form>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">إحصاءات الفترة</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              الكشوف المكتملة فقط؛ المسودات والأيام دون كشف لا تُحسب غيابًا.
            </p>
          </div>
          <Button asChild variant="outline">
            <a href={`/${role}/export/attendance?${exportParams}`} download>
              تصدير Excel
            </a>
          </Button>
        </div>
        <AttendanceReportTable rows={summarizeAttendance(details)} />
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">سجل الكشوف ({sheets.length})</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {sheets.map((s) => {
            const query = new URLSearchParams({ kind: s.kind, date: s.attendance_date });
            if (s.halaqa_id) query.set("halaqa", s.halaqa_id);
            return (
              <li key={s.id} className="rounded-xl bg-card p-4 ring-1 ring-border">
                <div className="flex justify-between gap-2">
                  <p className="font-semibold">{s.scope_name}</p>
                  <Badge variant={s.completed ? "success" : "warning"}>{s.completed ? "مكتمل" : "مسودة"}</Badge>
                </div>
                <p className="mt-1 text-sm">
                  {formatDate(s.attendance_date)} · {s.activity || "دون نشاط"}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {s.updated_by_name} · {formatDateTime(s.updated_at)}
                </p>
                {s.kind === "staff" || s.halaqa_id ? (
                  <Button asChild variant="outline" size="sm" className="mt-3">
                    <Link href={`/${role}/attendance?${query}`}>فتح الكشف</Link>
                  </Button>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">الحلقة محذوفة؛ السجل محفوظ في التقرير والتصدير.</p>
                )}
              </li>
            );
          })}
        </ul>
        {sheets.length === 0 && (
          <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
            لا توجد كشوف خلال هذه الفترة.
          </p>
        )}
      </section>
    </div>
  );
}
