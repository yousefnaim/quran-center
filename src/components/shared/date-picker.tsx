"use client";

import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { arEG } from "react-day-picker/locale";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** `YYYY-MM-DD` ↔ a local Date, so the picked day never shifts with the time zone. */
function fromIso(value: string | undefined): Date | undefined {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : undefined;
}

const longDate = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

type DatePickerProps = {
  id: string;
  /** Form field name; the value is posted as `YYYY-MM-DD`. */
  name: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  max?: string;
  placeholder?: string;
  className?: string;
} & Pick<React.AriaAttributes, "aria-invalid" | "aria-describedby">;

/** Arabic calendar in a popover (week starts on Saturday), posting an ISO date through a hidden input. */
export function DatePicker({
  id,
  name,
  defaultValue,
  value: controlledValue,
  onValueChange,
  disabled,
  max,
  placeholder = "اختر التاريخ",
  className,
  ...aria
}: DatePickerProps) {
  const [localValue, setValue] = useState(defaultValue ?? "");
  const value = controlledValue ?? localValue;
  const [open, setOpen] = useState(false);
  const selected = fromIso(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <input type="hidden" name={name} value={value} />
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-between px-3 font-normal aria-invalid:border-destructive",
            !selected && "text-muted-foreground",
            className,
          )}
          {...aria}
        >
          <span className="truncate">{selected ? longDate.format(selected) : placeholder}</span>
          <CalendarIcon className="text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          className="[--cell-size:--spacing(10)]"
          dir="rtl"
          locale={arEG}
          weekStartsOn={6}
          selected={selected}
          disabled={max ? { after: fromIso(max)! } : undefined}
          defaultMonth={selected}
          onSelect={(date) => {
            if (date) {
              const next = toIso(date);
              if (controlledValue === undefined) setValue(next);
              onValueChange?.(next);
            }
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
