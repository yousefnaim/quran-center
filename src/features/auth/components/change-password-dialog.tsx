"use client";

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
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useFormAction } from "@/hooks/use-form-action";
import { changePasswordAction } from "../actions";

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export function ChangePasswordDialog({ open, onOpenChange }: Props) {
  const { onSubmit, pending, errorFor, reset } = useFormAction(changePasswordAction, {
    onSuccess: () => onOpenChange(false),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تغيير كلمة المرور</DialogTitle>
          <DialogDescription>أدخل كلمة المرور الحالية ثم الجديدة.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {(
              [
                ["currentPassword", "كلمة المرور الحالية", "current-password"],
                ["newPassword", "كلمة المرور الجديدة", "new-password"],
                ["confirmPassword", "تأكيد كلمة المرور", "new-password"],
              ] as const
            ).map(([name, label, autoComplete]) => (
              <FormField key={name} id={name} label={label} error={errorFor(name)} required>
                <Input
                  id={name}
                  name={name}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  type="password"
                  dir="ltr"
                  autoComplete={autoComplete}
                  required
                  {...invalidProps(name, errorFor(name))}
                />
              </FormField>
            ))}
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <SubmitButton pending={pending}>حفظ</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
