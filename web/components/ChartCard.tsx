import type { ReactNode } from 'react';
import { DownloadCSVButton } from '@/components/DownloadCSVButton';
import type { CsvRow } from '@/lib/csv';

export function ChartCard({
  title,
  note,
  children,
  table,
  csv,
}: {
  title: string;
  note: string;
  children: ReactNode;
  table?: ReactNode;
  csv: { name: string; role: string | undefined; rows: CsvRow[] };
}) {
  return (
    <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
      <p className="mt-3 text-sm text-[var(--chart-muted)]">{note}</p>
      {csv.rows.length > 0 ? (
        <div className="mt-3">
          <DownloadCSVButton rows={csv.rows} name={[csv.name, csv.role].filter(Boolean).join('-').replaceAll(' ', '-')} />
        </div>
      ) : null}
      {table ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-[var(--chart-muted)]">
            View as table
          </summary>
          <div className="mt-3">{table}</div>
        </details>
      ) : null}
    </section>
  );
}
