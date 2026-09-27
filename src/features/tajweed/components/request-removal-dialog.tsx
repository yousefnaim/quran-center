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
import { requestStudentRemovalAction } from "../actions";

type Props = { courseId: string; student: { student_id: string; full_name: string }; trigger: React.ReactNode };

/** Teacher asks the admin to take a student out of their course. */
export function RequestRemovalDialog({ courseId, student, trigger }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>طلب إزالة طالب من الدورة</DialogTitle>
          <DialogDescription>
            يُرسل الطلب لإدارة المركز، ويبقى <strong className="text-foreground">{student.full_name}</strong> في الدورة
            حتى يُعتمد.
          </DialogDescription>
        </DialogHeader>
        {open && <RemovalForm courseId={courseId} studentId={student.student_id} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function RemovalForm({ courseId, studentId, onDone }: { courseId: string; studentId: string; onDone: () => void }) {
  const { onSubmit, pending, errorFor } = useFormAction(requestStudentRemovalAction.bind(null, courseId), {
    onSuccess: onDone,
  });
  const fieldId = `removal-reason-${studentId}`;

  return (
    <form onSubmit={onSubmit} noValidate>
      <input type="hidden" name="studentId" value={studentId} />
      <FormField id={fieldId} label="السبب (اختياري)" error={errorFor("reason")}>
        <Textarea
          id={fieldId}
          name="reason"
          rows={3}
          maxLength={300}
          placeholder="مثال: انتقل إلى دورة أخرى أو انقطع عن الحضور"
          {...invalidProps(fieldId, errorFor("reason"))}
        />
      </FormField>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending} variant="destructive">
          إرسال الطلب
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
