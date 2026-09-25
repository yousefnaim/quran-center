import { ClockIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  FIELD_LABELS,
  formatFieldValue,
  LTR_FIELDS,
  type EditableField,
  type EditableValues,
  type EditChanges,
} from "../fields";

type ProfileSectionProps = {
  title: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
};

export function ProfileSection({ title, icon, action, children }: ProfileSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2.5 text-base">
          <span className="grid size-8 place-items-center rounded-lg bg-secondary text-primary [&_svg]:size-4">
            {icon}
          </span>
          {title}
        </CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>
        <dl className="divide-y">{children}</dl>
      </CardContent>
    </Card>
  );
}

type InfoRowProps = {
  label: string;
  value: React.ReactNode;
  ltr?: boolean;
  missing?: boolean;
  /** Proposed value awaiting admin review. */
  pendingValue?: string;
};

export function InfoRow({ label, value, ltr, missing, pendingValue }: InfoRowProps) {
  return (
    <div className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 sm:text-end">
        {missing ? (
          <Badge variant="warning">غير مُدخل</Badge>
        ) : (
          <span dir={ltr ? "ltr" : undefined} className={cn("font-medium break-words", ltr && "tabular")}>
            {value}
          </span>
        )}
        {pendingValue !== undefined && (
          <span className="mt-1 flex items-center gap-1.5 text-xs text-warning-foreground sm:justify-end dark:text-warning">
            <ClockIcon className="size-3.5 shrink-0" aria-hidden />
            <span>
              بانتظار الاعتماد: <span dir={ltr ? "ltr" : undefined}>{pendingValue}</span>
            </span>
          </span>
        )}
      </dd>
    </div>
  );
}

/** A row for one editable field, aware of missing and pending values. */
export function EditableInfoRow({
  field,
  values,
  pending,
}: {
  field: EditableField;
  values: EditableValues;
  pending: EditChanges;
}) {
  return (
    <InfoRow
      label={FIELD_LABELS[field]}
      value={formatFieldValue(field, values[field])}
      ltr={LTR_FIELDS.has(field)}
      missing={!values[field]}
      pendingValue={field in pending ? formatFieldValue(field, pending[field]) : undefined}
    />
  );
}
