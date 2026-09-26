import { ExternalLinkIcon } from "lucide-react";
import { siFacebook, siInstagram, type SimpleIcon } from "simple-icons";

import { BrandIcon } from "@/components/shared/brand-icon";
import { CENTER_SOCIAL_LINKS } from "@/lib/site";
import { cn } from "@/lib/utils";

const LINKS: { name: string; url: string; handle: string; icon: SimpleIcon; tile: string }[] = [
  {
    name: "إنستغرام",
    ...CENTER_SOCIAL_LINKS.instagram,
    icon: siInstagram,
    tile: "bg-linear-to-tr from-instagram-from via-instagram-via to-instagram-to",
  },
  {
    name: "فيسبوك",
    ...CENTER_SOCIAL_LINKS.facebook,
    icon: siFacebook,
    tile: "bg-facebook",
  },
];

/** "Follow the center" card with the center's Instagram and Facebook pages. */
export function CenterSocialLinks({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="center-social-title"
      className={cn("rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border", className)}
    >
      <h2 id="center-social-title" className="font-semibold">
        تابع المركز
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">أخبار المركز ومسابقاته وفعالياته أولاً بأول.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {LINKS.map((link) => (
          <li key={link.name}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 rounded-xl p-3 ring-1 ring-border transition-all hover:-translate-y-0.5 hover:bg-muted/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span
                className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-white shadow-xs", link.tile)}
              >
                <BrandIcon icon={link.icon} className="size-6" />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block font-semibold">{link.name}</span>
                <span dir="auto" className="block truncate text-sm text-muted-foreground">
                  {link.handle}
                </span>
              </span>
              <ExternalLinkIcon
                className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                aria-hidden
              />
              <span className="sr-only">(يفتح في نافذة جديدة)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
