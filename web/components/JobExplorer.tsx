'use client';
import { JobsTable } from '@/components/JobsTable';
import { Placeholder } from '@/components/Placeholder';
import { SearchBox } from '@/components/SearchBox';
import { Select } from '@/components/Select';
import type { JobResults } from '@/lib/data';
import { ROLES } from '@/lib/filters';
import { useFilters } from '@/lib/useFilters';

/** Must be inside <Suspense>, because it reads the URL. */
export function JobExplorer({ results, skills }: { results: JobResults; skills: string[] }) {
  const { get, set, pending } = useFilters();
  const { total, page, page_size, items } = results;
  const pages = Math.ceil(total / page_size);
  const start = (page - 1) * page_size;
  const number = (value: number) => value.toLocaleString('en-US');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <SearchBox value={get('q') ?? ''} onSearch={(text) => set('q', text)} />
        <Select label="Role" all="All roles" options={ROLES} value={get('role')} onChange={(v) => set('role', v)} />
        <Select
          label="Skill"
          all="All skills"
          options={skills.map((s) => ({ value: s, label: s }))}
          value={get('skill')}
          onChange={(v) => set('skill', v)}
        />
      </div>

      <p role="status" className="text-sm text-[var(--chart-muted)]">
        {total === 0 ? 'No jobs found' : `Showing ${number(start + 1)} to ${number(start + items.length)} of ${number(total)} jobs`}
      </p>

      <div aria-busy={pending} className={pending ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
        {items.length > 0 ? <JobsTable jobs={items} /> : <Placeholder>Try changing your search or filters.</Placeholder>}
      </div>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-end gap-3 text-sm">
          <PageButton disabled={pending || page <= 1} onClick={() => set('page', String(page - 1))}>Previous</PageButton>
          <span className="text-[var(--chart-muted)]">Page {number(page)} of {number(pages)}</span>
          <PageButton disabled={pending || page >= pages} onClick={() => set('page', String(page + 1))}>Next</PageButton>
        </nav>
      )}
    </div>
  );
}

function PageButton({ children, disabled, onClick }: { children: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="h-10 cursor-pointer rounded-md border border-zinc-300 px-4 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700"
    >
      {children}
    </button>
  );
}
