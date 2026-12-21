'use client';
import { useEffect, useOptimistic, useRef, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** Keeps the filters in the URL. `pending` is true while the filtered data is loading. */
export function useFilters() {
  const router = useRouter(), pathname = usePathname();
  const [pending, startTransition] = useTransition();
  // Shows a new choice straight away, instead of after the data has loaded.
  const [query, setQuery] = useOptimistic(useSearchParams().toString());
  // Lets a delayed call, such as the search box, see filters that changed while it waited.
  const latest = useRef(query);
  useEffect(() => { latest.current = query; }, [query]);

  const set = (key: string, value?: string) => {
    const p = new URLSearchParams(latest.current);
    if (value) p.set(key, value);
    else p.delete(key);
    if (key !== 'page') p.delete('page');  // reset to page 1 when a filter changes
    const qs = p.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    latest.current = qs;
    startTransition(() => {
      setQuery(qs);
      if (key === 'page') router.push(url);  // so the back button returns to the previous page
      else router.replace(url, { scroll: false });
    });
  };
  const params = new URLSearchParams(query);
  return { get: (key: string) => params.get(key) ?? undefined, set, pending };
}
