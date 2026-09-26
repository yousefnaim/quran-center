import { createHmac } from "node:crypto";

import { toAsciiDigits } from "@/lib/national-id";

/**
 * Auth users are keyed by synthetic, never-delivered emails so a national ID
 * can act as the username. Staff (admin + teachers) share one namespace;
 * students have their own, so the same person may hold both accounts.
 */
const AUTH_EMAIL_DOMAIN = "quran-center.app";

export function staffEmail(nationalId: string): string {
  return `${nationalId}@staff.${AUTH_EMAIL_DOMAIN}`;
}

export function studentEmail(nationalId: string): string {
  return `${nationalId}@student.${AUTH_EMAIL_DOMAIN}`;
}

/**
 * Canonical form of a staff password: Arabic-Indic digits become ASCII and
 * surrounding spaces are dropped, so "١٢٣٤٥٦" and "123456 " are the same
 * password whichever keyboard set or typed it.
 */
export function normalizePassword(value: string): string {
  return toAsciiDigits(value).trim();
}

/**
 * Passwords to try at sign-in: the canonical form first, then the raw input
 * for accounts whose password was stored before normalization existed.
 */
export function passwordCandidates(value: string): string[] {
  return [...new Set([normalizePassword(value), value])].filter(Boolean);
}

/**
 * Students sign in with their national ID only. Their Supabase password is
 * derived on the server from a secret and never leaves it.
 */
export function deriveStudentPassword(nationalId: string, secret: string): string {
  return createHmac("sha256", secret).update(`student:${nationalId}`).digest("base64url");
}
