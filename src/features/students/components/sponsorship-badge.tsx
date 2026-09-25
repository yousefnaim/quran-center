import { Badge } from "@/components/ui/badge";
import { SPONSORSHIP_LABELS } from "@/lib/labels";

const VARIANT = { none: "outline", candidate: "gold", sponsored: "success" } as const;

export function SponsorshipBadge({ value }: { value: keyof typeof SPONSORSHIP_LABELS }) {
  if (value === "none") return <span className="text-muted-foreground">—</span>;
  return <Badge variant={VARIANT[value]}>{SPONSORSHIP_LABELS[value]}</Badge>;
}
