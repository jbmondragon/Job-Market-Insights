export function DataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={
                  index === 0
                    ? 'border-b border-zinc-200 dark:border-zinc-800 px-2 py-2 text-left'
                    : 'border-b border-zinc-200 dark:border-zinc-800 px-2 py-2 text-right tabular-nums'
                }
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, columnIndex) =>
                columnIndex === 0 ? (
                  <th
                    key={columnIndex}
                    scope="row"
                    className="border-b border-zinc-200 dark:border-zinc-800 px-2 py-2 text-left font-normal"
                  >
                    {cell}
                  </th>
                ) : (
                  <td
                    key={columnIndex}
                    className="border-b border-zinc-200 dark:border-zinc-800 px-2 py-2 text-right tabular-nums"
                  >
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
