import {
  BookOpenTextIcon,
  CircleCheckBigIcon,
  ClockIcon,
  HistoryIcon,
  LogOutIcon,
  PencilIcon,
  SparklesIcon,
  TriangleAlertIcon,
  UserRoundIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { siWhatsapp } from "simple-icons";
import Image from "next/image";

import { BrandIcon } from "@/components/shared/brand-icon";
import { CenterSocialLinks } from "@/components/shared/center-social-links";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { requireRole } from "@/features/auth/session";
import { StudentExams } from "@/features/exams/components/student-exams";
import { listMyExams } from "@/features/exams/queries";
import { CancelEditButton } from "@/features/profile-edits/components/cancel-edit-button";
import { EditProfileDialog } from "@/features/profile-edits/components/edit-profile-dialog";
import { EditableInfoRow, InfoRow, ProfileSection } from "@/features/profile-edits/components/profile-section";
import { EXPECTED_FIELDS, FIELD_LABELS, missingFields, type EditChanges } from "@/features/profile-edits/fields";
import { getMyStudentProfile } from "@/features/profile-edits/queries";
import { WhatsAppGroupButton } from "@/features/halaqat/components/whatsapp-group-button";
import { StudentTajweedCourses } from "@/features/tajweed/components/student-tajweed-courses";
import { getMyTajweedCourses } from "@/features/tajweed/queries";
import { getMyAttendance } from "@/features/attendance/personal-queries";
import { PersonalAttendanceHistory } from "@/features/attendance/components/personal-attendance";
import { formatDateTime, formatNumber } from "@/lib/format";
import { APP_NAME, APP_SUBTITLE } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "بياناتي" };

const RECENT_DECISION_MS = 14 * 24 * 60 * 60 * 1000;

/** Decisions stay visible to the student for two weeks. */
function isRecent(iso: string | null | undefined) {
  return iso ? Date.now() - new Date(iso).getTime() < RECENT_DECISION_MS : false;
}

function Banner({
  tone,
  icon,
  title,
  children,
  actions,
}: {
  tone: "warning" | "danger" | "success";
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const tones = {
    warning:
      "from-warning/15 to-warning/15 ring-warning/40 [&>span]:bg-warning/25 [&>span]:text-warning-foreground dark:[&>span]:text-warning",
    danger:
      "from-destructive/8 to-destructive/8 ring-destructive/25 [&>span]:bg-destructive/12 [&>span]:text-destructive",
    success: "from-success/10 to-success/10 ring-success/30 [&>span]:bg-success/15 [&>span]:text-success",
  } as const;
  return (
    <div
      className={cn(
        // Opaque card under the tint: the banner overlaps the green header.
        "flex flex-col gap-4 rounded-2xl bg-card bg-linear-to-b p-4 shadow-soft ring-1 sm:flex-row sm:items-center",
        tones[tone],
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5">{icon}</span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold text-foreground">{title}</p>
        {children && <div className="mt-1 text-muted-foreground">{children}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

function ProgressCard({
  icon,
  label,
  value,
  hint,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  hint?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground [&_svg]:size-5">
          {icon}
        </span>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      <p className="mt-3 text-2xl leading-tight font-bold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  );
}

export default async function StudentHomePage() {
  const user = await requireRole("student");
  const [profile, tajweedCourses, attendance, exams] = await Promise.all([
    getMyStudentProfile(user.id),
    getMyTajweedCourses(),
    getMyAttendance(),
    listMyExams(),
  ]);

  const request = profile?.latestRequest ?? null;
  const pending: EditChanges = request?.status === "pending" ? request.changes : {};
  const hasPending = request?.status === "pending";
  const recentDecision = request?.status !== "pending" && isRecent(request?.reviewedAt);

  const values = profile?.values;
  const missing = values ? missingFields({ ...values, ...pending }) : [];
  const completed = EXPECTED_FIELDS.length - missing.length;
  const name = values?.full_name ?? user.fullName;
  const juzPercent = profile ? Math.min(100, Math.round((profile.memorizedJuz / 30) * 100)) : 0;

  const editButton = (label: string, variant: "default" | "outline" = "default") =>
    values ? (
      <EditProfileDialog
        values={{ ...values, ...pending }}
        hasPendingRequest={hasPending}
        trigger={
          <Button size="sm" variant={variant}>
            <PencilIcon data-icon="inline-start" />
            {label}
          </Button>
        }
      />
    ) : null;

  return (
    <div className="min-h-svh bg-background">
      <header className="bg-pattern bg-linear-to-br from-brand-700 via-brand-600 to-brand-900 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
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
        </div>

        <div className="mx-auto max-w-5xl px-4 pt-6 pb-24">
          <p className="text-sm font-medium text-gold-200">السلام عليكم ورحمة الله</p>
          <h1 className="mt-1 text-3xl leading-snug font-bold text-balance sm:text-4xl">أهلاً بك يا {name}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-100">
            نسأل الله أن يجعلك من أهل القرآن الذين هم أهل الله وخاصّته.
          </p>
          {profile?.halaqaName && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-1.5 text-sm ring-1 ring-white/20">
              <BookOpenTextIcon className="size-4" aria-hidden />
              {profile.halaqaName}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto -mt-16 max-w-5xl animate-fade-up space-y-6 px-4 pb-12">
        {!profile || !values ? (
          <Banner tone="warning" icon={<TriangleAlertIcon />} title="تعذّر العثور على سجلك">
            يرجى مراجعة إدارة المركز.
          </Banner>
        ) : (
          <>
            {hasPending && request ? (
              <Banner
                tone="warning"
                icon={<ClockIcon />}
                title="تعديلاتك بانتظار اعتماد الإدارة"
                actions={
                  <>
                    {editButton("تعديل الطلب", "outline")}
                    <CancelEditButton />
                  </>
                }
              >
                أُرسلت {formatDateTime(request.createdAt)} — الحقول المعدّلة:{" "}
                {Object.keys(request.changes)
                  .map((f) => FIELD_LABELS[f as keyof typeof FIELD_LABELS])
                  .join("، ")}
              </Banner>
            ) : request?.status === "rejected" && recentDecision ? (
              <Banner
                tone="danger"
                icon={<TriangleAlertIcon />}
                title="لم تُعتمد تعديلاتك الأخيرة"
                actions={editButton("إرسال تعديل جديد", "outline")}
              >
                {request.rejectionReason
                  ? `السبب: ${request.rejectionReason}`
                  : "تواصل مع إدارة المركز لمعرفة التفاصيل."}
              </Banner>
            ) : missing.length > 0 ? (
              <Banner
                tone="warning"
                icon={<SparklesIcon />}
                title={`أكمل بياناتك (${completed} من ${EXPECTED_FIELDS.length})`}
                actions={editButton("إكمال البيانات")}
              >
                ينقصك: {missing.map((f) => FIELD_LABELS[f]).join("، ")}
              </Banner>
            ) : request?.status === "approved" && recentDecision ? (
              <Banner tone="success" icon={<CircleCheckBigIcon />} title="تم اعتماد تعديلاتك الأخيرة" />
            ) : null}

            {profile.halaqaWhatsappUrl && (
              <section
                aria-label="قروب الحلقة"
                className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-soft ring-1 ring-whatsapp/30 sm:flex-row sm:items-center"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-whatsapp/12 text-whatsapp">
                  <BrandIcon icon={siWhatsapp} className="size-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">قروب الحلقة على واتساب</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    انضم لقروب {profile.halaqaName ?? "حلقتك"} لتصلك مواعيد الحلقة وتنبيهات المحفّظ.
                  </p>
                </div>
                <WhatsAppGroupButton url={profile.halaqaWhatsappUrl} label="انضم للقروب" size="lg" />
              </section>
            )}

            <section className="grid gap-4 sm:grid-cols-3" aria-label="الحفظ">
              <ProgressCard
                icon={<BookOpenTextIcon />}
                label="إجمالي الحفظ"
                value={
                  <>
                    {formatNumber(profile.memorizedJuz)} <span className="text-base font-medium">من 30 جزءاً</span>
                  </>
                }
              >
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div
                    className="h-full rounded-full bg-linear-to-l from-gold-400 to-brand-600"
                    style={{ width: `${Math.max(juzPercent, 2)}%` }}
                  />
                </div>
              </ProgressCard>
              <ProgressCard
                icon={<HistoryIcon />}
                label="آخر سرد"
                value={profile.lastRecitationJuz ? `الجزء ${profile.lastRecitationJuz}` : "—"}
              />
              <ProgressCard
                icon={<SparklesIcon />}
                label="آخر إنجاز"
                value={profile.lastAchievement ? `سورة ${profile.lastAchievement}` : "—"}
              />
            </section>

            <StudentTajweedCourses courses={tajweedCourses} />
            <StudentExams records={exams} />
            <PersonalAttendanceHistory rows={attendance} role="student" />

            <div className="grid gap-6 lg:grid-cols-2">
              <ProfileSection
                title="بياناتي الشخصية"
                icon={<UserRoundIcon />}
                action={!hasPending ? editButton("تعديل", "outline") : undefined}
              >
                <EditableInfoRow field="full_name" values={values} pending={pending} />
                <InfoRow label="رقم الهوية" value={profile.nationalId} ltr />
                <EditableInfoRow field="birth_date" values={values} pending={pending} />
                <EditableInfoRow field="stage" values={values} pending={pending} />
                <InfoRow label="الحلقة" value={profile.halaqaName ?? "لم تُحدد بعد"} />
              </ProfileSection>

              <ProfileSection
                title="ولي الأمر"
                icon={<UsersRoundIcon />}
                action={!hasPending ? editButton("تعديل", "outline") : undefined}
              >
                <EditableInfoRow field="guardian_name" values={values} pending={pending} />
                <EditableInfoRow field="guardian_national_id" values={values} pending={pending} />
                <EditableInfoRow field="guardian_relation" values={values} pending={pending} />
                <EditableInfoRow field="guardian_phone" values={values} pending={pending} />
              </ProfileSection>
            </div>

            <CenterSocialLinks />

            <p className="text-center text-xs text-muted-foreground">
              رقم الهوية والحلقة ومعلومات الحفظ والاختبارات تُحدَّث من قبل المحفّظ وإدارة المركز.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
