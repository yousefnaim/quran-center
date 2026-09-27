"use client";

import { useRouter } from "next/navigation";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteCourseAction } from "../actions";

type Props = { courseId: string; courseName: string; studentCount: number; trigger: React.ReactNode };

export function DeleteCourseButton({ courseId, courseName, studentCount, trigger }: Props) {
  const router = useRouter();

  return (
    <ConfirmDialog
      title="حذف الدورة"
      description={
        <>
          سيتم حذف <strong className="text-foreground">{courseName}</strong>
          {studentCount > 0 && ` مع تسجيل ${studentCount} طالب وسجل حضورهم فيها`}. يبقى الطلاب في المركز وحلقاتهم. لا
          يمكن التراجع عن هذا الإجراء.
        </>
      }
      onConfirm={async () => {
        const result = await deleteCourseAction(courseId);
        if (result.ok) router.replace("/admin/tajweed");
        return result;
      }}
      trigger={trigger}
    />
  );
}
