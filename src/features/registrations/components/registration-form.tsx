"use client";

import { ArrowLeftIcon, ArrowRightIcon, GraduationCapIcon, UsersRoundIcon } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { FormField, invalidProps } from "@/components/shared/form-field";
import { Stepper } from "@/components/shared/stepper";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormAction } from "@/hooks/use-form-action";
import type { ActionResult } from "@/lib/action-result";
import { GUARDIAN_RELATIONS, STAGE_LABELS } from "@/lib/labels";
import { submitRegistrationAction } from "../actions";
import { firstStepWithErrors, REGISTRATION_STEPS, stepErrors } from "../schemas";

const STAGES = ["primary", "preparatory", "secondary"] as const;

export function RegistrationForm({ nationalId }: { nationalId: string }) {
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState("");
  const [clientErrors, setClientErrors] = useState<Record<string, string[]>>({});
  const formRef = useRef<HTMLFormElement>(null);

  // Server errors in an earlier step send the student back to it.
  async function submit(prev: ActionResult | null, formData: FormData) {
    const result = await submitRegistrationAction(prev, formData);
    if (!result.ok) {
      const errorStep = firstStepWithErrors(result.fieldErrors);
      if (errorStep >= 0) goTo(errorStep);
    }
    return result;
  }
  const { onSubmit, pending, errorFor: serverErrorFor } = useFormAction(submit, { toastOnSuccess: false });
  const errorFor = (name: string) => clientErrors[name]?.[0] ?? serverErrorFor(name);
  const today = new Date().toISOString().slice(0, 10);

  function goTo(next: number) {
    setStep(next);
    // Focus the first control of the new step once it is visible.
    requestAnimationFrame(() => {
      formRef.current
        ?.querySelector<HTMLElement>(
          `[data-step="${next}"] input:not([type=hidden]):not([readonly]), [data-step="${next}"] button[role=combobox]`,
        )
        ?.focus();
    });
  }

  function next() {
    if (!formRef.current) return;
    const errors = stepErrors(new FormData(formRef.current), step);
    setClientErrors(errors);
    if (Object.keys(errors).length === 0) goTo(step + 1);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const isLastStep = step === REGISTRATION_STEPS.length - 1;
    if (!isLastStep) {
      // Enter on an earlier step advances instead of submitting.
      event.preventDefault();
      next();
      return;
    }
    const errors = stepErrors(new FormData(event.currentTarget), step);
    setClientErrors(errors);
    if (Object.keys(errors).length > 0) {
      event.preventDefault();
      return;
    }
    onSubmit(event);
  }

  const field = (name: string, label: string, props: React.ComponentProps<typeof Input> = {}, description?: string) => (
    <FormField id={`reg-${name}`} label={label} error={errorFor(name)} description={description} required>
      <Input
        id={`reg-${name}`}
        name={name}
        autoComplete="off"
        required
        {...props}
        {...invalidProps(`reg-${name}`, errorFor(name))}
      />
    </FormField>
  );
  const ltr = { dir: "ltr", className: "tabular text-start" } as const;

  return (
    <div className="space-y-6">
      <Stepper steps={REGISTRATION_STEPS} current={step} />

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
        <section data-step={0} hidden={step !== 0} className="animate-fade-up space-y-4">
          <StepHeading icon={<GraduationCapIcon />} title="معلومات الطالب" hint="كما هي في الهوية" />
          <FormField id="reg-national-id" label="رقم الهوية">
            <Input id="reg-national-id" value={nationalId} readOnly disabled {...ltr} />
          </FormField>
          {field("fullName", "الاسم الرباعي", { autoComplete: "name", placeholder: "مثال: أحمد محمد علي حسن" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("birthDate", "تاريخ الميلاد", { type: "date", max: today, dir: "ltr", className: "text-start" })}
            <FormField id="reg-stage" label="المرحلة الدراسية" error={errorFor("stage")} required>
              <input type="hidden" name="stage" value={stage} />
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger id="reg-stage" className="w-full" {...invalidProps("reg-stage", errorFor("stage"))}>
                  <SelectValue placeholder="اختر المرحلة" />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {STAGE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
        </section>

        <section data-step={1} hidden={step !== 1} className="animate-fade-up space-y-4">
          <StepHeading icon={<UsersRoundIcon />} title="معلومات ولي الأمر" hint="للتواصل بخصوص الطالب" />
          {field("guardianName", "اسم ولي الأمر", { placeholder: "الاسم الرباعي لولي الأمر" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("guardianNationalId", "هوية ولي الأمر", {
              inputMode: "numeric",
              maxLength: 9,
              placeholder: "000000000",
              ...ltr,
            })}
            {field("guardianRelation", "صلة القرابة", { list: "reg-relations", placeholder: "مثال: والده" })}
            <datalist id="reg-relations">
              {GUARDIAN_RELATIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
          {field(
            "guardianPhone",
            "رقم جوال ولي الأمر",
            { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 13, placeholder: "059xxxxxxx", ...ltr },
            "يبدأ بـ 059 أو 056 (10 أرقام) أو 970/972 (12 رقماً)",
          )}
        </section>

        <div className="flex items-center gap-3">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11"
              onClick={() => goTo(step - 1)}
              disabled={pending}
            >
              <ArrowRightIcon data-icon="inline-start" />
              السابق
            </Button>
          )}
          {step < REGISTRATION_STEPS.length - 1 ? (
            <Button type="submit" size="lg" className="h-11 flex-1 text-base">
              التالي
              <ArrowLeftIcon data-icon="inline-end" />
            </Button>
          ) : (
            <SubmitButton pending={pending} pendingLabel="جارٍ الإرسال…" size="lg" className="h-11 flex-1 text-base">
              إرسال للاعتماد
            </SubmitButton>
          )}
        </div>
      </form>
    </div>
  );
}

function StepHeading({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="flex items-center gap-3 border-b pb-3">
      <span className="grid size-9 place-items-center rounded-lg bg-secondary text-primary [&_svg]:size-4">{icon}</span>
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}
