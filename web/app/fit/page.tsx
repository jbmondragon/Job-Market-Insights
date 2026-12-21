import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Placeholder } from '@/components/Placeholder';
import { RoleFilter } from '@/components/RoleFilter';
import { SignInForm } from '@/components/SignInForm';
import { SignOutButton } from '@/components/SignOutButton';
import { SkillPicker } from '@/components/SkillPicker';
import { getAuth, getUser } from '@/lib/auth/server';
import { getFit, getJobFilters } from '@/lib/data';
import { NO_DATA, readFilters, ROLES, type SearchParams } from '@/lib/filters';
import { readSkills } from '@/lib/userSkills';

export const metadata: Metadata = { title: 'My Market Fit' };

export default function Fit({ searchParams }: PageProps<'/fit'>) {
  return (
    <div className="space-y-6">
      <PageHeader title="My Market Fit" description="How much of the job market your skills cover, and what to learn next." />
      <Suspense fallback={<Loading heights={[44, 320, 200]} />}>
        <MyFit searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MyFit({ searchParams }: { searchParams: SearchParams }) {
  if (!getAuth()) return <Placeholder>Sign-in is not set up on this site.</Placeholder>;
  const user = await getUser();
  if (!user) return <SignInForm />;

  const [{ role }, { skills }, mine] = await Promise.all([readFilters(searchParams), getJobFilters(), readSkills(user.id)]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RoleFilter />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="break-all text-[var(--chart-muted)]">{user.email}</span>
          <SignOutButton />
        </div>
      </div>
      <Suspense key={`${role}:${mine}`} fallback={<Loading heights={[260]} />}>
        <Result role={role} skills={mine} />
      </Suspense>
      <SkillPicker skills={skills} saved={mine} />
    </>
  );
}

async function Result({ role, skills }: { role: string | undefined; skills: string[] }) {
  if (skills.length === 0) return <Placeholder>Choose your skills below and save them to see your market fit.</Placeholder>;
  const { jobs, matched, coverage, learn } = await getFit(role, skills);
  if (jobs === 0) return <Placeholder>{NO_DATA}</Placeholder>;

  const name = ROLES.find((r) => r.value === role && r.value !== 'other')?.label.toLowerCase();
  const number = (value: number) => value.toLocaleString('en-US');
  return (
    <section className="space-y-5 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div>
        <h2 className="text-lg font-semibold">Your coverage</h2>
        <p className="mt-2 text-5xl font-semibold tracking-tight">{coverage}%</p>
        <p className="mt-1">
          You match {number(matched)} of {number(jobs)} {name ? `${name} jobs` : 'jobs'}.
        </p>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Skills to learn next</h2>
        {learn.length > 0 ? (
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {learn.map(({ skill, share_pct, extra_jobs, extra_pct }) => (
              <li key={skill} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                <p className="font-semibold">{skill}</p>
                <p className="mt-1 text-sm">Appears in {share_pct}% of jobs</p>
                <p className="text-sm text-[var(--chart-muted)]">
                  Adds {number(extra_jobs)} {extra_jobs === 1 ? 'match' : 'matches'} (+{extra_pct}%)
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2">No single skill would add more matches.</p>
        )}
      </div>
      <p className="text-sm text-[var(--chart-muted)]">
        A job is a match when you have at least 60% of the skills found in its description. Jobs with no
        skills found are not counted.
      </p>
    </section>
  );
}
