"use client";

import { FormField, invalidProps } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFormAction } from "@/hooks/use-form-action";
import { submitRegistrationAction } from "../actions";

export function RegistrationForm({ nationalId }: { nationalId: string }) {
  const { onSubmit, pending, errorFor } = useFormAction(submitRegistrationAction, { toastOnSuccess: false });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FieldGroup className="gap-4">
        <FormField id="reg-national-id" label="رقم الهوية">
          <Input id="reg-national-id" value={nationalId} readOnly disabled dir="ltr" className="tabular text-start" />
        </FormField>
        <FormField id="reg-full-name" label="الاسم الرباعي" error={errorFor("fullName")} required>
          <Input
            id="reg-full-name"
            name="fullName"
            autoComplete="name"
            placeholder="مثال: أحمد محمد علي حسن"
            required
            {...invalidProps("reg-full-name", errorFor("fullName"))}
          />
        </FormField>
        <FormField id="reg-birth-date" label="تاريخ الميلاد" error={errorFor("birthDate")} required>
          <Input
            id="reg-birth-date"
            name="birthDate"
            type="date"
            max={today}
            dir="ltr"
            className="text-start"
            required
            {...invalidProps("reg-birth-date", errorFor("birthDate"))}
          />
        </FormField>
        <FormField id="reg-guardian-phone" label="رقم هاتف ولي الأمر" error={errorFor("guardianPhone")} required>
          <Input
            id="reg-guardian-phone"
            name="guardianPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="059xxxxxxx"
            maxLength={13}
            className="tabular text-start"
            required
            {...invalidProps("reg-guardian-phone", errorFor("guardianPhone"))}
          />
        </FormField>
      </FieldGroup>
      <SubmitButton pending={pending} pendingLabel="جارٍ الإرسال…" size="lg" className="h-11 w-full text-base">
        إرسال للاعتماد
      </SubmitButton>
    </form>
  );
}
