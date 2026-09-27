"use client";

import { useState } from "react";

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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/hooks/use-form-action";
import { requestCourseUpdateAction } from "../actions";
import type { TajweedCourse } from "../queries";
import type { CourseChanges } from "../schemas";
import { ScheduleFields, type ScheduleDefaults } from "./schedule-fields";

type Props = {
  course: TajweedCourse;
  /** The teacher's pending change request, pre-filled so resubmitting edits it. */
  pending?: { changes: CourseChanges; reason: string | null };
  trigger: React.ReactNode;
};

/** Teacher proposes new schedule/place details; the admin approves them. */
export function RequestCourseUpdateDialog({ course, pending, trigger }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{pending ? "تعديل طلبك على الدورة" : "طلب تعديل بيانات الدورة"}</DialogTitle>
          <DialogDescription>
            تُطبَّق التعديلات بعد اعتماد إدارة المركز. اسم الدورة ومستواها تحددهما الإدارة.
          </DialogDescription>
        </DialogHeader>
        {open && <RequestForm course={course} pending={pending} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function RequestForm({ course, pending, onDone }: Omit<Props, "trigger"> & { onDone: () => void }) {
  const {
    onSubmit,
    pending: submitting,
    errorFor,
  } = useFormAction(requestCourseUpdateAction.bind(null, course.id), {
    onSuccess: onDone,
  });
  const defaults: ScheduleDefaults = { ...course, ...(pending?.changes as ScheduleDefaults | undefined) };

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <ScheduleFields defaults={defaults} errorFor={errorFor} />
        <FormField id="reason" label="سبب التعديل (اختياري)" error={errorFor("reason")} className="sm:col-span-2">
          <Textarea
            id="reason"
            name="reason"
            rows={2}
            maxLength={300}
            defaultValue={pending?.reason ?? ""}
            placeholder="مثال: القاعة مشغولة يوم الإثنين"
            {...invalidProps("reason", errorFor("reason"))}
          />
        </FormField>
      </div>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={submitting}>
          إلغاء
        </Button>
        <SubmitButton pending={submitting}>إرسال للاعتماد</SubmitButton>
      </DialogFooter>
    </form>
  );
}
