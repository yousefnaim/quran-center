import { describe, expect, it } from "vitest";

import { deriveStudentPassword, normalizePassword, passwordCandidates, staffEmail, studentEmail } from "./credentials";
import { changePasswordSchema, passwordSchema } from "./schemas";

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

describe("staff passwords", () => {
  it("treats Arabic-Indic digits and surrounding spaces as the same password", () => {
    expect(normalizePassword("١٢٣٤٥٦")).toBe("123456");
    expect(normalizePassword("  ab١٢٣cd  ")).toBe("ab123cd");
    expect(normalizePassword("۱۲۳abc")).toBe("123abc");
  });

  it("keeps case and inner spaces (they are part of the password)", () => {
    expect(normalizePassword("Ab 12")).toBe("Ab 12");
    expect(normalizePassword("ab12")).not.toBe(normalizePassword("AB12"));
  });

  it("tries the canonical form first, then the raw input for legacy passwords", () => {
    expect(passwordCandidates("١٢٣٤٥٦")).toEqual(["123456", "١٢٣٤٥٦"]);
    expect(passwordCandidates("123456")).toEqual(["123456"]);
    expect(passwordCandidates(" pass1 ")).toEqual(["pass1", " pass1 "]);
  });

  it("stores new passwords in canonical form", () => {
    expect(passwordSchema.parse(" ٧٣٥٩١٢٤٨ ")).toBe("73591248");
    expect(passwordSchema.safeParse("١٢٣").success).toBe(false);
  });

  it("matches the confirmation regardless of digit script", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "old",
      newPassword: "١٢٣٤٥٦ab",
      confirmPassword: "123456ab",
    });
    expect(result.success).toBe(true);
  });
});
