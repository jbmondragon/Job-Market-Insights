// Used by both the FilterBar (browser) and the pages (server).
type Option = { value: string; label: string };

// The values must match role_family in transform/models/marts/fct_jobs.sql.
export const ROLES: Option[] = [
  { value: 'data analyst', label: 'Data analyst' },
  { value: 'virtual assistant', label: 'Virtual assistant' },
  { value: 'ai automation', label: 'AI automation' },
  { value: 'web developer', label: 'Web developer' },
  { value: 'other', label: 'Other' },
];

export const RANGES: Option[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

export const NO_DATA = 'Not enough data for this filter';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const pick = (options: Option[], value: string | string[] | undefined) =>
  options.find((o) => o.value === (Array.isArray(value) ? value[0] : value));

/** Reads the filters from a page's searchParams. Unknown values count as not set. */
export async function readFilters(searchParams: SearchParams) {
  const sp = await searchParams;
  return { role: pick(ROLES, sp.role), range: pick(RANGES, sp.range) };
}
