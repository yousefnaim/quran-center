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
import { useFormAction } from "@/hooks/use-form-action";
import type { ActionResult } from "@/lib/action-result";

type ResetAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

/** Sets a new password for a staff account (teacher or supervisor) through the bound `action`. */
export function ResetPasswordDialog({
  name,
  action,
  trigger,
}: {
  name: string;
  action: ResetAction;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تعيين كلمة مرور جديدة</DialogTitle>
          <DialogDescription>{name}</DialogDescription>
        </DialogHeader>
        {open && <ResetForm action={action} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ResetForm({ action, onDone }: { action: ResetAction; onDone: () => void }) {
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FormField id="new-password" label="كلمة المرور الجديدة" error={errorFor("password")} required>
        <Input
          id="new-password"
          name="password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          type="text"
          dir="ltr"
          className="text-start"
          autoComplete="new-password"
          required
          {...invalidProps("new-password", errorFor("password"))}
        />
      </FormField>
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending}>تعيين</SubmitButton>
      </DialogFooter>
    </form>
  );
}
