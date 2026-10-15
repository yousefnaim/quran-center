"use client";

import { FormField, invalidProps } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CourseOption, ExamScope, ExamSubjectColumns } from "../types";

export type SubjectValue = { juzCount: string; tajweedCourseId: string; subject: string };

export const EMPTY_SUBJECT: SubjectValue = { juzCount: "", tajweedCourseId: "", subject: "" };

export function subjectValueOf(record: ExamSubjectColumns): SubjectValue {
  return {
    juzCount: record.juz_count ? String(record.juz_count) : "",
    tajweedCourseId: record.tajweed_course_id ?? "",
    subject: record.subject ?? "",
  };
}

type Props = {
  scope: ExamScope;
  courses: CourseOption[];
  value: SubjectValue;
  onChange: (value: SubjectValue) => void;
  errorFor: (name: string) => string | undefined;
};

/** The «what is examined» input, shaped by the exam type's scope. */
export function ExamSubjectField({ scope, courses, value, onChange, errorFor }: Props) {
  if (scope === "juz") {
    return (
      <FormField id="juzCount" label="عدد الأجزاء" error={errorFor("juzCount")} required>
        <Input
          id="juzCount"
          name="juzCount"
          inputMode="numeric"
          dir="ltr"
          className="tabular"
          autoComplete="off"
          placeholder="مثال: 10"
          value={value.juzCount}
          onChange={(e) => onChange({ ...value, juzCount: e.target.value })}
          {...invalidProps("juzCount", errorFor("juzCount"))}
        />
      </FormField>
    );
  }

  if (scope === "tajweed") {
    return (
      <FormField id="tajweedCourseId" label="دورة الأحكام" error={errorFor("tajweedCourseId")} required>
        <input type="hidden" name="tajweedCourseId" value={value.tajweedCourseId} />
        <Select
          value={value.tajweedCourseId}
          onValueChange={(v) => onChange({ ...value, tajweedCourseId: v })}
          disabled={courses.length === 0}
        >
          <SelectTrigger
            id="tajweedCourseId"
            className="w-full"
            {...invalidProps("tajweedCourseId", errorFor("tajweedCourseId"))}
          >
            <SelectValue placeholder={courses.length ? "اختر الدورة" : "لا توجد دورات أحكام بعد"} />
          </SelectTrigger>
          <SelectContent>
            {courses.map((course) => (
              <SelectItem key={course.id} value={course.id}>
                {course.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
    );
  }

  return (
    <FormField id="subject" label="المقرّر" error={errorFor("subject")} required>
      <Input
        id="subject"
        name="subject"
        autoComplete="off"
        maxLength={120}
        placeholder="مثال: سورة البقرة كاملة"
        value={value.subject}
        onChange={(e) => onChange({ ...value, subject: e.target.value })}
        {...invalidProps("subject", errorFor("subject"))}
      />
    </FormField>
  );
}
