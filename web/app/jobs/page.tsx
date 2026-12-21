import type { Metadata } from 'next';
import { FilteredPage } from '@/components/FilteredPage';

export const metadata: Metadata = { title: 'Jobs' };

export default function Jobs({ searchParams }: PageProps<'/jobs'>) {
  return (
    <FilteredPage
      title="Jobs"
      description="Active job postings, without duplicates."
      placeholder="The job list will go here."
      searchParams={searchParams}
    />
  );
}
