"use client";

import { DatePicker } from "@/components/shared/date-picker";
import { FormField, invalidProps } from "@/components/shared/form-field";
import { TimePicker } from "@/components/shared/time-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WEEKDAY_LABELS, WEEKDAY_ORDER } from "@/lib/labels";

export type ScheduleDefaults = {
  location?: string;
  days?: number[];
  start_time?: string;
  end_time?: string;
  start_date?: string;
  end_date?: string;
  notes?: string | null;
};

/** Weekday toggles posted as repeated `days` fields (0 = Sunday). */
function DaysPicker({ defaultDays = [], error }: { defaultDays?: number[]; error?: string }) {
  return (
    <Field className="gap-1.5 sm:col-span-2" data-invalid={error ? true : undefined}>
      <FieldLabel id="days-label">
        أيام الدورة
        <span className="text-destructive" aria-hidden>
          *
        </span>
      </FieldLabel>
      <div role="group" aria-labelledby="days-label" className="flex flex-wrap gap-2">
        {WEEKDAY_ORDER.map((day) => (
          <label
            key={day}
            className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm transition-colors hover:bg-muted/60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-secondary has-data-[state=checked]:font-medium has-data-[state=checked]:text-primary"
          >
            <Checkbox name="days" value={String(day)} defaultChecked={defaultDays.includes(day)} />
            {WEEKDAY_LABELS[day]}
          </label>
        ))}
      </div>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <FieldDescription>تُسجَّل الجلسات في هذه الأيام فقط.</FieldDescription>
      )}
    </Field>
  );
}

/** Place, weekdays, times and dates of a course — shared by the admin form and teachers' change requests. */
export function ScheduleFields({
  defaults = {},
  errorFor,
}: {
  defaults?: ScheduleDefaults;
  errorFor: (name: string) => string | undefined;
}) {
  return (
    <>
      <FormField id="location" label="المكان" error={errorFor("location")} required className="sm:col-span-2">
        <Input
          id="location"
          name="location"
          defaultValue={defaults.location}
          placeholder="مثال: مصلى المسجد الرئيسي"
          autoComplete="off"
          required
          {...invalidProps("location", errorFor("location"))}
        />
      </FormField>

      <DaysPicker defaultDays={defaults.days} error={errorFor("days")} />

      <FormField id="startTime" label="من الساعة" error={errorFor("startTime")} required>
        <TimePicker
          id="startTime"
          name="startTime"
          defaultValue={defaults.start_time}
          {...invalidProps("startTime", errorFor("startTime"))}
        />
      </FormField>
      <FormField id="endTime" label="إلى الساعة" error={errorFor("endTime")} required>
        <TimePicker
          id="endTime"
          name="endTime"
          defaultValue={defaults.end_time}
          {...invalidProps("endTime", errorFor("endTime"))}
        />
      </FormField>
      <FormField id="startDate" label="تاريخ البداية" error={errorFor("startDate")} required>
        <DatePicker
          id="startDate"
          name="startDate"
          defaultValue={defaults.start_date}
          {...invalidProps("startDate", errorFor("startDate"))}
        />
      </FormField>
      <FormField id="endDate" label="تاريخ النهاية" error={errorFor("endDate")} required>
        <DatePicker
          id="endDate"
          name="endDate"
          defaultValue={defaults.end_date}
          {...invalidProps("endDate", errorFor("endDate"))}
        />
      </FormField>

      <FormField id="notes" label="ملاحظات" error={errorFor("notes")} className="sm:col-span-2">
        <Textarea
          id="notes"
          name="notes"
          defaultValue={defaults.notes ?? ""}
          rows={3}
          placeholder="مثل: المنهج المعتمد أو ما يحضره الطالب (اختياري)"
          {...invalidProps("notes", errorFor("notes"))}
        />
      </FormField>
    </>
  );
}
