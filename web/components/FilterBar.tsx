'use client';
import { RANGES, ROLES } from '@/lib/filters';
import { useFilters } from '@/lib/useFilters';

type FilterKey = 'role' | 'range';

const FILTERS: { key: FilterKey; label: string; all: string; options: typeof ROLES }[] = [
  { key: 'role', label: 'Role', all: 'All roles', options: ROLES },
  { key: 'range', label: 'Date range', all: 'Any time', options: RANGES },
];

/** Must be inside <Suspense>, because it reads the URL. */
export function FilterBar({ show = ['role', 'range'] }: { show?: FilterKey[] }) {
  const { get, set } = useFilters();
  return (
    <div className="flex flex-wrap gap-3">
      {FILTERS.filter((f) => show.includes(f.key)).map(({ key, label, all, options }) => {
        const value = get(key);
        return (
          <select
            key={key}
            aria-label={label}
            value={options.some((o) => o.value === value) ? value : ''}
            onChange={(e) => set(key, e.target.value)}
            className="h-10 rounded-md border border-zinc-300 bg-background px-3 text-sm dark:border-zinc-700"
          >
            <option value="">{all}</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        );
      })}
    </div>
  );
}
