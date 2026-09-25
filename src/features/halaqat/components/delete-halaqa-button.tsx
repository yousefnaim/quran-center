"use client";

import { useRouter } from "next/navigation";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteHalaqaAction } from "../actions";

type Props = { halaqaId: string; halaqaName: string; hasStudents: boolean; trigger: React.ReactNode };

export function DeleteHalaqaButton({ halaqaId, halaqaName, hasStudents, trigger }: Props) {
  const router = useRouter();

  return (
    <ConfirmDialog
      title="حذف الحلقة"
      description={
        hasStudents ? (
          <>
            لا يمكن حذف <strong className="text-foreground">{halaqaName}</strong> وفيها طلاب. انقل الطلاب إلى حلقة أخرى
            أولاً.
          </>
        ) : (
          <>
            سيتم حذف <strong className="text-foreground">{halaqaName}</strong> وإلغاء إسناد محفّظيها.
          </>
        )
      }
      onConfirm={async () => {
        const result = await deleteHalaqaAction(halaqaId);
        if (result.ok) router.replace("/admin/halaqat");
        return result;
      }}
      trigger={trigger}
    />
  );
}
