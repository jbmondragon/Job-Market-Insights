'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient, failure } from '@/lib/auth/client';

export function SignOutButton() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    const failed = (await failure(() => authClient.signOut())) !== null;
    setFailed(failed);
    if (!failed) router.refresh();
  }
  return (
    <>
      <button type="button" onClick={signOut} className="h-11 cursor-pointer rounded-md border border-zinc-300 px-4 dark:border-zinc-700">
        Sign out
      </button>
      {failed && <span role="alert">Could not sign out. Try again.</span>}
    </>
  );
}
