import { describe, expect, it } from "vitest";

import { optionalPhone } from "./form-fields";

const parse = (value: string) => optionalPhone.safeParse(value);

describe("optionalPhone (Palestinian mobile)", () => {
  it.each([
    ["0599155187", "0599155187"],
    ["0566007606", "0566007606"],
    ["970599155187", "970599155187"],
    ["972566007606", "972566007606"],
    ["+970599155187", "970599155187"],
    ["059-915-5187", "0599155187"],
    ["٠٥٩٩١٥٥١٨٧", "0599155187"],
    ["‎0599155187‏", "0599155187"],
  ])("accepts %j", (input, expected) => {
    const result = parse(input);
    expect(result.success).toBe(true);
    expect(result.data).toBe(expected);
  });

  it("treats empty input as no phone", () => {
    expect(parse("").data).toBeNull();
  });

  it.each([
    ["059915518", "10 أرقام"],
    ["05991551870", "10 أرقام"],
    ["97059915518", "12 رقماً"],
    ["9705991551870", "12 رقماً"],
    ["0529155187", "يجب أن يبدأ"],
    ["10002000", "يجب أن يبدأ"],
    ["00970599155187", "يجب أن يبدأ"],
    ["05991551a7", "أرقام فقط"],
  ])("rejects %j with a specific message", (input, message) => {
    const result = parse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(message);
  });
});
