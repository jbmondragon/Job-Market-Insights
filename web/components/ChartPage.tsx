import { Suspense, type ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { RoleFilter } from '@/components/RoleFilter';
import { readFilters, type SearchParams } from '@/lib/filters';

type Props = {
  title: string;
  description: string;
  searchParams: SearchParams;
  loading: ReactNode;
  children: (role: string | undefined) => ReactNode;
};

/** A page with a role filter. Everything that reads the URL must be inside Suspense. */
export function ChartPage({ title, description, searchParams, loading, children }: Props) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <Suspense fallback={<div className="h-11" />}>
        <RoleFilter />
      </Suspense>
      <Suspense fallback={loading}>
        <ByRole searchParams={searchParams} loading={loading}>{children}</ByRole>
      </Suspense>
    </div>
  );
}

async function ByRole({ searchParams, loading, children }: Pick<Props, 'searchParams' | 'loading' | 'children'>) {
  const { role } = await readFilters(searchParams);
  // The key shows the loading state again when the role changes.
  return <Suspense key={role ?? 'all'} fallback={loading}>{children(role)}</Suspense>;
}
