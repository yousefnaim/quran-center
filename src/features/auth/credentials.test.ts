import { describe, expect, it } from "vitest";

import { deriveStudentPassword, staffEmail, studentEmail } from "./credentials";

describe("auth credentials", () => {
  it("keeps staff and student accounts in separate namespaces", () => {
    expect(staffEmail("123456789")).not.toBe(studentEmail("123456789"));
    expect(staffEmail("123456789")).toMatch(/^123456789@staff\./);
    expect(studentEmail("123456789")).toMatch(/^123456789@student\./);
  });

  it("derives a deterministic, secret-bound student password", () => {
    const secret = "a".repeat(32);
    const password = deriveStudentPassword("123456789", secret);

    expect(password).toBe(deriveStudentPassword("123456789", secret));
    expect(password).not.toBe(deriveStudentPassword("123456780", secret));
    expect(password).not.toBe(deriveStudentPassword("123456789", "b".repeat(32)));
    expect(password.length).toBeGreaterThanOrEqual(40);
  });
});
