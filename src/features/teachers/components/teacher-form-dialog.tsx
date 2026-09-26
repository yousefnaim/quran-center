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
import { Checkbox } from "@/components/ui/checkbox";
import { useFormAction } from "@/hooks/use-form-action";
import { createTeacherAction, updateTeacherAction } from "../actions";
import type { TeacherOverview } from "../queries";

type TeacherFormDialogProps = {
  /** Opens the dialog itself; omit when controlling it with `open`/`onOpenChange`. */
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  halaqaOptions: { id: string; name: string }[];
  teacher?: TeacherOverview;
};

export function TeacherFormDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
  halaqaOptions,
  teacher,
}: TeacherFormDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{teacher ? "تعديل بيانات المحفّظ" : "إضافة محفّظ"}</DialogTitle>
          <DialogDescription>
            {teacher ? teacher.full_name : "يدخل المحفّظ إلى النظام برقم هويته وكلمة المرور التي تحددها."}
          </DialogDescription>
        </DialogHeader>
        {open && <TeacherForm teacher={teacher} halaqaOptions={halaqaOptions} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function TeacherForm({
  teacher,
  halaqaOptions,
  onDone,
}: {
  teacher?: TeacherOverview;
  halaqaOptions: { id: string; name: string }[];
  onDone: () => void;
}) {
  const action = teacher ? updateTeacherAction.bind(null, teacher.id) : createTeacherAction;
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="fullName" label="اسم المحفّظ" error={errorFor("fullName")} required className="sm:col-span-2">
          <Input
            id="fullName"
            name="fullName"
            defaultValue={teacher?.full_name}
            autoComplete="off"
            required
            {...invalidProps("fullName", errorFor("fullName"))}
          />
        </FormField>
        <FormField id="nationalId" label="رقم الهوية (اسم المستخدم)" error={errorFor("nationalId")} required>
          <Input
            id="nationalId"
            name="nationalId"
            defaultValue={teacher?.national_id}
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
            defaultValue={teacher?.phone ?? ""}
            dir="ltr"
            placeholder="059xxxxxxx"
            maxLength={13}
            className="tabular text-start"
            {...invalidProps("phone", errorFor("phone"))}
          />
        </FormField>

        {!teacher && (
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

        <Field className="gap-1.5 sm:col-span-2">
          <FieldLabel id="halaqat-label">الحلقات المسندة</FieldLabel>
          <CheckboxList
            name="halaqaIds"
            aria-labelledby="halaqat-label"
            options={halaqaOptions.map((h) => ({ id: h.id, label: h.name }))}
            defaultSelected={teacher?.halaqat.map((h) => h.id)}
            emptyText="لا توجد حلقات بعد، يمكنك ربط المحفّظ لاحقاً."
          />
          <FieldDescription>يمكن للمحفّظ الإشراف على أكثر من حلقة.</FieldDescription>
        </Field>

        {teacher && (
          <label className="flex items-start gap-3 rounded-lg border p-3 sm:col-span-2">
            <Checkbox name="isActive" defaultChecked={teacher.is_active} className="mt-0.5" />
            <span className="text-sm">
              <span className="font-medium">الحساب مفعّل</span>
              <span className="block text-muted-foreground">إلغاء التفعيل يمنع المحفّظ من الدخول دون حذف بياناته.</span>
            </span>
          </label>
        )}
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{teacher ? "حفظ التعديلات" : "إنشاء الحساب"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
