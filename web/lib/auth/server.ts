import 'server-only';
import { connection } from 'next/server';
import { createNeonAuth } from '@neon/auth/next/server';

let auth: ReturnType<typeof createNeonAuth> | undefined;

/** Neon Auth, or null when it is not set up. The rest of the site works without it. */
export function getAuth() {
  const { NEON_AUTH_BASE_URL: baseUrl, NEON_AUTH_COOKIE_SECRET: secret } = process.env;
  if (!baseUrl || !secret) return null;
  auth ??= createNeonAuth({ baseUrl, cookies: { secret } });
  return auth;
}

/** The signed-in user, or null. Uses the cookies, so call it inside <Suspense>. */
export async function getUser() {
  await connection(); // never look up a session while a page is being prerendered
  const { data } = (await getAuth()?.getSession()) ?? {};
  return data?.user ?? null;
}
