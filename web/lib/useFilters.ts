'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export function useFilters() {
  const sp = useSearchParams(), router = useRouter(), pathname = usePathname();
  const set = (key: string, value?: string) => {
    const p = new URLSearchParams(sp.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    if (key !== 'page') p.delete('page');  // reset to page 1 when a filter changes
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return { get: (k: string) => sp.get(k) ?? undefined, set };
}
