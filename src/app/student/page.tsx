import { BookOpenTextIcon, LogOutIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { requireRole } from "@/features/auth/session";
import { getOwnStudentRecord } from "@/features/students/queries";
import { APP_NAME, APP_SUBTITLE } from "@/lib/labels";

export const metadata: Metadata = { title: "أهلاً بك" };

export default async function StudentHomePage() {
  const user = await requireRole("student");
  const record = await getOwnStudentRecord(user.id);
  const name = record?.full_name ?? user.fullName;

  return (
    <div className="bg-pattern flex min-h-svh flex-col bg-linear-to-br from-brand-700 via-brand-600 to-brand-900">
      <header className="flex items-center justify-between p-4 text-white">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-white/95 shadow-soft">
            <Image src="/brand/emblem.png" alt="" width={32} height={18} className="h-auto w-8" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">{APP_NAME}</p>
            <p className="text-xs text-gold-200">{APP_SUBTITLE}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 [&_button]:text-white [&_button:hover]:bg-white/10">
          <ThemeToggle />
          <form action={logoutAction}>
            <Button variant="ghost" size="sm">
              <LogOutIcon data-icon="inline-start" />
              خروج
            </Button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-lg animate-fade-up rounded-[2rem] bg-card p-8 text-center shadow-lift ring-1 ring-white/20 sm:p-10">
          <Image src="/brand/emblem.png" alt="" width={120} height={65} priority className="mx-auto h-auto w-28" />
          <p className="mt-6 text-sm font-medium text-gold-700 dark:text-gold-300">السلام عليكم ورحمة الله</p>
          <h1 className="mt-2 text-3xl leading-snug font-bold text-balance text-foreground">أهلاً بك يا {name}</h1>
          <p className="mx-auto mt-4 max-w-sm leading-relaxed text-pretty text-muted-foreground">
            يسعدنا انضمامك إلى {APP_NAME}. نسأل الله أن يجعلك من أهل القرآن الذين هم أهل الله وخاصّته.
          </p>

          {record?.halaqa?.name && (
            <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm text-secondary-foreground">
              <BookOpenTextIcon className="size-4" aria-hidden />
              <span>{record.halaqa.name}</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
