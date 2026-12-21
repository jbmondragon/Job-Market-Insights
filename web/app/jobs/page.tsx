import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JobExplorer } from '@/components/JobExplorer';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { getJobFilters, getJobs } from '@/lib/data';
import { readFilters, type SearchParams } from '@/lib/filters';

export const metadata: Metadata = { title: 'Jobs' };

export default function Jobs({ searchParams }: PageProps<'/jobs'>) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs"
        description="Active job postings, without duplicates. Visit each source to view the full listing."
      />
      <Suspense fallback={<Loading heights={[40, 800]} />}>
        <JobList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function JobList({ searchParams }: { searchParams: SearchParams }) {
  const { skills } = await getJobFilters();
  const { page, ...filters } = await readFilters(searchParams);
  // An unknown skill counts as not set, like an unknown role.
  const query = { ...filters, skill: skills.find((s) => s === filters.skill) };

  let results = await getJobs({ ...query, page });
  const lastPage = Math.max(1, Math.ceil(results.total / results.page_size));
  if (page > lastPage) results = await getJobs({ ...query, page: lastPage });

  return <JobExplorer results={results} skills={skills} />;
}
