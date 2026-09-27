import {
  ArrowLeftIcon,
  BadgeCheckIcon,
  BookOpenTextIcon,
  ClipboardCheckIcon,
  ScrollTextIcon,
  SparklesIcon,
  UserRoundCheckIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HalaqaDistribution } from "@/features/dashboard/components/halaqa-distribution";
import { getDashboardStats } from "@/features/dashboard/queries";
import { listHalaqat } from "@/features/halaqat/queries";

export const metadata: Metadata = { title: "لوحة التحكم" };

export default async function AdminDashboardPage() {
  const [stats, halaqat] = await Promise.all([getDashboardStats(), listHalaqat({ orderBy: "students" })]);
  const topHalaqat = halaqat.slice(0, 8);

  return (
    <div className="space-y-8">
      <PageHeader
        title="لوحة التحكم"
        description="نظرة عامة على المركز والحلقات والطلاب"
        actions={
          <Button asChild variant="outline">
            <a href="/admin/export/students" download>
              تصدير كل الطلاب (Excel)
            </a>
          </Button>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="إحصائيات">
        <StatCard label="الطلاب" value={stats.students} icon={UsersRoundIcon} href="/admin/students" />
        <StatCard
          label="المحفّظون"
          value={stats.teachers}
          icon={UserRoundCheckIcon}
          tone="gold"
          href="/admin/teachers"
        />
        <StatCard label="الحلقات" value={stats.halaqat} icon={BookOpenTextIcon} href="/admin/halaqat" />
        <StatCard
          label="دورات الأحكام"
          value={stats.tajweed_courses}
          icon={ScrollTextIcon}
          tone="gold"
          href="/admin/tajweed"
        />
        <StatCard
          label="مكفولون"
          value={stats.sponsored}
          icon={BadgeCheckIcon}
          tone="success"
          href="/admin/students?sponsorship=sponsored"
        />
        <StatCard
          label="مرشّحون للكفالة"
          value={stats.candidates}
          icon={SparklesIcon}
          tone="gold"
          href="/admin/students?sponsorship=candidate"
        />
        {/* Spans two columns so seven cards fill whole rows. */}
        <div className="sm:col-span-2">
          <StatCard
            label="طلبات بانتظار الاعتماد"
            value={stats.pending_registrations + stats.pending_edits}
            icon={ClipboardCheckIcon}
            tone={stats.pending_registrations + stats.pending_edits > 0 ? "warning" : "muted"}
            href="/admin/approvals"
            hint={`${stats.pending_registrations} تسجيل جديد · ${stats.pending_edits} تعديل وطلب محفّظ`}
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">أكبر الحلقات</CardTitle>
            <CardDescription>مرتبة حسب عدد الطلاب</CardDescription>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/halaqat">
                  كل الحلقات
                  <ArrowLeftIcon data-icon="inline-end" />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {topHalaqat.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>لا توجد حلقات بعد</EmptyTitle>
                  <EmptyDescription>ابدأ بإضافة الحلقات من صفحة الحلقات.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-5">الحلقة</TableHead>
                    <TableHead>المحفّظ</TableHead>
                    <TableHead className="pe-5 text-center">الطلاب</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topHalaqat.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="ps-5 font-medium">
                        <Link href={`/admin/halaqat/${h.id}`} className="hover:text-primary hover:underline">
                          {h.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {h.teachers.map((t) => t.full_name).join("، ") || "—"}
                      </TableCell>
                      <TableCell className="pe-5 text-center">
                        <Badge variant="secondary" className="tabular">
                          {h.student_count}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">توزيع الطلاب</CardTitle>
            <CardDescription>عدد الطلاب في كل حلقة</CardDescription>
          </CardHeader>
          <CardContent>
            {halaqat.length === 0 ? (
              <p className="text-sm text-muted-foreground">لا توجد بيانات لعرضها.</p>
            ) : (
              <HalaqaDistribution halaqat={halaqat} />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
