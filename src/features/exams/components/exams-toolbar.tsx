"use client";

import { FilterXIcon, SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ALL = "all";

const STATUS_TABS = [
  { value: ALL, label: "الكل" },
  { value: "candidate", label: "مرشّحون" },
  { value: "passed", label: "ناجحون" },
  { value: "failed", label: "راسبون" },
] as const;

type Option = { id: string; name: string };

/** Status tabs, search and filters synced to the URL. */
export function ExamsToolbar({ typeOptions, halaqaOptions }: { typeOptions: Option[]; halaqaOptions?: Option[] }) {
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

  const hasFilters = ["q", "halaqa", "type", "status"].some((key) => searchParams.has(key));

  return (
    <div className="space-y-3">
      <Tabs value={searchParams.get("status") ?? ALL} onValueChange={(v) => update("status", v)}>
        <TabsList aria-label="حالة الاختبار">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 shadow-soft ring-1 ring-border sm:flex-row sm:flex-wrap sm:items-center">
        <InputGroup className="sm:max-w-sm sm:flex-1">
          <InputGroupInput
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="ابحث باسم الطالب أو رقم الهوية…"
            aria-label="بحث"
          />
          <InputGroupAddon>{pending ? <Spinner /> : <SearchIcon />}</InputGroupAddon>
        </InputGroup>

        <Select value={searchParams.get("type") ?? ALL} onValueChange={(v) => update("type", v)}>
          <SelectTrigger className="w-full sm:w-52" aria-label="نوع الاختبار">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>كل الاختبارات</SelectItem>
            {typeOptions.map((type) => (
              <SelectItem key={type.id} value={type.id}>
                {type.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {halaqaOptions && (
          <Select value={searchParams.get("halaqa") ?? ALL} onValueChange={(v) => update("halaqa", v)}>
            <SelectTrigger className="w-full sm:w-52" aria-label="الحلقة">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>كل الحلقات</SelectItem>
              {halaqaOptions.map((h) => (
                <SelectItem key={h.id} value={h.id}>
                  {h.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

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
    </div>
  );
}
