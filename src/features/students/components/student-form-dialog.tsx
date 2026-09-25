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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormAction } from "@/hooks/use-form-action";
import type { ActionResult } from "@/lib/action-result";
import { SPONSORSHIP_LABELS, SPONSORSHIP_VALUES } from "@/lib/labels";
import { createStudentAction, updateStudentAction } from "../actions";
import type { StudentListItem } from "../queries";

const NO_HALAQA = "none";

type StudentFormDialogProps = {
  trigger: React.ReactNode;
  halaqaOptions: { id: string; name: string }[];
  student?: StudentListItem;
  /** Teachers cannot change a student's national ID nor leave them without a halaqa. */
  restricted?: boolean;
  defaultHalaqaId?: string;
};

export function StudentFormDialog({
  trigger,
  halaqaOptions,
  student,
  restricted,
  defaultHalaqaId,
}: StudentFormDialogProps) {
  const [open, setOpen] = useState(false);
  const isEdit = Boolean(student);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "تعديل بيانات الطالب" : "إضافة طالب جديد"}</DialogTitle>
          <DialogDescription>
            {isEdit ? student?.full_name : "يُستخدم رقم الهوية لدخول الطالب إلى النظام."}
          </DialogDescription>
        </DialogHeader>
        {/* Remount on open so the form always starts from the latest data. */}
        {open && (
          <StudentForm
            action={student ? updateStudentAction.bind(null, student.id) : createStudentAction}
            student={student}
            halaqaOptions={halaqaOptions}
            restricted={restricted}
            defaultHalaqaId={defaultHalaqaId}
            onDone={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type StudentFormProps = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  student?: StudentListItem;
  halaqaOptions: { id: string; name: string }[];
  restricted?: boolean;
  defaultHalaqaId?: string;
  onDone: () => void;
};

function StudentForm({ action, student, halaqaOptions, restricted, defaultHalaqaId, onDone }: StudentFormProps) {
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });
  const [halaqaId, setHalaqaId] = useState(
    student?.halaqa_id ?? defaultHalaqaId ?? (restricted ? (halaqaOptions[0]?.id ?? NO_HALAQA) : NO_HALAQA),
  );
  const [sponsorship, setSponsorship] = useState<string>(student?.sponsorship ?? "none");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="fullName" label="اسم الطالب" error={errorFor("fullName")} required className="sm:col-span-2">
          <Input
            id="fullName"
            name="fullName"
            defaultValue={student?.full_name}
            autoComplete="off"
            required
            {...invalidProps("fullName", errorFor("fullName"))}
          />
        </FormField>

        <FormField
          id="nationalId"
          label="رقم الهوية"
          error={errorFor("nationalId")}
          description={restricted && student ? "لا يمكن للمحفّظ تعديل رقم الهوية" : undefined}
          required
        >
          <Input
            id="nationalId"
            name="nationalId"
            defaultValue={student?.national_id}
            inputMode="numeric"
            maxLength={9}
            dir="ltr"
            className="tabular text-start"
            readOnly={restricted && Boolean(student)}
            required
            {...invalidProps("nationalId", errorFor("nationalId"))}
          />
        </FormField>

        <FormField id="birthDate" label="تاريخ الميلاد" error={errorFor("birthDate")}>
          <Input
            id="birthDate"
            name="birthDate"
            type="date"
            max={today}
            defaultValue={student?.birth_date ?? ""}
            dir="ltr"
            className="text-start"
            {...invalidProps("birthDate", errorFor("birthDate"))}
          />
        </FormField>

        <FormField id="guardianPhone" label="هاتف ولي الأمر" error={errorFor("guardianPhone")}>
          <Input
            id="guardianPhone"
            name="guardianPhone"
            type="tel"
            inputMode="tel"
            defaultValue={student?.guardian_phone ?? ""}
            dir="ltr"
            className="tabular text-start"
            {...invalidProps("guardianPhone", errorFor("guardianPhone"))}
          />
        </FormField>

        <FormField id="memorizedJuz" label="إجمالي الحفظ (أجزاء)" error={errorFor("memorizedJuz")}>
          <Input
            id="memorizedJuz"
            name="memorizedJuz"
            type="number"
            min={0}
            max={30}
            step={0.5}
            defaultValue={student ? Number(student.memorized_juz) : 0}
            dir="ltr"
            className="tabular text-start"
            {...invalidProps("memorizedJuz", errorFor("memorizedJuz"))}
          />
        </FormField>

        <FormField id="halaqaId" label="الحلقة" error={errorFor("halaqaId")} required={restricted}>
          <input type="hidden" name="halaqaId" value={halaqaId === NO_HALAQA ? "" : halaqaId} />
          <Select value={halaqaId} onValueChange={setHalaqaId}>
            <SelectTrigger id="halaqaId" className="w-full" {...invalidProps("halaqaId", errorFor("halaqaId"))}>
              <SelectValue placeholder="اختر الحلقة" />
            </SelectTrigger>
            <SelectContent>
              {!restricted && <SelectItem value={NO_HALAQA}>بدون حلقة</SelectItem>}
              {halaqaOptions.map((h) => (
                <SelectItem key={h.id} value={h.id}>
                  {h.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField id="sponsorship" label="الكفالة" error={errorFor("sponsorship")}>
          <input type="hidden" name="sponsorship" value={sponsorship} />
          <Select value={sponsorship} onValueChange={setSponsorship}>
            <SelectTrigger id="sponsorship" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SPONSORSHIP_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {SPONSORSHIP_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{student ? "حفظ التعديلات" : "إضافة الطالب"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
