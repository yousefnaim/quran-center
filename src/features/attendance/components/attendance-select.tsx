"use client";

import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** Uses the dashboard select, preserving empty optional values in GET forms. */
export function AttendanceSelect({
  id,
  name,
  value,
  defaultValue = "all",
  onValueChange,
  options,
  placeholder,
  disabled,
  className = "w-full",
  label,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  label?: string;
}) {
  const [localValue, setLocalValue] = useState(defaultValue);
  const selected = value ?? localValue;
  return (
    <>
      {name && (
        <input
          type="hidden"
          name={name}
          value={selected === "all" && (name === "halaqa" || name === "role") ? "" : selected}
        />
      )}
      <Select
        dir="rtl"
        value={selected}
        disabled={disabled}
        onValueChange={(next) => {
          if (value === undefined) setLocalValue(next);
          onValueChange?.(next);
        }}
      >
        <SelectTrigger id={id} aria-label={label} className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
