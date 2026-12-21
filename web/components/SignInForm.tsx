'use client';
import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { authClient, failure } from '@/lib/auth/client';

const INPUT = 'mt-1 h-11 w-full rounded-md border border-zinc-300 bg-background px-3 dark:border-zinc-700';

/** Signs in with a code sent by email. A new email address gets a new account. */
export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    startTransition(async () => {
      const failed = await failure(() =>
        sent
          ? authClient.signIn.emailOtp({ email, otp: code.trim() })
          : authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' }),
      );
      if (failed === null) {
        if (sent) router.refresh();
        else setSent(true);
      } else if (failed === 429) setError('Too many tries. Wait a minute and try again.');
      else if (failed === 0 || failed >= 500) setError('Sign-in is not available right now. Try again later.');
      else if (sent) setError('That code did not work. Check it or start again to get a new one.');
      else setError('Could not send the code. Check the email address and try again.');
    });
  }

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <p>Sign in to save your skills. Your skills are only visible to you.</p>
      <label className="block text-sm font-medium">
        Email
        <input
          type="email" name="email" autoComplete="email" required
          value={email} readOnly={sent} onChange={(e) => setEmail(e.target.value)} className={INPUT}
        />
      </label>
      {sent && (
        <label className="block text-sm font-medium">
          Code from the email
          <input
            type="text" name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus
            value={code} onChange={(e) => setCode(e.target.value)} className={INPUT}
          />
        </label>
      )}
      <p role="alert" className="text-sm empty:hidden">{error}</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="h-11 cursor-pointer rounded-md bg-foreground px-5 text-background disabled:opacity-50">
          {sent ? 'Sign in' : 'Email me a code'}
        </button>
        {sent && (
          <button
            type="button"
            onClick={() => { setSent(false); setCode(''); setError(''); }}
            className="h-11 cursor-pointer rounded-md border border-zinc-300 px-4 dark:border-zinc-700"
          >
            Start again
          </button>
        )}
      </div>
    </form>
  );
}
