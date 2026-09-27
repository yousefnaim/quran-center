"use client";

import { useState } from "react";

import { CheckboxList } from "@/components/shared/checkbox-list";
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
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFormAction } from "@/hooks/use-form-action";
import { STAGE_LABELS, SUPERVISED_STAGE_VALUES } from "@/lib/labels";
import { createSupervisorAction, updateSupervisorAction } from "../actions";
import type { SupervisorOverview } from "../queries";

const STAGE_OPTIONS = SUPERVISED_STAGE_VALUES.map((s) => ({ id: s, label: `المرحلة ${STAGE_LABELS[s]}` }));

type SupervisorFormDialogProps = {
  /** Opens the dialog itself; omit when controlling it with `open`/`onOpenChange`. */
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  supervisor?: SupervisorOverview;
};

export function SupervisorFormDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
  supervisor,
}: SupervisorFormDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{supervisor ? "تعديل بيانات المشرف" : "إضافة مشرف"}</DialogTitle>
          <DialogDescription>
            {supervisor
              ? supervisor.full_name
              : "يتابع المشرف طلاب مراحله في كل الحلقات ودورات الأحكام، دون صلاحية تعديل."}
          </DialogDescription>
        </DialogHeader>
        {open && <SupervisorForm supervisor={supervisor} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function SupervisorForm({ supervisor, onDone }: { supervisor?: SupervisorOverview; onDone: () => void }) {
  const action = supervisor ? updateSupervisorAction.bind(null, supervisor.id) : createSupervisorAction;
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="fullName" label="اسم المشرف" error={errorFor("fullName")} required className="sm:col-span-2">
          <Input
            id="fullName"
            name="fullName"
            defaultValue={supervisor?.full_name}
            autoComplete="off"
            required
            {...invalidProps("fullName", errorFor("fullName"))}
          />
        </FormField>
        <FormField id="nationalId" label="رقم الهوية (اسم المستخدم)" error={errorFor("nationalId")} required>
          <Input
            id="nationalId"
            name="nationalId"
            defaultValue={supervisor?.national_id}
            inputMode="numeric"
            maxLength={9}
            dir="ltr"
            className="tabular text-start"
            autoComplete="off"
            required
            {...invalidProps("nationalId", errorFor("nationalId"))}
          />
        </FormField>
        <FormField id="phone" label="رقم الهاتف" error={errorFor("phone")}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            defaultValue={supervisor?.phone ?? ""}
            dir="ltr"
            placeholder="059xxxxxxx"
            maxLength={13}
            className="tabular text-start"
            {...invalidProps("phone", errorFor("phone"))}
          />
        </FormField>

        {!supervisor && (
          <FormField
            id="password"
            label="كلمة المرور"
            error={errorFor("password")}
            description="6 أحرف على الأقل. الحروف الكبيرة والصغيرة مختلفة، والأرقام العربية تُحفظ كأرقام إنجليزية."
            required
            className="sm:col-span-2"
          >
            <Input
              id="password"
              name="password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              type="text"
              dir="ltr"
              className="text-start"
              autoComplete="new-password"
              required
              {...invalidProps("password", errorFor("password"))}
            />
          </FormField>
        )}

        <Field className="gap-1.5 sm:col-span-2" data-invalid={errorFor("stages") ? true : undefined}>
          <FieldLabel id="stages-label">المراحل المُشرف عليها</FieldLabel>
          <CheckboxList
            name="stages"
            aria-labelledby="stages-label"
            options={STAGE_OPTIONS}
            defaultSelected={supervisor?.stages}
            emptyText=""
          />
          {errorFor("stages") ? (
            <FieldError>{errorFor("stages")}</FieldError>
          ) : (
            <FieldDescription>يرى المشرف طلاب هذه المراحل فقط، ويمكن اختيار أكثر من مرحلة.</FieldDescription>
          )}
        </Field>

        {supervisor && (
          <label className="flex items-start gap-3 rounded-lg border p-3 sm:col-span-2">
            <Checkbox name="isActive" defaultChecked={supervisor.is_active} className="mt-0.5" />
            <span className="text-sm">
              <span className="font-medium">الحساب مفعّل</span>
              <span className="block text-muted-foreground">إلغاء التفعيل يمنع المشرف من الدخول دون حذف بياناته.</span>
            </span>
          </label>
        )}
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{supervisor ? "حفظ التعديلات" : "إنشاء الحساب"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
