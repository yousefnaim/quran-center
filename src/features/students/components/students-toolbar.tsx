"use client";

import { FilterXIcon, SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { SPONSORSHIP_LABELS, SPONSORSHIP_VALUES, STAGE_LABELS, STAGE_VALUES } from "@/lib/labels";

const ALL = "all";

type StudentsToolbarProps = {
  halaqaOptions?: { id: string; name: string }[];
  /** Include the "without halaqa" filter option (admin only). */
  allowUnassigned?: boolean;
};

/** Search + filters synced to the URL, so pages and exports share the same query. */
export function StudentsToolbar({ halaqaOptions, allowUnassigned = true }: StudentsToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  function update(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== ALL) params.set(key, value);
    else params.delete(key);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function onQueryChange(value: string) {
    setQuery(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => update("q", value.trim() || null), 300);
  }

  useEffect(() => () => clearTimeout(debounce.current), []);

  const hasFilters =
    searchParams.has("q") || searchParams.has("halaqa") || searchParams.has("sponsorship") || searchParams.has("stage");

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 shadow-soft ring-1 ring-border sm:flex-row sm:flex-wrap sm:items-center">
      <InputGroup className="sm:max-w-sm sm:flex-1">
        <InputGroupInput
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="ابحث بالاسم أو رقم الهوية…"
          aria-label="بحث"
        />
        <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
      </InputGroup>

      {halaqaOptions && (
        <Select value={searchParams.get("halaqa") ?? ALL} onValueChange={(v) => update("halaqa", v)}>
          <SelectTrigger className="w-full sm:w-52" aria-label="الحلقة">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>كل الحلقات</SelectItem>
            {allowUnassigned && <SelectItem value="none">بدون حلقة</SelectItem>}
            {halaqaOptions.map((h) => (
              <SelectItem key={h.id} value={h.id}>
                {h.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={searchParams.get("sponsorship") ?? ALL} onValueChange={(v) => update("sponsorship", v)}>
        <SelectTrigger className="w-full sm:w-40" aria-label="الكفالة">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>كل حالات الكفالة</SelectItem>
          {SPONSORSHIP_VALUES.map((value) => (
            <SelectItem key={value} value={value}>
              {value === "none" ? "بدون كفالة" : SPONSORSHIP_LABELS[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={searchParams.get("stage") ?? ALL} onValueChange={(v) => update("stage", v)}>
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

      {hasFilters && (
        <Button
          variant="ghost"
          onClick={() => {
            setQuery("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
        >
          <FilterXIcon data-icon="inline-start" />
          مسح الفلاتر
        </Button>
      )}
    </div>
  );
}
