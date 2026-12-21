// Used by both the filters (browser) and the pages (server).

// The values must match role_family in transform/models/marts/fct_jobs.sql.
export const ROLES = [
  { value: 'data analyst', label: 'Data analyst' },
  { value: 'virtual assistant', label: 'Virtual assistant' },
  { value: 'ai automation', label: 'AI automation' },
  { value: 'web developer', label: 'Web developer' },
  { value: 'other', label: 'Other' },
];

export const MAX_SEARCH_LENGTH = 100; // the API rejects longer searches
export const MAX_SKILLS = 50; // the API rejects longer lists

export const NO_DATA = 'Not enough data for this filter';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the filters from a page's searchParams. An unknown role or page counts as not set. */
export async function readFilters(searchParams: SearchParams) {
  const sp = await searchParams;
  const role = first(sp.role);
  const page = first(sp.page) ?? '';
  return {
    role: ROLES.find((r) => r.value === role)?.value,
    skill: first(sp.skill),
    q: (first(sp.q) ?? '').trim().slice(0, MAX_SEARCH_LENGTH),
    page: /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1,
  };
}
