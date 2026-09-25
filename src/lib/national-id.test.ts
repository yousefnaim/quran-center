import { describe, expect, it } from "vitest";

import { isValidNationalId, nationalIdSchema, normalizeDigits } from "./national-id";

describe("normalizeDigits", () => {
  it("converts Arabic-Indic and Persian digits and strips spaces", () => {
    expect(normalizeDigits("٤٢٩ ٩٦٢ ١٢٩")).toBe("429962129");
    expect(normalizeDigits("۱۲۳")).toBe("123");
  });

  it.each([
    ["LRM", "‎0566007606"],
    ["RLM", "0566007606‏"],
    ["embedding", "‪0566007606‬"],
    ["isolate", "⁦0566007606⁩"],
    ["BOM", "﻿0566007606"],
  ])("strips invisible %s marks added by copy-paste", (_, value) => {
    expect(normalizeDigits(value)).toBe("0566007606");
  });
});

describe("nationalIdSchema", () => {
  it("accepts exactly nine digits", () => {
    expect(nationalIdSchema.parse(" 429962129 ")).toBe("429962129");
    expect(nationalIdSchema.parse("٤٢٩٩٦٢١٢٩")).toBe("429962129");
  });

  it.each(["", "12345678", "1234567890", "12345678a", "4299-62129"])("rejects %j", (value) => {
    expect(nationalIdSchema.safeParse(value).success).toBe(false);
  });

  it("exposes a plain validator", () => {
    expect(isValidNationalId("123456789")).toBe(true);
    expect(isValidNationalId("12345678")).toBe(false);
  });
});
