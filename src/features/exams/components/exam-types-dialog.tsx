"use client";

import { PencilIcon, PlusIcon, PowerIcon, PowerOffIcon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormField, invalidProps } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/hooks/use-form-action";
import { EXAM_SCOPE_LABELS, EXAM_SCOPE_VALUES } from "@/lib/labels";
import { createExamTypeAction, deleteExamTypeAction, setExamTypeActiveAction, updateExamTypeAction } from "../actions";
import type { ExamScope, ExamTypeItem } from "../types";
import { formatRecordCount } from "../format";
import { ExamScopeBadge } from "./exam-badges";

const SCOPE_HINTS: Record<ExamScope, string> = {
  juz: "يُحدَّد لكل طالب عدد الأجزاء التي يُختبر فيها.",
  tajweed: "يرتبط كل سجل بإحدى دورات الأحكام.",
  general: "يُكتب المقرّر نصاً حراً لكل طالب.",
};

/** «لا سجلات»، «سجلان»، «5 سجلات» — digits stay left-to-right and tabular. */
function RecordCount({ count }: { count: number }) {
  if (count < 3) return <>{formatRecordCount(count)}</>;
  return (
    <>
      <span dir="ltr" className="tabular">
        {count}
      </span>{" "}
      {formatRecordCount(count).replace(/^d+s/, "")}
    </>
  );
}

export function ExamTypesDialog({ types, trigger }: { types: ExamTypeItem[]; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ExamTypeItem | "new" | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setEditing(null);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editing === "new" ? "نوع اختبار جديد" : editing ? "تعديل نوع الاختبار" : "أنواع الاختبارات"}
          </DialogTitle>
          <DialogDescription>
            {editing && editing !== "new" ? editing.name : "حدّد مجال كل نوع وعلامة النجاح فيه."}
          </DialogDescription>
        </DialogHeader>

        {editing ? (
          <ExamTypeForm type={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />
        ) : (
          <div className="grid gap-4">
            {types.length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                لا توجد أنواع بعد. أضف مثلاً «الاختبار المركزي» بمجال الأجزاء.
              </p>
            ) : (
              <ul className="divide-y rounded-xl ring-1 ring-border">
                {types.map((type) => (
                  <ExamTypeRow key={type.id} type={type} onEdit={() => setEditing(type)} />
                ))}
              </ul>
            )}
            <Button variant="gold" className="justify-self-start" onClick={() => setEditing("new")}>
              <PlusIcon data-icon="inline-start" />
              نوع جديد
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ExamTypeRow({ type, onEdit }: { type: ExamTypeItem; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();

  function toggleActive() {
    startTransition(async () => {
      const result = await setExamTypeActiveAction(type.id, !type.is_active);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {type.name}
          <ExamScopeBadge scope={type.scope} />
          {!type.is_active && <Badge variant="secondary">معطّل</Badge>}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          علامة النجاح{" "}
          <span dir="ltr" className="tabular font-semibold text-foreground">
            {type.pass_mark}
          </span>{" "}
          · <RecordCount count={type.record_count} />
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" aria-label={`تعديل ${type.name}`} onClick={onEdit}>
          <PencilIcon />
        </Button>
        {(type.record_count > 0 || !type.is_active) && (
          <Button variant="ghost" size="sm" disabled={pending} onClick={toggleActive}>
            {pending ? (
              <Spinner aria-hidden />
            ) : type.is_active ? (
              <PowerOffIcon data-icon="inline-start" />
            ) : (
              <PowerIcon data-icon="inline-start" />
            )}
            {type.is_active ? "تعطيل" : "تفعيل"}
          </Button>
        )}
        {type.record_count === 0 && (
          <ConfirmDialog
            title="حذف نوع الاختبار"
            description={
              <>
                سيتم حذف <strong className="text-foreground">{type.name}</strong> نهائياً.
              </>
            }
            onConfirm={() => deleteExamTypeAction(type.id)}
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label={`حذف ${type.name}`}
              >
                <Trash2Icon />
              </Button>
            }
          />
        )}
      </div>
    </li>
  );
}

function ExamTypeForm({ type, onDone }: { type?: ExamTypeItem; onDone: () => void }) {
  const action = type ? updateExamTypeAction.bind(null, type.id) : createExamTypeAction;
  const { onSubmit, pending, errorFor } = useFormAction(action, { onSuccess: onDone });
  const [scope, setScope] = useState<ExamScope>(type?.scope ?? "juz");
  const scopeLocked = (type?.record_count ?? 0) > 0;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <FormField id="exam-type-name" label="اسم النوع" error={errorFor("name")} required className="sm:col-span-2">
        <Input
          id="exam-type-name"
          name="name"
          defaultValue={type?.name}
          placeholder="مثال: الاختبار المركزي"
          autoComplete="off"
          maxLength={80}
          {...invalidProps("exam-type-name", errorFor("name"))}
        />
      </FormField>

      <FormField
        id="exam-type-scope"
        label="المجال"
        error={errorFor("scope")}
        description={scopeLocked ? "لا يمكن تغيير المجال لوجود سجلات لهذا النوع." : SCOPE_HINTS[scope]}
        required
      >
        <input type="hidden" name="scope" value={scope} />
        <Select value={scope} onValueChange={(v) => setScope(v as ExamScope)} disabled={scopeLocked}>
          <SelectTrigger id="exam-type-scope" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXAM_SCOPE_VALUES.map((value) => (
              <SelectItem key={value} value={value}>
                {EXAM_SCOPE_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <FormField id="exam-type-pass" label="علامة النجاح (من 100)" error={errorFor("passMark")} required>
        <Input
          id="exam-type-pass"
          name="passMark"
          inputMode="numeric"
          dir="ltr"
          className="tabular"
          defaultValue={type?.pass_mark ?? 60}
          {...invalidProps("exam-type-pass", errorFor("passMark"))}
        />
      </FormField>

      <FormField
        id="exam-type-description"
        label="وصف (اختياري)"
        error={errorFor("description")}
        className="sm:col-span-2"
      >
        <Textarea
          id="exam-type-description"
          name="description"
          rows={2}
          maxLength={300}
          defaultValue={type?.description ?? ""}
          {...invalidProps("exam-type-description", errorFor("description"))}
        />
      </FormField>

      <DialogFooter className="sm:col-span-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          رجوع
        </Button>
        <SubmitButton pending={pending}>{type ? "حفظ التعديلات" : "إضافة النوع"}</SubmitButton>
      </DialogFooter>
    </form>
  );
}
