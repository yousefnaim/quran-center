import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stateless, signed token carrying the national ID between the student login
 * form and the registration page, so the ID never travels in the URL.
 * Format: `<nationalId>.<expiresAtMs>.<signature>`
 */
export const REGISTRATION_TOKEN_TTL_MS = 30 * 60 * 1000;

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(`registration:${payload}`).digest("base64url");
}

export function createRegistrationToken(nationalId: string, secret: string, now = Date.now()): string {
  const payload = `${nationalId}.${now + REGISTRATION_TOKEN_TTL_MS}`;
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the national ID if the token is authentic and unexpired. */
export function verifyRegistrationToken(token: string | undefined, secret: string, now = Date.now()): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [nationalId, expiresAt, signature] = parts;
  const expected = Buffer.from(sign(`${nationalId}.${expiresAt}`, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  if (!/^[0-9]{9}$/.test(nationalId)) return null;
  if (!(Number(expiresAt) > now)) return null;

  return nationalId;
}
