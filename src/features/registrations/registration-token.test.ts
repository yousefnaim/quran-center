import { describe, expect, it } from "vitest";

import { createRegistrationToken, REGISTRATION_TOKEN_TTL_MS, verifyRegistrationToken } from "./registration-token";

const SECRET = "s".repeat(32);

describe("registration token", () => {
  it("round-trips the national ID", () => {
    const token = createRegistrationToken("123456789", SECRET, 1_000);
    expect(verifyRegistrationToken(token, SECRET, 2_000)).toBe("123456789");
  });

  it("rejects tampered IDs and foreign secrets", () => {
    const token = createRegistrationToken("123456789", SECRET, 1_000);
    const tampered = token.replace("123456789", "987654321");
    expect(verifyRegistrationToken(tampered, SECRET, 2_000)).toBeNull();
    expect(verifyRegistrationToken(token, "x".repeat(32), 2_000)).toBeNull();
  });

  it("expires after the TTL", () => {
    const token = createRegistrationToken("123456789", SECRET, 0);
    expect(verifyRegistrationToken(token, SECRET, REGISTRATION_TOKEN_TTL_MS + 1)).toBeNull();
  });

  it.each([undefined, "", "garbage", "a.b", "a.b.c.d"])("rejects malformed token %j", (token) => {
    expect(verifyRegistrationToken(token, SECRET)).toBeNull();
  });
});
