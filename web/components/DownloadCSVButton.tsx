'use client';

import { downloadCSV, type CsvRow } from '@/lib/csv';

export function DownloadCSVButton({
  rows,
  name,
}: {
  rows: CsvRow[];
  name: string;
}) {
  return (
    <button
      type="button"
      onClick={() => downloadCSV(rows, name)}
      className="cursor-pointer rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      Download CSV
    </button>
  );
}
