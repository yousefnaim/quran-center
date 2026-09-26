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
import { resetTeacherPasswordAction } from "../actions";

export function ResetPasswordDialog({
  teacherId,
  teacherName,
  trigger,
}: {
  teacherId: string;
  teacherName: string;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تعيين كلمة مرور جديدة</DialogTitle>
          <DialogDescription>{teacherName}</DialogDescription>
        </DialogHeader>
        {open && <ResetForm teacherId={teacherId} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ResetForm({ teacherId, onDone }: { teacherId: string; onDone: () => void }) {
  const { onSubmit, pending, errorFor } = useFormAction(resetTeacherPasswordAction.bind(null, teacherId), {
    onSuccess: onDone,
  });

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
