import "server-only";

import { cookies } from "next/headers";

import { serverEnv } from "@/lib/env";
import { createRegistrationToken, REGISTRATION_TOKEN_TTL_MS, verifyRegistrationToken } from "./registration-token";

const COOKIE_NAME = "qc_registration";

export async function setRegistrationCookie(nationalId: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createRegistrationToken(nationalId, serverEnv().AUTH_SECRET), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REGISTRATION_TOKEN_TTL_MS / 1000,
  });
}

export async function readRegistrationNationalId(): Promise<string | null> {
  const cookieStore = await cookies();
  return verifyRegistrationToken(cookieStore.get(COOKIE_NAME)?.value, serverEnv().AUTH_SECRET);
}

export async function clearRegistrationCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
