import { z } from "zod";
import { centerToday } from "@/features/tajweed/schedule";
import { normalizeDigits } from "@/lib/national-id";
import { CENTER_ATTENDANCE_VALUES, CENTER_ATTENDANCE_LABELS } from "@/lib/labels";

export const MARKS = CENTER_ATTENDANCE_VALUES;
export type Mark = (typeof MARKS)[number];
export const MARK_LABELS = CENTER_ATTENDANCE_LABELS;
export const dateSchema = z.iso.date().refine((v) => v <= centerToday(), "لا يمكن تسجيل حضور في المستقبل");
export const saveSheetSchema = z
  .object({
    kind: z.enum(["students", "staff"]),
    halaqaId: z.uuid().nullable(),
    date: dateSchema,
    activity: z.string().trim().max(500, "النشاط طويل جدًا"),
    completed: z.boolean(),
    revision: z.number().int().min(0),
    entries: z.array(z.object({ id: z.uuid(), status: z.enum(MARKS).nullable() })).min(1, "لا يوجد مشاركون في الكشف"),
  })
  .superRefine((value, ctx) => {
    if ((value.kind === "students") !== (value.halaqaId !== null))
      ctx.addIssue({ code: "custom", path: ["halaqaId"], message: "اختر الحلقة" });
    if (new Set(value.entries.map((e) => e.id)).size !== value.entries.length)
      ctx.addIssue({ code: "custom", path: ["entries"], message: "يوجد مشارك مكرر" });
    if (value.completed) {
      if (value.kind === "students" && !value.activity)
        ctx.addIssue({ code: "custom", path: ["activity"], message: "أدخل نشاط الحلقة لإكمال الكشف" });
      if (value.entries.some((e) => !e.status))
        ctx.addIssue({ code: "custom", path: ["entries"], message: "حدد حالة جميع المشاركين لإكمال الكشف" });
    }
  });
export type SheetInput = z.infer<typeof saveSheetSchema>;
export function parseSheetForm(form: FormData) {
  let entries: unknown;
  try {
    entries = JSON.parse(String(form.get("entries")));
  } catch {
    entries = null;
  }
  return saveSheetSchema.safeParse({
    kind: form.get("kind"),
    halaqaId: form.get("halaqaId") || null,
    date: form.get("date"),
    activity: form.get("activity") ?? "",
    completed: form.get("completed") === "true",
    revision: Number(form.get("revision")),
    entries,
  });
}

export const reportFiltersSchema = z
  .object({
    kind: z.enum(["students", "staff"]).default("students"),
    from: z.iso.date(),
    to: z.iso.date(),
    halaqa: z.uuid().optional(),
    role: z.enum(["teacher", "supervisor"]).optional(),
    q: z.string().max(120).default("").transform(normalizeDigits),
    state: z.enum(["all", "draft", "completed"]).default("all"),
  })
  .refine((v) => v.from <= v.to, { message: "بداية الفترة يجب أن تسبق نهايتها", path: ["from"] })
  .transform((v) => ({
    ...v,
    halaqa: v.kind === "students" ? v.halaqa : undefined,
    role: v.kind === "staff" ? v.role : undefined,
  }));
export type ReportFilters = z.infer<typeof reportFiltersSchema>;
export type Params = Record<string, string | string[] | undefined>;
export function readReportFilters(params: Params) {
  const first = (key: string) => (Array.isArray(params[key]) ? params[key][0] : params[key]);
  const today = centerToday();
  return reportFiltersSchema.safeParse({
    kind: first("kind") || "students",
    from: first("from") || `${today.slice(0, 7)}-01`,
    to: first("to") || today,
    halaqa: first("halaqa") || undefined,
    role: first("role") || undefined,
    q: first("q") || "",
    state: first("state") || "all",
  });
}
