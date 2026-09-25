import { CircleCheckBigIcon, HourglassIcon, TriangleAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { leaveRegistrationAction } from "@/features/registrations/actions";
import { RegistrationForm } from "@/features/registrations/components/registration-form";
import { getLatestRegistration } from "@/features/registrations/queries";
import { readRegistrationNationalId } from "@/features/registrations/registration-cookie";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "تسجيل طالب جديد" };

function StatusCard({
  icon,
  tone,
  title,
  description,
  actionLabel,
}: {
  icon: React.ReactNode;
  tone: string;
  title: string;
  description: React.ReactNode;
  actionLabel: string;
}) {
  return (
    <Card className="shadow-lift">
      <CardHeader className="items-center text-center">
        <span className={`mx-auto mb-2 grid size-16 place-items-center rounded-2xl ${tone}`}>{icon}</span>
        <CardTitle className="text-xl font-bold">{title}</CardTitle>
        <CardDescription className="leading-relaxed text-balance">{description}</CardDescription>
      </CardHeader>
      <CardFooter className="justify-center border-t bg-muted/40 py-4">
        <form action={leaveRegistrationAction}>
          <Button variant="outline">{actionLabel}</Button>
        </form>
      </CardFooter>
    </Card>
  );
}

export default async function RegisterPage() {
  const nationalId = await readRegistrationNationalId();
  if (!nationalId) redirect("/login");

  const latest = await getLatestRegistration(nationalId);

  if (latest?.status === "pending") {
    return (
      <StatusCard
        icon={<HourglassIcon className="size-8" />}
        tone="bg-warning/20 text-warning-foreground dark:text-warning"
        title="طلبك بانتظار الاعتماد"
        description={
          <>
            استلمنا بيانات <strong className="text-foreground">{latest.full_name}</strong> بتاريخ{" "}
            {formatDateTime(latest.created_at)}. ستتمكن من الدخول برقم هويتك فور اعتماد الإدارة للطلب.
          </>
        }
        actionLabel="العودة لصفحة الدخول"
      />
    );
  }

  if (latest?.status === "approved") {
    return (
      <StatusCard
        icon={<CircleCheckBigIcon className="size-8" />}
        tone="bg-success/12 text-success"
        title="تم اعتماد طلبك"
        description="يمكنك الآن الدخول برقم هويتك من تبويب الطالب."
        actionLabel="الذهاب لتسجيل الدخول"
      />
    );
  }

  return (
    <Card className="shadow-lift">
      <CardHeader>
        <CardTitle className="text-xl font-bold">تسجيل طالب جديد</CardTitle>
        <CardDescription>
          رقم الهوية غير مسجّل لدينا. عبّئ بياناتك وسيتم إرسالها لإدارة المركز للاعتماد.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {latest?.status === "rejected" && (
          <div className="flex gap-3 rounded-xl bg-destructive/8 p-4 text-sm text-destructive ring-1 ring-destructive/20">
            <TriangleAlertIcon className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">تم رفض طلبك السابق</p>
              {latest.rejection_reason && <p className="mt-1 text-destructive/90">السبب: {latest.rejection_reason}</p>}
              <p className="mt-1 text-destructive/90">يمكنك تصحيح البيانات وإعادة الإرسال.</p>
            </div>
          </div>
        )}
        <RegistrationForm nationalId={nationalId} />
      </CardContent>
      <CardFooter className="justify-center border-t py-3">
        <form action={leaveRegistrationAction}>
          <Button variant="link" size="sm">
            ليس رقمك؟ العودة لصفحة الدخول
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
