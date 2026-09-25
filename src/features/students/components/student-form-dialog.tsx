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
import { GUARDIAN_RELATIONS, SPONSORSHIP_LABELS, SPONSORSHIP_VALUES, STAGE_LABELS, STAGE_VALUES } from "@/lib/labels";
import { createStudentAction, updateStudentAction } from "../actions";
import type { StudentListItem } from "../queries";

const NO_HALAQA = "none";
const NO_STAGE = "unset";

type StudentFormDialogProps = {
  /** Opens the dialog itself; omit when controlling it with `open`/`onOpenChange`. */
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  halaqaOptions: { id: string; name: string }[];
  student?: StudentListItem;
  /** Teachers cannot change a student's national ID nor leave them without a halaqa. */
  restricted?: boolean;
  defaultHalaqaId?: string;
};

export function StudentFormDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
  halaqaOptions,
  student,
  restricted,
  defaultHalaqaId,
}: StudentFormDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const isEdit = Boolean(student);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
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

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 w-full border-b pb-2 text-sm font-semibold text-primary">{title}</legend>
      {children}
    </fieldset>
  );
}

function StudentForm({ action, student, halaqaOptions, restricted, defaultHalaqaId, onDone }: StudentFormProps) {
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });
  const [halaqaId, setHalaqaId] = useState(
    student?.halaqa_id ?? defaultHalaqaId ?? (restricted ? (halaqaOptions[0]?.id ?? NO_HALAQA) : NO_HALAQA),
  );
  const [sponsorship, setSponsorship] = useState<string>(student?.sponsorship ?? "none");
  const [stage, setStage] = useState<string>(student?.stage ?? NO_STAGE);
  const today = new Date().toISOString().slice(0, 10);

  const text = (
    name: string,
    label: string,
    value: string | null | undefined,
    extra?: React.ComponentProps<typeof Input>,
  ) => (
    <FormField id={name} label={label} error={errorFor(name)}>
      <Input
        id={name}
        name={name}
        defaultValue={value ?? ""}
        autoComplete="off"
        {...extra}
        {...invalidProps(name, errorFor(name))}
      />
    </FormField>
  );
  const ltr = { dir: "ltr", className: "tabular text-start" } as const;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormSection title="بيانات الطالب">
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
            readOnly={restricted && Boolean(student)}
            required
            {...ltr}
            {...invalidProps("nationalId", errorFor("nationalId"))}
          />
        </FormField>

        {text("birthDate", "تاريخ الميلاد", student?.birth_date, {
          type: "date",
          max: today,
          dir: "ltr",
          className: "text-start",
        })}

        <FormField id="stage" label="المرحلة" error={errorFor("stage")}>
          <input type="hidden" name="stage" value={stage === NO_STAGE ? "" : stage} />
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger id="stage" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_STAGE}>غير محددة</SelectItem>
              {STAGE_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {STAGE_LABELS[value]}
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
      </FormSection>

      <FormSection title="الحلقة والحفظ">
        <FormField
          id="halaqaId"
          label="الحلقة"
          error={errorFor("halaqaId")}
          required={restricted}
          className="sm:col-span-2"
        >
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

        {text("memorizedJuz", "إجمالي الحفظ (عدد الأجزاء)", String(student ? Number(student.memorized_juz) : 0), {
          type: "number",
          min: 0,
          max: 30,
          step: 0.5,
          ...ltr,
        })}
        {text("lastRecitationJuz", "آخر سرد (رقم الجزء)", student?.last_recitation_juz?.toString(), {
          type: "number",
          min: 1,
          max: 30,
          step: 1,
          ...ltr,
        })}
        {text("lastAchievement", "آخر إنجاز (السورة)", student?.last_achievement, {
          placeholder: "مثال: الملك",
        })}
      </FormSection>

      <FormSection title="ولي الأمر">
        {text("guardianName", "اسم ولي الأمر", student?.guardian_name)}
        {text("guardianNationalId", "هوية ولي الأمر", student?.guardian_national_id, {
          inputMode: "numeric",
          maxLength: 9,
          ...ltr,
        })}
        {text("guardianRelation", "صلة القرابة", student?.guardian_relation, { list: "guardian-relations" })}
        <datalist id="guardian-relations">
          {GUARDIAN_RELATIONS.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        {text("guardianPhone", "هاتف ولي الأمر", student?.guardian_phone, {
          type: "tel",
          inputMode: "tel",
          maxLength: 13,
          placeholder: "059xxxxxxx",
          ...ltr,
        })}
      </FormSection>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{student ? "حفظ التعديلات" : "إضافة الطالب"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
