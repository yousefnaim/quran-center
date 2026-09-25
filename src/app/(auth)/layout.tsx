import Image from "next/image";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { APP_NAME, APP_SUBTITLE } from "@/lib/labels";

/** Split layout: brand panel (desktop) + form column. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="relative flex flex-col">
        <div className="absolute end-4 top-4 z-10">
          <ThemeToggle className="text-white hover:bg-white/10 hover:text-white lg:text-foreground lg:hover:bg-muted lg:hover:text-foreground" />
        </div>

        {/* Mobile brand header */}
        <div className="bg-pattern relative overflow-hidden bg-linear-to-br from-brand-700 via-brand-600 to-brand-800 px-6 pt-10 pb-16 text-center text-white lg:hidden">
          <span className="mx-auto grid size-20 place-items-center rounded-2xl bg-white/95 shadow-lift">
            <Image src="/brand/emblem.png" alt="" width={96} height={52} priority className="h-auto w-14" />
          </span>
          <p className="mt-3 text-lg font-bold">{APP_NAME}</p>
          <p className="text-sm text-gold-200">{APP_SUBTITLE}</p>
        </div>

        <div className="-mt-10 flex flex-1 items-start justify-center px-4 pb-10 lg:mt-0 lg:items-center lg:px-10">
          <div className="w-full max-w-md animate-fade-up">{children}</div>
        </div>
      </main>

      <aside className="bg-pattern relative hidden overflow-hidden bg-linear-to-br from-brand-700 via-brand-600 to-brand-900 lg:block">
        <div className="absolute -start-24 -top-24 size-96 rounded-full bg-gold-400/20 blur-3xl" aria-hidden />
        <div className="absolute -end-16 -bottom-32 size-[28rem] rounded-full bg-brand-300/20 blur-3xl" aria-hidden />
        <div className="relative flex h-full flex-col items-center justify-center p-12 text-center text-white">
          <div className="rounded-[2rem] bg-white/95 p-8 shadow-lift ring-1 ring-white/40 backdrop-blur">
            <Image
              src="/brand/logo-full.png"
              alt={APP_NAME}
              width={320}
              height={221}
              priority
              className="h-auto w-72"
            />
          </div>
          <p className="mt-10 max-w-sm text-2xl leading-relaxed font-semibold text-balance">
            «خيركم من تعلّم القرآن وعلّمه»
          </p>
          <p className="mt-3 max-w-sm text-sm text-brand-100">منصة موحّدة لإدارة الحلقات والمحفّظين ومتابعة الطلاب</p>
        </div>
      </aside>
    </div>
  );
}
