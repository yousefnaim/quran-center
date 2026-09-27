"use client";

import { SearchIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormAction } from "@/hooks/use-form-action";
import { STAGE_LABELS, STAGE_VALUES } from "@/lib/labels";
import { normalizeDigits } from "@/lib/national-id";
import { enrollStudentsAction } from "../actions";
import type { EnrollableStudent } from "../queries";

const ALL = "all";
const VISIBLE_LIMIT = 200;

type Props = { courseId: string; courseName: string; students: EnrollableStudent[]; trigger: React.ReactNode };

export function EnrollStudentsDialog({ courseId, courseName, students, trigger }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>إضافة طلاب إلى الدورة</DialogTitle>
          <DialogDescription>{courseName}</DialogDescription>
        </DialogHeader>
        {open && <EnrollForm courseId={courseId} students={students} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function EnrollForm({
  courseId,
  students,
  onDone,
}: {
  courseId: string;
  students: EnrollableStudent[];
  onDone: () => void;
}) {
  const { onSubmit, pending, errorFor } = useFormAction(enrollStudentsAction.bind(null, courseId), {
    onSuccess: onDone,
  });
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState(ALL);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const deferredQuery = useDeferredValue(query);

  const matches = useMemo(() => {
    const q = normalizeDigits(deferredQuery.trim()).toLowerCase();
    return students.filter(
      (s) =>
        (stage === ALL || s.stage === stage) &&
        (!q || s.full_name.toLowerCase().includes(q) || s.national_id.includes(q)),
    );
  }, [students, deferredQuery, stage]);
  const visible = matches.slice(0, VISIBLE_LIMIT);
  const allVisibleSelected = visible.length > 0 && visible.every((s) => selected.has(s.id));

  function toggle(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const s of visible) {
        if (allVisibleSelected) next.delete(s.id);
        else next.add(s.id);
      }
      return next;
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3">
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="studentIds" value={id} />
      ))}

      <div className="flex flex-col gap-2 sm:flex-row">
        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم أو رقم الهوية"
            aria-label="بحث عن طالب"
          />
        </InputGroup>
        <Select value={stage} onValueChange={setStage}>
          <SelectTrigger className="w-full sm:w-36" aria-label="المرحلة">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>كل المراحل</SelectItem>
            {STAGE_VALUES.map((value) => (
              <SelectItem key={value} value={value}>
                {STAGE_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          المحدد: <span className="tabular font-semibold text-foreground">{selected.size}</span>
          {matches.length > VISIBLE_LIMIT && ` · يظهر أول ${VISIBLE_LIMIT} نتيجة، ضيّق البحث`}
        </span>
        {visible.length > 0 && (
          <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={toggleVisible}>
            {allVisibleSelected ? "إلغاء تحديد الظاهرين" : "تحديد الظاهرين"}
          </Button>
        )}
      </div>

      {students.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          كل طلاب المركز مسجّلون في هذه الدورة.
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          لا توجد نتائج مطابقة.
        </p>
      ) : (
        <ScrollArea className="h-72 rounded-lg border bg-card">
          <ul className="divide-y" role="group" aria-label="الطلاب">
            {visible.map((student) => (
              <li key={student.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted/60">
                  <Checkbox
                    checked={selected.has(student.id)}
                    onCheckedChange={(checked) => toggle(student.id, checked === true)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{student.full_name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {student.halaqaName ?? "بدون حلقة"}
                      {student.stage && ` · ${STAGE_LABELS[student.stage]}`}
                    </span>
                  </span>
                  <span dir="ltr" className="tabular text-xs text-muted-foreground">
                    {student.national_id}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </ScrollArea>
      )}

      {errorFor("studentIds") && <p className="text-sm text-destructive">{errorFor("studentIds")}</p>}

      <DialogFooter className="mt-3">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          إلغاء
        </Button>
        <SubmitButton pending={pending} disabled={selected.size === 0}>
          إضافة المحددين{selected.size > 0 && <span className="tabular">({selected.size})</span>}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
