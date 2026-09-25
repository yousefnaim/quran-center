"use client";

import { CheckIcon, XIcon } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/hooks/use-form-action";
import { approveRegistrationAction, rejectRegistrationAction } from "../actions";

const NO_HALAQA = "none";

type ReviewProps = { requestId: string; applicantName: string };

export function ApproveDialog({
  requestId,
  applicantName,
  halaqaOptions,
}: ReviewProps & { halaqaOptions: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [halaqaId, setHalaqaId] = useState(halaqaOptions[0]?.id ?? NO_HALAQA);
  const { onSubmit, pending, errorFor } = useFormAction(approveRegistrationAction.bind(null, requestId), {
    onSuccess: () => setOpen(false),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <CheckIcon data-icon="inline-start" />
          اعتماد
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>اعتماد الطالب</DialogTitle>
          <DialogDescription>
            سيُضاف <strong className="text-foreground">{applicantName}</strong> إلى قائمة الطلاب ويتمكن من الدخول برقم
            هويته.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate>
          <FormField id={`halaqa-${requestId}`} label="الحلقة" error={errorFor("halaqaId")}>
            <input type="hidden" name="halaqaId" value={halaqaId === NO_HALAQA ? "" : halaqaId} />
            <Select value={halaqaId} onValueChange={setHalaqaId}>
              <SelectTrigger id={`halaqa-${requestId}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_HALAQA}>بدون حلقة (تحديد لاحقاً)</SelectItem>
                {halaqaOptions.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              إلغاء
            </Button>
            <SubmitButton pending={pending}>اعتماد وإضافة</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RejectDialog({ requestId, applicantName }: ReviewProps) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, errorFor } = useFormAction(rejectRegistrationAction.bind(null, requestId), {
    onSuccess: () => setOpen(false),
  });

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
          <DialogTitle>رفض الطلب</DialogTitle>
          <DialogDescription>
            سيرى <strong className="text-foreground">{applicantName}</strong> سبب الرفض عند محاولة الدخول، ويمكنه إعادة
            التقديم.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate>
          <FormField id={`reason-${requestId}`} label="سبب الرفض (اختياري)" error={errorFor("reason")}>
            <Textarea
              id={`reason-${requestId}`}
              name="reason"
              rows={3}
              maxLength={300}
              placeholder="مثال: البيانات غير مكتملة"
              {...invalidProps(`reason-${requestId}`, errorFor("reason"))}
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
