import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Placeholder } from '@/components/Placeholder';
import { getSourceQuality } from '@/lib/data';
import { formatDate, formatPercent, formatTime, sourceName } from '@/lib/format';

export const metadata: Metadata = { title: 'Quality' };

const COLUMNS = ['Source', 'Latest run', 'Active jobs', 'With salary', 'With 3+ skills', 'Duplicates'];

// Skipped is normal, so it is grey like any other status without its own colour.
const STATUS_COLOURS: Record<string, string> = {
  success: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  running: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  failed: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};
const OTHER_STATUS = 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';

export default function Quality() {
  return (
    <div className="space-y-6">
      <PageHeader title="Quality" description="How fresh and complete the data is for each source." />
      <Suspense fallback={<Loading heights={[260]} />}>
        <QualityTable />
      </Suspense>
    </div>
  );
}

async function QualityTable() {
  const sources = await getSourceQuality();
  if (sources.length === 0) return <Placeholder>No data yet. It appears after the first pipeline run.</Placeholder>;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">Data quality by source</caption>
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} scope="col" className="px-4 py-3 font-semibold">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.source} className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className="px-4 py-3 font-medium">{sourceName(s.source)}</th>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium capitalize ${STATUS_COLOURS[s.last_run_status] ?? OTHER_STATUS}`}>
                    {s.last_run_status}
                  </span>
                  <div className="mt-1 whitespace-nowrap text-xs text-[var(--chart-muted)]">
                    {formatDate(s.last_run_at)} {formatTime(s.last_run_at)} UTC
                  </div>
                </td>
                <td className="px-4 py-3 tabular-nums">{s.active_jobs.toLocaleString('en-US')}</td>
                <td className="px-4 py-3 tabular-nums">{formatPercent(s.pct_with_salary)}</td>
                <td className="px-4 py-3 tabular-nums">{formatPercent(s.pct_with_3_skills)}</td>
                <td className="px-4 py-3 tabular-nums">{formatPercent(s.pct_duplicates)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-[var(--chart-muted)]">
        Percentages are of each source&apos;s active jobs, duplicates included. Skipped means the source was read
        only a few hours earlier, so that run left it alone. Arbeitnow does not provide salaries.
      </p>
    </div>
  );
}
