'use client';
import { Select } from '@/components/Select';
import { ROLES } from '@/lib/filters';
import { useFilters } from '@/lib/useFilters';

/** Must be inside <Suspense>, because it reads the URL. */
export function RoleFilter() {
  const { get, set } = useFilters();
  return <Select label="Role" all="All roles" options={ROLES} value={get('role')} onChange={(v) => set('role', v)} />;
}
