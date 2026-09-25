"use client";

import { XIcon } from "lucide-react";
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
import type { ActionResult } from "@/lib/action-result";

type RejectDialogProps = {
  id: string;
  title?: string;
  description: React.ReactNode;
  /** Server Action receiving a `reason` field. */
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
};

/** Reject button + dialog asking for an optional reason shown to the requester. */
export function RejectDialog({ id, title = "رفض الطلب", description, action }: RejectDialogProps) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: () => setOpen(false) });
  const fieldId = `reason-${id}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-destructive hover:text-destructive">
          <XIcon data-icon="inline-start" />
          رفض
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate>
          <FormField id={fieldId} label="سبب الرفض (اختياري)" error={errorFor("reason")}>
            <Textarea
              id={fieldId}
              name="reason"
              rows={3}
              maxLength={300}
              placeholder="مثال: البيانات غير مكتملة"
              {...invalidProps(fieldId, errorFor("reason"))}
            />
          </FormField>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              إلغاء
            </Button>
            <SubmitButton pending={pending} variant="destructive">
              تأكيد الرفض
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
