export type CsvRow = Record<string, string | number | null>;

/** Downloads the rows as a CSV file. The first row's keys become the column names. */
export function downloadCSV(rows: CsvRow[], name: string) {
  const cols = Object.keys(rows[0] ?? {});
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.map(esc).join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\r\n');
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: `${name}.csv` }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
