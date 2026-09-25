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
import { GUARDIAN_RELATIONS, STAGE_LABELS, STAGE_VALUES } from "@/lib/labels";
import { submitProfileEditAction } from "../actions";
import type { EditableValues } from "../fields";

const NO_STAGE = "unset";

type EditProfileDialogProps = {
  trigger: React.ReactNode;
  /** Official values with any pending changes already applied. */
  values: EditableValues;
  hasPendingRequest: boolean;
};

export function EditProfileDialog({ trigger, values, hasPendingRequest }: EditProfileDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{hasPendingRequest ? "تعديل طلبك" : "تعديل بياناتي"}</DialogTitle>
          <DialogDescription>تُرسل التعديلات لإدارة المركز، وتظهر في بياناتك الرسمية بعد اعتمادها.</DialogDescription>
        </DialogHeader>
        {open && <EditProfileForm values={values} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function EditProfileForm({ values, onDone }: { values: EditableValues; onDone: () => void }) {
  const { onSubmit, pending, errorFor } = useFormAction(submitProfileEditAction, { onSuccess: onDone });
  const [stage, setStage] = useState(values.stage ?? NO_STAGE);
  const today = new Date().toISOString().slice(0, 10);

  const field = (
    name: string,
    label: string,
    value: string | null,
    props: React.ComponentProps<typeof Input> = {},
    required = false,
  ) => (
    <FormField id={`p-${name}`} label={label} error={errorFor(name)} required={required}>
      <Input
        id={`p-${name}`}
        name={name}
        defaultValue={value ?? ""}
        autoComplete="off"
        required={required}
        {...props}
        {...invalidProps(`p-${name}`, errorFor(name))}
      />
    </FormField>
  );
  const ltr = { dir: "ltr", className: "tabular text-start" } as const;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 w-full border-b pb-2 text-sm font-semibold text-primary">بيانات الطالب</legend>
        <div className="sm:col-span-2">{field("fullName", "الاسم الرباعي", values.full_name, {}, true)}</div>
        {field("birthDate", "تاريخ الميلاد", values.birth_date, {
          type: "date",
          max: today,
          dir: "ltr",
          className: "text-start",
        })}
        <FormField id="p-stage" label="المرحلة الدراسية" error={errorFor("stage")}>
          <input type="hidden" name="stage" value={stage === NO_STAGE ? "" : stage} />
          <Select value={stage} onValueChange={setStage}>
            <SelectTrigger id="p-stage" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_STAGE}>غير محددة</SelectItem>
              {STAGE_VALUES.filter((v) => v !== "dropped_out" || values.stage === "dropped_out").map((value) => (
                <SelectItem key={value} value={value}>
                  {STAGE_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 w-full border-b pb-2 text-sm font-semibold text-primary">ولي الأمر</legend>
        {field("guardianName", "اسم ولي الأمر", values.guardian_name)}
        {field("guardianNationalId", "هوية ولي الأمر", values.guardian_national_id, {
          inputMode: "numeric",
          maxLength: 9,
          placeholder: "000000000",
          ...ltr,
        })}
        {field("guardianRelation", "صلة القرابة", values.guardian_relation, { list: "p-relations" })}
        <datalist id="p-relations">
          {GUARDIAN_RELATIONS.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        {field("guardianPhone", "هاتف ولي الأمر", values.guardian_phone, {
          type: "tel",
          inputMode: "tel",
          placeholder: "059xxxxxxx",
          maxLength: 13,
          ...ltr,
        })}
      </fieldset>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending} pendingLabel="جارٍ الإرسال…">
          إرسال للاعتماد
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
