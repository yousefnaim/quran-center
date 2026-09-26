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
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/hooks/use-form-action";
import { createHalaqaAction, updateHalaqaAction } from "../actions";
import type { HalaqaOverview } from "../queries";

type HalaqaFormDialogProps = {
  trigger: React.ReactNode;
  teacherOptions: { id: string; full_name: string }[];
  halaqa?: HalaqaOverview;
};

export function HalaqaFormDialog({ trigger, teacherOptions, halaqa }: HalaqaFormDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{halaqa ? "تعديل الحلقة" : "حلقة جديدة"}</DialogTitle>
          <DialogDescription>{halaqa ? halaqa.name : "حدّد اسم الحلقة والمحفّظين المسؤولين عنها."}</DialogDescription>
        </DialogHeader>
        {open && <HalaqaForm halaqa={halaqa} teacherOptions={teacherOptions} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function HalaqaForm({
  halaqa,
  teacherOptions,
  onDone,
}: {
  halaqa?: HalaqaOverview;
  teacherOptions: HalaqaFormDialogProps["teacherOptions"];
  onDone: () => void;
}) {
  const action = halaqa ? updateHalaqaAction.bind(null, halaqa.id) : createHalaqaAction;
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });

  // Keep currently assigned (possibly deactivated) teachers selectable.
  const options = [
    ...teacherOptions.map((t) => ({ id: t.id, label: t.full_name })),
    ...(halaqa?.teachers ?? [])
      .filter((t) => !teacherOptions.some((o) => o.id === t.id))
      .map((t) => ({ id: t.id, label: `${t.full_name} (موقوف)` })),
  ];

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4">
        <FormField id="name" label="اسم الحلقة" error={errorFor("name")} required>
          <Input
            id="name"
            name="name"
            defaultValue={halaqa?.name}
            placeholder="مثال: حلقة علي بن أبي طالب"
            autoComplete="off"
            required
            {...invalidProps("name", errorFor("name"))}
          />
        </FormField>

        <Field className="gap-1.5">
          <FieldLabel id="teachers-label">المحفّظون</FieldLabel>
          <CheckboxList
            name="teacherIds"
            aria-labelledby="teachers-label"
            options={options}
            defaultSelected={halaqa?.teachers.map((t) => t.id)}
            emptyText="لا يوجد محفّظون بعد. أضفهم من صفحة المحفّظين ثم اربطهم هنا."
          />
          <FieldDescription>يمكن اختيار أكثر من محفّظ للحلقة الواحدة.</FieldDescription>
        </Field>

        <FormField
          id="whatsappUrl"
          label="رابط قروب الواتساب"
          error={errorFor("whatsappUrl")}
          description="من واتساب: معلومات المجموعة ← دعوة عبر رابط ← نسخ الرابط. يظهر لطلاب الحلقة ومحفّظيها."
        >
          <Input
            id="whatsappUrl"
            name="whatsappUrl"
            type="url"
            inputMode="url"
            dir="ltr"
            defaultValue={halaqa?.whatsapp_url ?? ""}
            placeholder="https://chat.whatsapp.com/..."
            autoComplete="off"
            className="text-start"
            {...invalidProps("whatsappUrl", errorFor("whatsappUrl"))}
          />
        </FormField>

        <FormField id="notes" label="ملاحظات" error={errorFor("notes")}>
          <Textarea
            id="notes"
            name="notes"
            defaultValue={halaqa?.notes ?? ""}
            rows={3}
            placeholder="مثل: وقت الحلقة أو المكان (اختياري)"
            {...invalidProps("notes", errorFor("notes"))}
          />
        </FormField>
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>{halaqa ? "حفظ التعديلات" : "إضافة الحلقة"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
