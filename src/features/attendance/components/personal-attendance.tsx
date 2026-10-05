"use client";

import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  CheckCheckIcon,
  ClockIcon,
  CircleXIcon,
  HeartHandshakeIcon,
} from "lucide-react";
import { useState } from "react";
import { DatePicker } from "@/components/shared/date-picker";
import { FormField } from "@/components/shared/form-field";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { formatDate, formatNumber } from "@/lib/format";
import { MARKS, MARK_LABELS, type Mark } from "../schemas";
import {
  attendanceWeekday,
  filterPersonalAttendance,
  personalAttendanceCounts,
  type PersonalAttendance,
} from "../personal-history";
import { AttendanceSelect } from "./attendance-select";

const ICONS = { present: CheckCheckIcon, absent: CircleXIcon, late: ClockIcon, excused: HeartHandshakeIcon };
const BADGES = { present: "success", absent: "destructive", late: "warning", excused: "secondary" } as const;
const TONES = { present: "success", absent: "muted", late: "warning", excused: "brand" } as const;

export function PersonalAttendanceHistory({ rows, role }: { rows: PersonalAttendance[]; role: "student" | "teacher" }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("all");
  const [limit, setLimit] = useState(20);
  const invalidRange = !!from && !!to && from > to;
  const period = filterPersonalAttendance(rows, from, to, "all");
  const filtered = filterPersonalAttendance(period, "", "", status);
  const counts = personalAttendanceCounts(period);
  function changeFilter(set: (value: string) => void, value: string) {
    set(value);
    setLimit(20);
  }
  return (
    <section id="my-attendance" className="scroll-mt-6 space-y-4" aria-labelledby="my-attendance-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="my-attendance-title" className="flex items-center gap-2 text-lg font-semibold">
            <CalendarCheckIcon className="size-5 text-primary" aria-hidden />
            {role === "student" ? "حضوري في الحلقة" : "حضوري في المركز"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">تابع أيام حضورك وغيابك وتأخرك واعتذارك بعد اعتماد الكشف.</p>
        </div>
        <Badge variant="outline">{formatNumber(period.length)} تسجيل في الفترة</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="ملخص حضوري خلال الفترة">
        {MARKS.map((mark) => (
          <StatCard
            key={mark}
            label={MARK_LABELS[mark]}
            value={formatNumber(counts[mark])}
            icon={ICONS[mark]}
            tone={TONES[mark]}
          />
        ))}
      </div>
      <div className="space-y-4 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border sm:p-5">
        <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
          <FormField id="my-attendance-from" label="من تاريخ">
            <DatePicker
              id="my-attendance-from"
              name="personal-from"
              value={from}
              onValueChange={(v) => changeFilter(setFrom, v)}
              placeholder="كل التواريخ"
            />
          </FormField>
          <FormField id="my-attendance-to" label="إلى تاريخ">
            <DatePicker
              id="my-attendance-to"
              name="personal-to"
              value={to}
              onValueChange={(v) => changeFilter(setTo, v)}
              placeholder="كل التواريخ"
            />
          </FormField>
          <FormField id="my-attendance-status" label="حالة الحضور">
            <AttendanceSelect
              id="my-attendance-status"
              value={status}
              onValueChange={(v) => changeFilter(setStatus, v)}
              options={[
                { value: "all", label: "كل الحالات" },
                ...MARKS.map((mark) => ({ value: mark, label: MARK_LABELS[mark] })),
              ]}
            />
          </FormField>
          <Button
            type="button"
            variant="ghost"
            disabled={!from && !to && status === "all"}
            onClick={() => {
              setFrom("");
              setTo("");
              setStatus("all");
              setLimit(20);
            }}
          >
            مسح الفلاتر
          </Button>
        </div>
        {invalidRange ? (
          <p role="alert" className="text-sm text-destructive">
            بداية الفترة يجب أن تسبق نهايتها.
          </p>
        ) : filtered.length ? (
          <>
            <p role="status" className="text-xs text-muted-foreground">
              {formatNumber(filtered.length)} تسجيل · الأحدث أولًا
            </p>
            <ul className="divide-y divide-border">
              {filtered.slice(0, limit).map((row) => (
                <AttendanceDay key={row.sheet_id} row={row} role={role} />
              ))}
            </ul>
            {filtered.length > limit && (
              <div className="flex justify-center">
                <Button type="button" variant="outline" onClick={() => setLimit((n) => n + 20)}>
                  عرض المزيد ({formatNumber(filtered.length - limit)})
                </Button>
              </div>
            )}
          </>
        ) : (
          <Empty className="py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarDaysIcon />
              </EmptyMedia>
              <EmptyTitle>{rows.length ? "لا توجد تسجيلات مطابقة" : "لم يُسجل حضورك بعد"}</EmptyTitle>
              <EmptyDescription>
                {rows.length
                  ? "جرّب فترة أخرى أو امسح الفلاتر."
                  : "سيظهر هنا اليوم والتاريخ والحالة عند إكمال كشف حضورك. الأيام دون كشف لا تُحسب غيابًا."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </section>
  );
}

function AttendanceDay({ row, role }: { row: PersonalAttendance; role: "student" | "teacher" }) {
  const mark: Mark = row.status;
  const Icon = ICONS[mark];
  return (
    <li className="flex items-start gap-3 py-4 first:pt-1 last:pb-1 sm:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
        <CalendarDaysIcon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-sm font-semibold">{attendanceWeekday(row.attendance_date)}</p>
          <time dateTime={row.attendance_date} className="tabular text-sm text-muted-foreground">
            {formatDate(row.attendance_date)}
          </time>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {role === "student" ? row.scope_name : "حضور المركز"}
          {row.activity && <> · {row.activity}</>}
        </p>
      </div>
      <Badge variant={BADGES[mark]} className="shrink-0">
        <Icon aria-hidden />
        {MARK_LABELS[mark]}
      </Badge>
    </li>
  );
}
