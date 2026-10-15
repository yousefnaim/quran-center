"use client";

import { Trash2Icon } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DatePicker } from "@/components/shared/date-picker";
import { FormField, invalidProps } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/hooks/use-form-action";
import { todayStamp } from "@/lib/format";
import { EXAM_GRADE_LABELS, EXAM_GRADE_VALUES } from "@/lib/labels";
import { normalizeDigits } from "@/lib/national-id";
import { deleteExamAction, saveExamRecordAction } from "../actions";
import { suggestResult } from "../grading";
import type { CourseOption, ExamRecord } from "../types";
import { ExamStatusBadge } from "./exam-badges";
import { ExamSubjectField, subjectValueOf } from "./exam-subject-field";

type Props = {
  record: ExamRecord | null;
  courses: CourseOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Admin: edit a nomination or record its result. */
export function ExamRecordDialog({ record, courses, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        {record && (
          <>
            <DialogHeader>
              <DialogTitle>{record.student.full_name}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2">
                <span>{record.type.name}</span>
                <ExamStatusBadge status={record.status} />
              </DialogDescription>
            </DialogHeader>
            {open && (
              <RecordForm key={record.id} record={record} courses={courses} onDone={() => onOpenChange(false)} />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecordForm({ record, courses, onDone }: { record: ExamRecord; courses: CourseOption[]; onDone: () => void }) {
  const { onSubmit, pending, errorFor } = useFormAction(saveExamRecordAction.bind(null, record.id), {
    onSuccess: onDone,
  });
  const hasResult = record.status === "passed" || record.status === "failed";
  const [intent, setIntent] = useState<"candidate" | "result">(hasResult ? "result" : "candidate");
  const [subject, setSubject] = useState(() => subjectValueOf(record));
  const [score, setScore] = useState(record.score === null ? "" : String(record.score));
  const [status, setStatus] = useState<string>(hasResult ? record.status : "");
  const [grade, setGrade] = useState<string>(record.grade ?? "");
  const [examDate, setExamDate] = useState(record.exam_date ?? "");

  // A new score re-suggests the result and grade; manual changes stick until the score changes again.
  function onScoreChange(value: string) {
    setScore(value);
    const n = Number(normalizeDigits(value).replace(/[٫,]/g, "."));
    if (value.trim() === "" || Number.isNaN(n) || n < 0 || n > 100) return;
    const suggestion = suggestResult(n, record.type.pass_mark);
    setStatus(suggestion.status);
    setGrade(suggestion.grade ?? "");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <input type="hidden" name="intent" value={intent} />

      <Tabs value={intent} onValueChange={(v) => setIntent(v as "candidate" | "result")}>
        <TabsList className="w-full">
          <TabsTrigger value="candidate">مرشّح</TabsTrigger>
          <TabsTrigger value="result">تسجيل النتيجة</TabsTrigger>
        </TabsList>
      </Tabs>
      {intent === "candidate" && hasResult && (
        <p className="rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning-foreground dark:text-warning">
          سيعود الطالب مرشّحاً وتُمسح الدرجة والنتيجة المسجّلة.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ExamSubjectField
          scope={record.type.scope}
          courses={courses}
          value={subject}
          onChange={setSubject}
          errorFor={errorFor}
        />

        <FormField
          id="record-date"
          label={intent === "result" ? "تاريخ الاختبار" : "الموعد المتوقع (اختياري)"}
          error={errorFor("examDate")}
          required={intent === "result"}
        >
          <DatePicker
            id="record-date"
            name="examDate"
            value={examDate}
            onValueChange={setExamDate}
            max={intent === "result" ? todayStamp() : undefined}
            {...invalidProps("record-date", errorFor("examDate"))}
          />
        </FormField>

        {intent === "result" && (
          <>
            <FormField
              id="record-score"
              label="الدرجة (من 100)"
              error={errorFor("score")}
              description={`علامة النجاح ${record.type.pass_mark} — تُقترح النتيجة والتقدير تلقائياً`}
              required
              className="sm:col-span-2"
            >
              <Input
                id="record-score"
                name="score"
                inputMode="decimal"
                dir="ltr"
                className="tabular"
                autoComplete="off"
                value={score}
                onChange={(e) => onScoreChange(e.target.value)}
                {...invalidProps("record-score", errorFor("score"))}
              />
            </FormField>

            <FormField id="record-status" label="النتيجة" error={errorFor("status")} required>
              <input type="hidden" name="status" value={status} />
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger
                  id="record-status"
                  className="w-full"
                  {...invalidProps("record-status", errorFor("status"))}
                >
                  <SelectValue placeholder="اختر النتيجة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="passed">ناجح</SelectItem>
                  <SelectItem value="failed">راسب</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField id="record-grade" label="التقدير" error={errorFor("grade")} required={status === "passed"}>
              <input type="hidden" name="grade" value={status === "passed" ? grade : ""} />
              <Select value={status === "passed" ? grade : ""} onValueChange={setGrade} disabled={status !== "passed"}>
                <SelectTrigger
                  id="record-grade"
                  className="w-full"
                  {...invalidProps("record-grade", errorFor("grade"))}
                >
                  <SelectValue placeholder={status === "failed" ? "لا تقدير للراسب" : "اختر التقدير"} />
                </SelectTrigger>
                <SelectContent>
                  {EXAM_GRADE_VALUES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {EXAM_GRADE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </>
        )}

        <FormField
          id="record-notes"
          label="ملاحظات (اختياري)"
          error={errorFor("notes")}
          description="تظهر للطالب في صفحته"
          className="sm:col-span-2"
        >
          <Textarea
            id="record-notes"
            name="notes"
            rows={2}
            maxLength={300}
            defaultValue={record.notes ?? ""}
            {...invalidProps("record-notes", errorFor("notes"))}
          />
        </FormField>
      </div>

      <DialogFooter className="gap-2">
        <ConfirmDialog
          title="حذف السجل"
          description={
            <>
              سيتم حذف سجل <strong className="text-foreground">{record.student.full_name}</strong> في {record.type.name}{" "}
              نهائياً.
            </>
          }
          onConfirm={async () => {
            const result = await deleteExamAction(record.id);
            if (result.ok) onDone();
            return result;
          }}
          trigger={
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:me-auto"
            >
              <Trash2Icon data-icon="inline-start" />
              حذف السجل
            </Button>
          }
        />
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{intent === "result" ? "حفظ النتيجة" : "حفظ الترشيح"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
