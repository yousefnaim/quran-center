import { describe, expect, it } from "vitest";

import { whatsappGroupUrlSchema } from "./schemas";

const CODE = "AbCdEfGhIjKlMnOpQrStUv";
const CANONICAL = `https://chat.whatsapp.com/${CODE}`;

describe("whatsappGroupUrlSchema", () => {
  it.each([
    [CANONICAL],
    [`  ${CANONICAL}  `],
    [`chat.whatsapp.com/${CODE}`],
    [`http://chat.whatsapp.com/${CODE}`],
    [`https://www.chat.whatsapp.com/${CODE}`],
    [`${CANONICAL}?mode=ac_t`],
    [`انضم لقروب الحلقة: ${CANONICAL}`],
  ])("normalizes %j", (input) => {
    expect(whatsappGroupUrlSchema.parse(input)).toBe(CANONICAL);
  });

  it("treats an empty value as no link", () => {
    expect(whatsappGroupUrlSchema.parse("")).toBeNull();
    expect(whatsappGroupUrlSchema.parse(null)).toBeNull();
  });

  it.each([
    ["https://wa.me/970599155187"],
    ["https://evil.example.com/chat.whatsapp"],
    ["https://chat.whatsapp.com/short"],
    ["just text"],
  ])("rejects %j", (input) => {
    expect(whatsappGroupUrlSchema.safeParse(input).success).toBe(false);
  });
});
