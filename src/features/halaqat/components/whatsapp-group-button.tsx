import { ExternalLinkIcon } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { BrandIcon } from "@/components/shared/brand-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type WhatsAppGroupButtonProps = {
  url: string;
  label?: string;
  size?: React.ComponentProps<typeof Button>["size"];
  className?: string;
};

/** Opens a halaqa's WhatsApp group invite in a new tab. */
export function WhatsAppGroupButton({ url, label = "قروب الواتساب", size, className }: WhatsAppGroupButtonProps) {
  return (
    <Button
      asChild
      size={size}
      className={cn("bg-whatsapp text-whatsapp-foreground shadow-xs hover:bg-whatsapp/90", className)}
    >
      <a href={url} target="_blank" rel="noopener noreferrer">
        <BrandIcon icon={siWhatsapp} className="size-4" />
        {label}
        <ExternalLinkIcon data-icon="inline-end" className="opacity-80" />
        <span className="sr-only">(يفتح في نافذة جديدة)</span>
      </a>
    </Button>
  );
}
