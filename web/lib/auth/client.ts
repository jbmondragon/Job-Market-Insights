'use client';
import { createAuthClient } from '@neon/auth/next';

export const authClient = createAuthClient();

/** Runs a sign-in call. Returns the HTTP status when it failed (0: no connection), or null. */
export async function failure(call: () => Promise<{ error: { status?: number } | null }>) {
  try {
    const { error } = await call();
    return error ? (error.status ?? 0) : null;
  } catch (error) { // some errors are thrown instead of returned
    return (error as { status?: number }).status ?? 0;
  }
}
