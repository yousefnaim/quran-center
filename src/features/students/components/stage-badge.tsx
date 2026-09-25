import { Badge } from "@/components/ui/badge";
import { STAGE_LABELS } from "@/lib/labels";

export function StageBadge({ value }: { value: keyof typeof STAGE_LABELS | null }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return <Badge variant={value === "dropped_out" ? "destructive" : "secondary"}>{STAGE_LABELS[value]}</Badge>;
}
