"use client";
import { CheckCheckIcon, SearchIcon, SaveIcon, CalendarCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { DatePicker } from "@/components/shared/date-picker";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { useFormAction } from "@/hooks/use-form-action";
import { cn } from "@/lib/utils";
import { normalizeDigits } from "@/lib/national-id";
import { formatDateTime } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/labels";
import { BEFORE_NAVIGATION, type NavigationRequest } from "@/lib/request-navigation";
import { saveAttendanceAction } from "../actions";
import { MARKS, MARK_LABELS, type Mark } from "../schemas";
import { markRemainingPresent, type Participant } from "../model";
import type { SheetData } from "../queries";
import { useConfirmation, type AskConfirmation } from "./use-confirmation";
import { AttendanceSelect } from "./attendance-select";

const STYLES: Record<Mark, string> = {
  present: "bg-success/15 text-success ring-success/40",
  absent: "bg-destructive/15 text-destructive ring-destructive/40",
  late: "bg-warning/20 text-warning-foreground ring-warning/50",
  excused: "bg-primary/15 text-primary ring-primary/40",
};
function initialMarks(people: Participant[]) {
  return Object.fromEntries(people.map((p) => [p.id, p.status]));
}
function fingerprint(activity: string, marks: Record<string, Mark | null>) {
  return JSON.stringify([activity, Object.entries(marks).sort(([a], [b]) => a.localeCompare(b))]);
}

/** Guards both in-app links and browser navigation while local edits are unsaved. */
function useUnsavedChanges(dirty: boolean, ask: AskConfirmation) {
  const router = useRouter();
  useEffect(() => {
    if (!dirty) return;
    const message = "لديك تغييرات غير محفوظة. هل تريد المغادرة دون حفظ؟";
    const url = window.location.href;
    const state = window.history.state;
    let leaving = false;
    const unload = (e: BeforeUnloadEvent) => {
      if (!leaving) e.preventDefault();
    };
    const click = (e: globalThis.MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute("download") ||
        link.target === "_blank" ||
        link.href === window.location.href ||
        e.button !== 0 ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      ask(message, () => {
        leaving = true;
        if (link.origin === window.location.origin) router.push(link.href);
        else window.location.assign(link.href);
      });
    };
    const pop = (e: PopStateEvent) => {
      const destination = window.location.href;
      e.stopImmediatePropagation();
      window.history.pushState(state, "", url);
      ask(message, () => router.push(destination));
    };
    const requested = (event: Event) => {
      event.preventDefault();
      ask(message, () => {
        leaving = true;
        (event as NavigationRequest).detail.action();
      });
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", pop, true);
    window.addEventListener(BEFORE_NAVIGATION, requested);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", pop, true);
      window.removeEventListener(BEFORE_NAVIGATION, requested);
    };
  }, [dirty, ask, router]);
}

export function AttendanceEditor({
  data,
  kind,
  date,
  halaqaId,
  options,
  today,
}: {
  data: SheetData;
  kind: "students" | "staff";
  date: string;
  halaqaId: string | null;
  options: { id: string; name: string }[];
  today: string;
}) {
  const router = useRouter();
  const [people, setPeople] = useState(data.people);
  const [marks, setMarks] = useState<Record<string, Mark | null>>(() => initialMarks(data.people));
  const [activity, setActivity] = useState(data.sheet?.activity ?? "");
  const [revision, setRevision] = useState(data.sheet?.revision ?? 0);
  const [completed, setCompleted] = useState(data.sheet?.completed ?? false);
  const [baseline, setBaseline] = useState(() => fingerprint(data.sheet?.activity ?? "", initialMarks(data.people)));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [conflict, setConflict] = useState(false);
  const mode = useRef<HTMLInputElement>(null);
  const submitted = useRef({ activity, marks, completed });
  const dirty = fingerprint(activity, marks) !== baseline;
  const { confirm, dialog } = useConfirmation();
  useUnsavedChanges(dirty, confirm);
  const { onSubmit, pending, result, errorFor, reset } = useFormAction(saveAttendanceAction, {
    onSuccess: () => {
      const saved = submitted.current;
      setBaseline(fingerprint(saved.activity, saved.marks));
      setRevision((r) => r + 1);
      setCompleted(saved.completed);
      setConflict(false);
    },
  });
  function selectScope(nextKind: "students" | "staff", nextDate: string, nextHalaqa: string | null) {
    const params = new URLSearchParams({ kind: nextKind, date: nextDate });
    if (nextHalaqa) params.set("halaqa", nextHalaqa);
    const navigate = () => router.push(`?${params}`);
    if (dirty) confirm("لديك تغييرات غير محفوظة. هل تريد تغيير الكشف دون حفظ؟", navigate);
    else navigate();
  }
  function prepareSave(e: MouseEvent<HTMLButtonElement>, finish: boolean) {
    if (conflict) {
      e.preventDefault();
      return;
    }
    const value = completed || finish;
    if (mode.current) mode.current.value = String(value);
    submitted.current = { activity, marks: { ...marks }, completed: value };
  }
  const unmarked = people.filter((p) => !marks[p.id]).length;
  const visible = people.filter(
    (p) =>
      (!search || `${p.fullName} ${p.nationalId}`.includes(normalizeDigits(search))) &&
      (filter === "all" || (filter === "unmarked" ? !marks[p.id] : marks[p.id] === filter)),
  );
  const serverIsNewer = (data.sheet?.revision ?? 0) > revision;
  const errorMessage = result && !result.ok ? result.message : null;
  const isConflict = errorMessage?.includes("عدّل شخص آخر") ?? false;
  const rosterChanged = errorMessage?.includes("تغيّرت قائمة المشاركين") ?? false;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border sm:grid-cols-2">
        {kind === "students" && (
          <FormField id="attendance-halaqa" label="الحلقة">
            <AttendanceSelect
              id="attendance-halaqa"
              value={halaqaId ?? ""}
              placeholder="اختر الحلقة"
              onValueChange={(value) => selectScope(kind, date, value)}
              disabled={pending}
              options={options.map((h) => ({ value: h.id, label: h.name }))}
            />
          </FormField>
        )}
        <FormField id="attendance-date" label="التاريخ">
          <DatePicker
            id="attendance-date"
            name="scope-date"
            max={today}
            value={date}
            disabled={pending}
            onValueChange={(value) => selectScope(kind, value, halaqaId)}
          />
        </FormField>
      </div>
      {kind === "staff" || halaqaId ? (
        <form
          onSubmit={(e) => {
            if (conflict || serverIsNewer) {
              e.preventDefault();
              return;
            }
            if (mode.current?.value !== "true") {
              if (mode.current) mode.current.value = String(completed);
            }
            submitted.current = { activity, marks: { ...marks }, completed: mode.current?.value === "true" };
            onSubmit(e);
          }}
          noValidate
          className="space-y-5"
        >
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="halaqaId" value={halaqaId ?? ""} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="revision" value={revision} />
          <input type="hidden" name="completed" defaultValue={String(completed)} ref={mode} />
          <input type="hidden" name="activity" value={activity} />
          <input
            type="hidden"
            name="entries"
            value={JSON.stringify(people.map((p) => ({ id: p.id, status: marks[p.id] ?? null })))}
          />
          <div className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold">
                <CalendarCheckIcon className="size-5 text-primary" />
                {kind === "students" ? "كشف الطلاب" : "كشف المحفّظين والمشرفين"}
              </h2>
              <Badge variant={completed ? "success" : "warning"}>
                {completed ? "مكتمل" : revision ? "مسودة" : "كشف جديد"}
              </Badge>
            </div>
            {data.sheet && (
              <p className="mb-4 text-xs text-muted-foreground">
                آخر تعديل: {data.sheet.updated_by_name} · {formatDateTime(data.sheet.updated_at)}
              </p>
            )}
            {kind === "students" && (
              <FormField
                id="activity"
                label="نشاط الحلقة"
                error={errorFor("activity")}
                description="مثال: حفظ ومراجعة، تسميع، أو نشاط تربوي"
              >
                <Textarea
                  id="activity"
                  value={activity}
                  maxLength={500}
                  disabled={pending}
                  onChange={(e) => setActivity(e.target.value)}
                  placeholder="اكتب نشاط اليوم…"
                />
              </FormField>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-live="polite">
              {MARKS.map((mark) => (
                <div key={mark} className={cn("rounded-xl p-3 ring-1", STYLES[mark])}>
                  <p className="text-xs">{MARK_LABELS[mark]}</p>
                  <p className="tabular mt-1 text-xl font-bold">{people.filter((p) => marks[p.id] === mark).length}</p>
                </div>
              ))}
              <div className="rounded-xl bg-muted p-3">
                <p className="text-xs text-muted-foreground">غير مسجل</p>
                <p className="tabular mt-1 text-xl font-bold">{unmarked}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <InputGroup className="flex-1">
                <InputGroupInput
                  aria-label="البحث بالاسم أو الهوية"
                  placeholder="ابحث بالاسم أو الهوية…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <InputGroupAddon>
                  <SearchIcon aria-hidden />
                </InputGroupAddon>
              </InputGroup>
              <AttendanceSelect
                label="تصفية حالة الحضور"
                className="w-full sm:w-40"
                value={filter}
                onValueChange={setFilter}
                options={[
                  { value: "all", label: "كل الحالات" },
                  { value: "unmarked", label: "غير مسجل" },
                  ...MARKS.map((s) => ({ value: s, label: MARK_LABELS[s] })),
                ]}
              />
              <Button
                type="button"
                variant="outline"
                disabled={pending || !unmarked}
                onClick={() => setMarks(markRemainingPresent(people, marks))}
              >
                <CheckCheckIcon data-icon="inline-start" />
                الباقي حاضر ({unmarked})
              </Button>
            </div>
            {people.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                لا يوجد {kind === "students" ? "طلاب في هذه الحلقة" : "محفّظون أو مشرفون نشطون"} لتسجيل الحضور.
              </p>
            ) : visible.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">لا توجد نتائج لهذه الفلاتر.</p>
            ) : (
              (kind === "staff" ? ["teacher", "supervisor"] : ["student"]).map((role) => (
                <section key={role} className="mt-5">
                  {kind === "staff" && (
                    <h3 className="mb-2 text-sm font-semibold">{role === "teacher" ? "المحفّظون" : "المشرفون"}</h3>
                  )}
                  <ul className="divide-y rounded-xl border">
                    {visible
                      .filter((p) => p.role === role)
                      .map((p) => (
                        <li
                          key={p.id}
                          className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold">{p.fullName}</p>
                            <p dir="ltr" className="tabular mt-0.5 text-start text-xs text-muted-foreground">
                              {p.nationalId}
                            </p>
                          </div>
                          <fieldset className="grid grid-cols-4 gap-1 md:w-80">
                            <legend className="sr-only">حضور {p.fullName}</legend>
                            {MARKS.map((s) => (
                              <Button
                                asChild
                                key={s}
                                size="sm"
                                variant={
                                  marks[p.id] !== s
                                    ? "outline"
                                    : s === "absent"
                                      ? "destructive"
                                      : s === "late"
                                        ? "gold"
                                        : s === "excused"
                                          ? "secondary"
                                          : "default"
                                }
                                className={cn(
                                  "cursor-pointer has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                                  pending && "pointer-events-none opacity-50",
                                )}
                              >
                                <label>
                                  <input
                                    type="radio"
                                    className="sr-only"
                                    name={`mark:${p.id}`}
                                    value={s}
                                    checked={marks[p.id] === s}
                                    disabled={pending}
                                    onChange={() => setMarks((prev) => ({ ...prev, [p.id]: s }))}
                                  />
                                  {MARK_LABELS[s]}
                                </label>
                              </Button>
                            ))}
                          </fieldset>
                        </li>
                      ))}
                  </ul>
                </section>
              ))
            )}
          </div>
          {(errorMessage || errorFor("entries")) && (
            <div role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              {errorFor("entries") ?? errorMessage}
              {isConflict && (
                <Button
                  type="button"
                  variant="outline"
                  className="ms-3"
                  onClick={() => {
                    setConflict(true);
                    router.refresh();
                  }}
                >
                  جلب النسخة الجديدة للمقارنة
                </Button>
              )}
              {rosterChanged && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => router.refresh()}>
                    جلب قائمة المشاركين الحالية
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      confirm(
                        "استخدام القائمة المعروضة حاليًا من الخادم؟ ستبقى الحالات التي أدخلتها للأشخاص الموجودين في القائمة الجديدة.",
                        () => {
                          setPeople(data.people);
                          setMarks(Object.fromEntries(data.people.map((p) => [p.id, marks[p.id] ?? p.status])));
                          reset();
                        },
                      )
                    }
                  >
                    اعتماد القائمة الحالية
                  </Button>
                </div>
              )}
            </div>
          )}
          {(conflict || serverIsNewer) && (
            <div className="rounded-xl border border-warning bg-card p-4 text-sm">
              <p className="font-semibold">تعديلاتك محفوظة في الشاشة. راجع أحدث نسخة قبل المتابعة.</p>
              {serverIsNewer && (
                <>
                  <p className="mt-2">النشاط المحفوظ: {data.sheet?.activity || "—"}</p>
                  <ul className="mt-2 space-y-1">
                    {data.people
                      .filter((p) => p.status !== marks[p.id])
                      .map((p) => (
                        <li key={p.id}>
                          {p.fullName}: نسختك {marks[p.id] ? MARK_LABELS[marks[p.id]!] : "غير مسجل"} · النسخة المحفوظة{" "}
                          {p.status ? MARK_LABELS[p.status] : "غير مسجل"}
                        </li>
                      ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        confirm("استبدال تعديلاتك بالنسخة المحفوظة؟", () => {
                          setPeople(data.people);
                          setMarks(initialMarks(data.people));
                          setActivity(data.sheet?.activity ?? "");
                          setRevision(data.sheet!.revision);
                          setCompleted(data.sheet!.completed);
                          setBaseline(fingerprint(data.sheet!.activity, initialMarks(data.people)));
                          setConflict(false);
                          reset();
                        });
                      }}
                    >
                      استخدام النسخة المحفوظة
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        confirm("اعتماد تعديلاتك بعد مراجعة اختلافات النسخة الجديدة؟ ستحتاج حفظها بعد ذلك.", () => {
                          setRevision(data.sheet!.revision);
                          setCompleted(data.sheet!.completed);
                          setConflict(false);
                          reset();
                        });
                      }}
                    >
                      متابعة بتعديلاتي بعد المراجعة
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
          <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-lg ring-1 ring-border sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-sm text-muted-foreground">
              {pending
                ? "جارٍ الحفظ…"
                : dirty
                  ? "تغييرات غير محفوظة"
                  : revision
                    ? "كل التغييرات محفوظة"
                    : "حدد الحالات ثم احفظ الكشف"}{" "}
              · متبقٍ <span className="tabular font-bold">{unmarked}</span>
            </p>
            <div className="flex gap-2">
              {!completed && (
                <Button
                  type="submit"
                  variant="outline"
                  disabled={pending || !people.length || conflict || serverIsNewer}
                  onClick={(e) => prepareSave(e, false)}
                >
                  <SaveIcon data-icon="inline-start" />
                  حفظ مسودة
                </Button>
              )}
              <Button
                type="submit"
                disabled={
                  pending ||
                  !people.length ||
                  !!unmarked ||
                  (kind === "students" && !activity.trim()) ||
                  conflict ||
                  serverIsNewer
                }
                onClick={(e) => prepareSave(e, true)}
              >
                <CheckCheckIcon data-icon="inline-start" />
                {completed ? "حفظ التعديلات" : "إكمال الكشف"}
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          اختر الحلقة لبدء تسجيل الحضور.
        </p>
      )}
      {data.changes.length > 0 && (
        <details className="rounded-xl border bg-card p-4">
          <summary className="cursor-pointer text-sm font-semibold">سجل التعديلات (آخر 50 عملية)</summary>
          <ul className="mt-3 space-y-3">
            {data.changes.map((change) => (
              <li key={change.id} className="border-t pt-3 text-sm">
                <p>
                  {change.actor_name} · {formatDateTime(change.changed_at)} · إصدار {change.revision}
                </p>
                <AuditDifference before={change.before_value} after={change.after_value} people={data.people} />
              </li>
            ))}
          </ul>
        </details>
      )}
      {dialog}
    </div>
  );
}

function AuditDifference({ before, after, people }: { before: unknown; after: unknown; people: Participant[] }) {
  type Audit = { activity?: string; completed?: boolean; entries?: { id: string; status: Mark | null }[] };
  const previous = before as Audit | null;
  const next = after as Audit;
  const old = new Map(previous?.entries?.map((e) => [e.id, e.status]) ?? []);
  const names = new Map(people.map((p) => [p.id, `${p.fullName} (${ROLE_LABELS[p.role]})`]));
  return (
    <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
      {!previous && <li>إنشاء الكشف وتثبيت قائمة المشاركين</li>}
      {previous?.activity !== next.activity && (
        <li>
          النشاط: {previous?.activity || "—"} ← {next.activity || "—"}
        </li>
      )}
      {previous?.completed !== next.completed && (
        <li>
          حالة الكشف: {previous?.completed ? "مكتمل" : "مسودة"} ← {next.completed ? "مكتمل" : "مسودة"}
        </li>
      )}
      {next.entries
        ?.filter((e) => e.status !== (old.get(e.id) ?? null))
        .map((e) => (
          <li key={e.id}>
            {names.get(e.id) ?? e.id}: {old.get(e.id) ? MARK_LABELS[old.get(e.id)!] : "غير مسجل"} ←{" "}
            {e.status ? MARK_LABELS[e.status] : "غير مسجل"}
          </li>
        ))}
    </ul>
  );
}
