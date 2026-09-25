"use client";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { cancelProfileEditAction } from "../actions";

export function CancelEditButton() {
  return (
    <ConfirmDialog
      title="إلغاء طلب التعديل"
      description="ستبقى بياناتك الحالية كما هي دون تغيير."
      confirmLabel="إلغاء الطلب"
      onConfirm={() => cancelProfileEditAction()}
      trigger={
        <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
          إلغاء الطلب
        </Button>
      }
    />
  );
}
