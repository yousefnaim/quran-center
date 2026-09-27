import { describe, expect, it } from "vitest";

import {
  addDays,
  centerToday,
  courseStatus,
  formatDays,
  formatTime,
  isSessionDate,
  nextSessionDate,
  pastSessionDates,
  weekdayOf,
} from "./schedule";

// 2026-09-26 is a Saturday (6), 2026-09-27 a Sunday (0).
const course = { days: [6, 1], start_date: "2026-09-01", end_date: "2026-09-30" };

describe("dates", () => {
  it("computes weekdays and offsets without time zone drift", () => {
    expect(weekdayOf("2026-09-26")).toBe(6);
    expect(weekdayOf("2026-09-27")).toBe(0);
    expect(addDays("2026-09-30", 1)).toBe("2026-10-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("uses the center's calendar day", () => {
    // 22:30 UTC is already the next day in Palestine (UTC+3 in summer).
    expect(centerToday(new Date("2026-09-26T22:30:00Z"))).toBe("2026-09-27");
  });
});

describe("courseStatus", () => {
  it("is upcoming, active or finished around the course dates", () => {
    expect(courseStatus(course, "2026-08-31")).toBe("upcoming");
    expect(courseStatus(course, "2026-09-01")).toBe("active");
    expect(courseStatus(course, "2026-09-30")).toBe("active");
    expect(courseStatus(course, "2026-10-01")).toBe("finished");
  });
});

describe("sessions", () => {
  it("accepts only past course days within the dates", () => {
    expect(isSessionDate(course, "2026-09-26", "2026-09-27")).toBe(true);
    expect(isSessionDate(course, "2026-09-27", "2026-09-27")).toBe(false); // Sunday
    expect(isSessionDate(course, "2026-09-28", "2026-09-27")).toBe(false); // future Monday
    expect(isSessionDate(course, "2026-08-31", "2026-09-27")).toBe(false); // before start
    expect(isSessionDate(course, "bad", "2026-09-27")).toBe(false);
  });

  it("lists past sessions newest first", () => {
    expect(pastSessionDates(course, "2026-09-14")).toEqual(["2026-09-14", "2026-09-12", "2026-09-07", "2026-09-05"]);
    expect(pastSessionDates(course, "2026-08-01")).toEqual([]);
    expect(pastSessionDates(course, "2027-01-01")[0]).toBe("2026-09-28");
  });

  it("finds the next session", () => {
    expect(nextSessionDate(course, "2026-09-27")).toBe("2026-09-28");
    expect(nextSessionDate(course, "2026-09-26")).toBe("2026-09-26");
    expect(nextSessionDate(course, "2026-08-01")).toBe("2026-09-05");
    expect(nextSessionDate(course, "2026-10-01")).toBeNull();
  });
});

describe("formatting", () => {
  it("orders days from Saturday", () => {
    expect(formatDays([1, 6])).toBe("السبت، الإثنين");
  });

  it("formats 12-hour Arabic times", () => {
    expect(formatTime("16:30:00")).toBe("4:30 م");
    expect(formatTime("09:05")).toBe("9:05 ص");
    expect(formatTime("12:00")).toBe("12:00 م");
    expect(formatTime("00:15")).toBe("12:15 ص");
  });
});
