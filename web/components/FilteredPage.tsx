import { Suspense } from 'react';
import { FilterBar } from '@/components/FilterBar';
import { PageHeader } from '@/components/PageHeader';
import { Placeholder } from '@/components/Placeholder';
import { readFilters, type SearchParams } from '@/lib/filters';

type Props = { title: string; description: string; placeholder: string; searchParams: SearchParams };

/** Placeholder layout for pages with filters. Replace Content with real charts page by page. */
export function FilteredPage({ title, description, placeholder, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      {/* Everything that reads the URL must be inside Suspense. */}
      <Suspense fallback={<div className="h-10" />}>
        <FilterBar />
      </Suspense>
      <Suspense fallback={<Placeholder>Loading...</Placeholder>}>
        <Content placeholder={placeholder} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ placeholder, searchParams }: Pick<Props, 'placeholder' | 'searchParams'>) {
  const { role, range } = await readFilters(searchParams);
  return (
    <Placeholder>
      <div>
        <p>{placeholder}</p>
        <p className="mt-2">Showing: {role?.label ?? 'All roles'}, {(range?.label ?? 'Any time').toLowerCase()}</p>
      </div>
    </Placeholder>
  );
}
