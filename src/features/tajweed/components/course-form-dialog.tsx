"use client";

import { useState } from "react";

import { CheckboxList } from "@/components/shared/checkbox-list";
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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormAction } from "@/hooks/use-form-action";
import { TAJWEED_LEVEL_LABELS, TAJWEED_LEVEL_VALUES } from "@/lib/labels";
import { createCourseAction, updateCourseAction } from "../actions";
import type { TajweedCourse } from "../queries";
import { ScheduleFields } from "./schedule-fields";

type CourseFormDialogProps = {
  trigger: React.ReactNode;
  teacherOptions: { id: string; full_name: string }[];
  course?: TajweedCourse;
};

export function CourseFormDialog({ trigger, teacherOptions, course }: CourseFormDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{course ? "تعديل الدورة" : "دورة أحكام جديدة"}</DialogTitle>
          <DialogDescription>
            {course ? course.name : "حدّد اسم الدورة وموعدها ومكانها والمحفّظين المسؤولين عنها."}
          </DialogDescription>
        </DialogHeader>
        {open && <CourseForm course={course} teacherOptions={teacherOptions} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function CourseForm({
  course,
  teacherOptions,
  onDone,
}: {
  course?: TajweedCourse;
  teacherOptions: CourseFormDialogProps["teacherOptions"];
  onDone: () => void;
}) {
  const action = course ? updateCourseAction.bind(null, course.id) : createCourseAction;
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });
  const [level, setLevel] = useState<string>(course?.level ?? "beginner");

  // Keep currently assigned (possibly deactivated) teachers selectable.
  const options = [
    ...teacherOptions.map((t) => ({ id: t.id, label: t.full_name })),
    ...(course?.teachers ?? [])
      .filter((t) => !teacherOptions.some((o) => o.id === t.id))
      .map((t) => ({ id: t.id, label: `${t.full_name} (موقوف)` })),
  ];

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="name" label="اسم الدورة" error={errorFor("name")} required>
          <Input
            id="name"
            name="name"
            defaultValue={course?.name}
            placeholder="مثال: دورة أحكام النون الساكنة"
            autoComplete="off"
            required
            {...invalidProps("name", errorFor("name"))}
          />
        </FormField>

        <FormField id="level" label="المستوى" error={errorFor("level")} required>
          <input type="hidden" name="level" value={level} />
          <Select value={level} onValueChange={setLevel}>
            <SelectTrigger id="level" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TAJWEED_LEVEL_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {TAJWEED_LEVEL_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <ScheduleFields defaults={course} errorFor={errorFor} />

        <Field className="gap-1.5 sm:col-span-2">
          <FieldLabel id="teachers-label">المحفّظون</FieldLabel>
          <CheckboxList
            name="teacherIds"
            aria-labelledby="teachers-label"
            options={options}
            defaultSelected={course?.teachers.map((t) => t.id)}
            emptyText="لا يوجد محفّظون بعد. أضفهم من صفحة المحفّظين ثم اربطهم هنا."
          />
          <FieldDescription>يدير المحفّظ دوراته ويسجّل الحضور، ويمكن إسناد أكثر من محفّظ للدورة.</FieldDescription>
        </Field>
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{course ? "حفظ التعديلات" : "إضافة الدورة"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
