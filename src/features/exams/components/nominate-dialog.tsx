"use client";

import { SearchIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { DatePicker } from "@/components/shared/date-picker";
import { FormField, invalidProps } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/hooks/use-form-action";
import { normalizeDigits } from "@/lib/national-id";
import { cn } from "@/lib/utils";
import { nominateStudentsAction } from "../actions";
import { examSubjectKey, subjectSchema } from "../schemas";
import type { CourseOption, ExamTypeItem, NomineeOption, OpenExamRecord } from "../types";
import { ExamStatusBadge } from "./exam-badges";
import { EMPTY_SUBJECT, ExamSubjectField, type SubjectValue } from "./exam-subject-field";

const VISIBLE_LIMIT = 200;

type NominateDialogProps = {
  mode: "admin" | "teacher";
  /** Active types only. */
  types: ExamTypeItem[];
  courses: CourseOption[];
  students: NomineeOption[];
  openRecords: OpenExamRecord[];
  trigger: React.ReactNode;
};

export function NominateDialog({ trigger, ...props }: NominateDialogProps) {
  const [open, setOpen] = useState(false);
  const isRequest = props.mode === "teacher";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isRequest ? "طلب ترشيح لاختبار" : "ترشيح طلاب لاختبار"}</DialogTitle>
          <DialogDescription>
            {isRequest
              ? "يصل طلبك إلى الإدارة، ويظهر الطالب مرشّحاً بعد اعتماده."
              : "اختر الاختبار والمقرّر ثم حدّد الطلاب."}
          </DialogDescription>
        </DialogHeader>
        {open && <NominateForm {...props} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function NominateForm({
  mode,
  types,
  courses,
  students,
  openRecords,
  onDone,
}: Omit<NominateDialogProps, "trigger"> & { onDone: () => void }) {
  const { onSubmit, pending, errorFor } = useFormAction(nominateStudentsAction, { onSuccess: onDone });
  const [typeId, setTypeId] = useState(types.length === 1 ? types[0]!.id : "");
  const [subject, setSubject] = useState<SubjectValue>(EMPTY_SUBJECT);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const deferredQuery = useDeferredValue(query);
  const type = types.find((t) => t.id === typeId);

  // Students already holding an open record for exactly this exam and subject.
  const taken = useMemo(() => {
    const result = new Map<string, OpenExamRecord["status"]>();
    if (!type) return result;
    const parsed = subjectSchema(type.scope).safeParse(subject);
    if (!parsed.success) return result;
    const key = examSubjectKey(type.id, parsed.data);
    for (const r of openRecords) {
      if (examSubjectKey(r.exam_type_id, r) === key) result.set(r.student_id, r.status);
    }
    return result;
  }, [type, subject, openRecords]);

  const matches = useMemo(() => {
    const q = normalizeDigits(deferredQuery.trim()).toLowerCase();
    return students.filter((s) => !q || s.full_name.toLowerCase().includes(q) || s.national_id.includes(q));
  }, [students, deferredQuery]);
  const visible = matches.slice(0, VISIBLE_LIMIT);
  const selectable = visible.filter((s) => !taken.has(s.id));
  const chosen = [...selected].filter((id) => !taken.has(id));
  const allVisibleSelected = selectable.length > 0 && selectable.every((s) => selected.has(s.id));

  function toggle(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const s of selectable) {
        if (allVisibleSelected) next.delete(s.id);
        else next.add(s.id);
      }
      return next;
    });
  }

  if (types.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        {mode === "admin"
          ? "لا توجد أنواع اختبارات نشطة. أضف نوعاً من «أنواع الاختبارات» أولاً."
          : "لم تحدد الإدارة أنواع اختبارات بعد."}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      {chosen.map((id) => (
        <input key={id} type="hidden" name="studentIds" value={id} />
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="nominate-type" label="الاختبار" error={errorFor("examTypeId")} required>
          <input type="hidden" name="examTypeId" value={typeId} />
          <Select
            value={typeId}
            onValueChange={(v) => {
              setTypeId(v);
              setSubject(EMPTY_SUBJECT);
            }}
          >
            <SelectTrigger
              id="nominate-type"
              className="w-full"
              {...invalidProps("nominate-type", errorFor("examTypeId"))}
            >
              <SelectValue placeholder="اختر نوع الاختبار" />
            </SelectTrigger>
            <SelectContent>
              {types.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        {type && (
          <ExamSubjectField
            scope={type.scope}
            courses={courses}
            value={subject}
            onChange={setSubject}
            errorFor={errorFor}
          />
        )}

        <FormField id="nominate-date" label="الموعد المتوقع (اختياري)" error={errorFor("examDate")}>
          <DatePicker id="nominate-date" name="examDate" {...invalidProps("nominate-date", errorFor("examDate"))} />
        </FormField>

        <FormField
          id="nominate-notes"
          label="ملاحظة (اختياري)"
          error={errorFor("notes")}
          description="تظهر للطالب في صفحته"
        >
          <Textarea
            id="nominate-notes"
            name="notes"
            rows={1}
            maxLength={300}
            {...invalidProps("nominate-notes", errorFor("notes"))}
          />
        </FormField>
      </div>

      <Field className="gap-2">
        <FieldLabel id="nominate-students-label">الطلاب</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم أو رقم الهوية"
            aria-label="بحث عن طالب"
          />
        </InputGroup>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            المحدد: <span className="tabular font-semibold text-foreground">{chosen.length}</span>
            {matches.length > VISIBLE_LIMIT && ` · يظهر أول ${VISIBLE_LIMIT} نتيجة، ضيّق البحث`}
          </span>
          {selectable.length > 0 && (
            <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={toggleVisible}>
              {allVisibleSelected ? "إلغاء تحديد الظاهرين" : "تحديد الظاهرين"}
            </Button>
          )}
        </div>

        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
            {students.length === 0 ? "لا يوجد طلاب بعد." : "لا توجد نتائج مطابقة."}
          </p>
        ) : (
          <ScrollArea className="h-64 rounded-lg border bg-card">
            <ul className="divide-y" role="group" aria-labelledby="nominate-students-label">
              {visible.map((student) => {
                const status = taken.get(student.id);
                return (
                  <li key={student.id}>
                    <label
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 text-sm transition-colors",
                        status ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-muted/60",
                      )}
                    >
                      <Checkbox
                        checked={!status && selected.has(student.id)}
                        disabled={Boolean(status)}
                        onCheckedChange={(checked) => toggle(student.id, checked === true)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{student.full_name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {student.halaqaName ?? "بدون حلقة"}
                        </span>
                      </span>
                      {status ? (
                        <ExamStatusBadge status={status} />
                      ) : (
                        <span dir="ltr" className="tabular text-xs text-muted-foreground">
                          {student.national_id}
                        </span>
                      )}
                    </label>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        )}
        {errorFor("studentIds") && <p className="text-sm text-destructive">{errorFor("studentIds")}</p>}
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending} disabled={chosen.length === 0 || !type}>
          {mode === "teacher" ? "إرسال الطلب" : "ترشيح المحددين"}
          {chosen.length > 0 && <span className="tabular">({chosen.length})</span>}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
