import { z } from "zod";

/**
 * Public env is inlined at build time, so each key must be referenced
 * literally (process.env.NEXT_PUBLIC_…) for Next.js to pick it up.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
  /** HMAC secret used to derive student passwords and sign the registration cookie. */
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
});

let cachedServerEnv: z.infer<typeof serverSchema> | undefined;

/** Server-only secrets. Call lazily so a missing key fails loudly where it is used. */
export function serverEnv() {
  cachedServerEnv ??= serverSchema.parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    AUTH_SECRET: process.env.AUTH_SECRET,
  });
  return cachedServerEnv;
}
