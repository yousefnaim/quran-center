import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { buildCourseWorkbook, buildHalaqatWorkbook, buildStudentsWorkbook } from "./students-workbook";

async function firstSheet(buffer: Buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  return workbook.worksheets[0];
}

describe("students workbook", () => {
  it("writes an RTL sheet with Arabic headers and one row per student", async () => {
    const buffer = await buildStudentsWorkbook([
      {
        full_name: "أحمد محمد",
        national_id: "012345678",
        birth_date: "2012-05-01",
        guardian_phone: null,
        sponsorship: "sponsored",
        memorized_juz: 3.5,
        halaqaName: "حلقة علي بن أبي طالب",
        teacherNames: ["خليل", "باسم"],
        stage: "preparatory",
        guardian_name: "محمد أحمد",
        guardian_national_id: "903511723",
        guardian_relation: "والده",
        last_recitation_juz: 29,
        last_achievement: "الملك",
      },
    ]);
    const sheet = await firstSheet(buffer);

    expect(sheet.views[0]?.rightToLeft).toBe(true);
    expect(sheet.getRow(3).getCell(2).value).toBe("اسم الطالب");
    const row = sheet.getRow(4);
    expect(row.getCell(2).value).toBe("أحمد محمد");
    // National IDs stay text so leading zeros survive.
    expect(row.getCell(3).value).toBe("012345678");
    expect(row.getCell(5).value).toBe("خليل، باسم");
    expect(row.getCell(7).value).toBe("الإعدادي");
    expect(row.getCell(8).value).toBe("مكفول");
    expect(row.getCell(9).value).toBe(3.5);
    expect(row.getCell(10).value).toBe(29);
    expect(row.getCell(11).value).toBe("الملك");
    expect(row.getCell(13).value).toBe("903511723");
    expect(row.getCell(15).value).toBe("—");
    expect(sheet.rowCount).toBe(4);
  });

  it("exports halaqat with teacher names", async () => {
    const sheet = await firstSheet(
      await buildHalaqatWorkbook([
        {
          name: "حلقة 1",
          teacherNames: [],
          student_count: 12,
          notes: null,
          whatsapp_url: "https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv",
        },
      ]),
    );
    expect(sheet.getRow(4).getCell(2).value).toBe("حلقة 1");
    expect(sheet.getRow(4).getCell(3).value).toBe("—");
    expect(sheet.getRow(4).getCell(4).value).toBe(12);
    expect(sheet.getRow(4).getCell(6).value).toBe("https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv");
  });

  it("exports a course roster with attendance rates and course facts", async () => {
    const sheet = await firstSheet(
      await buildCourseWorkbook(
        {
          name: "دورة الأحكام",
          level: "beginner",
          teacherNames: ["خليل"],
          schedule: "السبت، الإثنين · 4:30 م – 5:30 م",
          location: "المسجد",
          period: "من 1 أكتوبر إلى 31 ديسمبر",
        },
        [
          {
            full_name: "أحمد",
            national_id: "012345678",
            stage: "primary",
            halaqa_name: null,
            guardian_name: null,
            guardian_phone: "0599000000",
            present: 3,
            absent: 1,
            excused: 0,
          },
        ],
      ),
    );
    const row = sheet.getRow(4);
    expect(row.getCell(2).value).toBe("أحمد");
    expect(row.getCell(5).value).toBe("بدون حلقة");
    expect(row.getCell(11).value).toBe("75%");
    expect(sheet.getRow(6).getCell(2).value).toBe("تمهيدي");
  });
});
