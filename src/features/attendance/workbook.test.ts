import ExcelJS from "exceljs";
import { expect, it } from "vitest";
import { buildAttendanceWorkbook } from "./workbook";
it("exports an RTL summary and details, all four marks, and preserves leading zeros", async () => {
  const rows = ["present", "absent", "late", "excused"].map((status) => ({
    id: "a",
    fullName: "طالب",
    nationalId: "012345678",
    role: "student" as const,
    status: status as "present" | "absent" | "late" | "excused",
    date: "2026-10-01",
    scope: "حلقة",
    activity: "مراجعة",
  }));
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await buildAttendanceWorkbook(rows, "فترة")) as unknown as ArrayBuffer);
  expect(book.worksheets).toHaveLength(2);
  for (const sheet of book.worksheets) expect(sheet.views[0].rightToLeft).toBe(true);
  expect(book.worksheets[0].getRow(4).getCell(2).value).toBe("012345678");
  expect(book.worksheets[0].getRow(4).values).toEqual([undefined, "طالب", "012345678", "طالب", 1, 1, 1, 1]);
  expect(book.worksheets[1].rowCount).toBe(7);
  expect(book.worksheets[1].getRow(6).getCell(7).value).toBe("متأخر");
});
