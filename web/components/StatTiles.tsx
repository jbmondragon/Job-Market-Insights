import type { Summary } from '@/lib/data';
import { formatDate, formatPercent, formatTime } from '@/lib/format';

export function StatTiles({ summary }: { summary: Summary }) {
  const { active_jobs, companies, pct_with_salary, last_refresh_at } = summary;
  const tiles = [
    { label: 'Active jobs', value: active_jobs.toLocaleString('en-US') },
    { label: 'Companies', value: companies.toLocaleString('en-US') },
    { label: 'With a salary', value: formatPercent(pct_with_salary) },
    {
      label: 'Last refresh',
      value: last_refresh_at ? formatDate(last_refresh_at) : 'No data',
      detail: last_refresh_at ? `${formatTime(last_refresh_at)} UTC` : undefined,
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(({ label, value, detail }) => (
        <div key={label} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
          <dt className="text-sm text-[var(--chart-muted)]">{label}</dt>
          <dd className="mt-1 text-xl font-semibold sm:text-2xl">{value}</dd>
          {detail && <dd className="text-sm text-[var(--chart-muted)]">{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
