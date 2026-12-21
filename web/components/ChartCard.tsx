import type { ReactNode } from 'react';

export function ChartCard({
  title,
  note,
  children,
  table,
}: {
  title: string;
  note: string;
  children: ReactNode;
  table?: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
      <p className="mt-3 text-sm text-[var(--chart-muted)]">{note}</p>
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
