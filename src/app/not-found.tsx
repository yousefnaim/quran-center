import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-[60svh] place-items-center p-6">
      <div className="max-w-sm text-center">
        <p className="tabular text-6xl font-bold text-primary">404</p>
        <h1 className="mt-3 text-xl font-bold">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm text-muted-foreground">ربما تم حذفها أو ليست لديك صلاحية لعرضها.</p>
        <Button asChild className="mt-6">
          <Link href="/">العودة للرئيسية</Link>
        </Button>
      </div>
    </div>
  );
}
