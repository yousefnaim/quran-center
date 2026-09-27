"use client";

import { ClockIcon } from "lucide-react";
import { useState } from "react";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";

const FIRST_HOUR = 6;
const STEP_MINUTES = 15;

/** Every 15 minutes from 6:00 ص to 11:45 م, as `HH:MM`. */
const SLOTS = Array.from({ length: ((24 - FIRST_HOUR) * 60) / STEP_MINUTES }, (_, i) => {
  const minutes = FIRST_HOUR * 60 + i * STEP_MINUTES;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

const PERIODS = [
  { label: "صباحاً", includes: (slot: string) => slot < "12:00" },
  { label: "مساءً", includes: (slot: string) => slot >= "12:00" },
];

type TimePickerProps = {
  id: string;
  /** Form field name; the value is posted as `HH:MM`. */
  name: string;
  /** `HH:MM` or `HH:MM:SS`. */
  defaultValue?: string;
  placeholder?: string;
  className?: string;
} & Pick<React.AriaAttributes, "aria-invalid" | "aria-describedby">;

/** One dropdown of Arabic 12-hour times, instead of the browser's time input. */
export function TimePicker({
  id,
  name,
  defaultValue,
  placeholder = "اختر الوقت",
  className,
  ...aria
}: TimePickerProps) {
  const [value, setValue] = useState(defaultValue?.slice(0, 5) ?? "");
  // Keep a saved time that is off the 15-minute grid selectable.
  const slots = value && !SLOTS.includes(value) ? [...SLOTS, value].sort() : SLOTS;

  return (
    <>
      <input type="hidden" name={name} value={value} />
      <Select value={value || undefined} onValueChange={setValue}>
        <SelectTrigger id={id} className={cn("w-full", className)} {...aria}>
          <ClockIcon className="text-muted-foreground" aria-hidden />
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {PERIODS.map((period) => (
            <SelectGroup key={period.label}>
              <SelectLabel>{period.label}</SelectLabel>
              {slots.filter(period.includes).map((slot) => (
                <SelectItem key={slot} value={slot}>
                  <span className="tabular">{formatClock(slot)}</span>
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
