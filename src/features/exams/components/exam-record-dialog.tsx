"use client";

import type { CourseOption, ExamRecord } from "../types";

type Props = {
  record: ExamRecord | null;
  courses: CourseOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ExamRecordDialog(props: Props) {
  void props;
  return null;
}
