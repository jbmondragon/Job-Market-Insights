const BASE = process.env.NEXT_PUBLIC_API_URL!;
export async function api<T>(path: string, params: Record<string, string | undefined> = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  const res = await fetch(`${BASE}${path}?${qs}`, { next: { revalidate: 900 } });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json() as Promise<T>;
}