const BASE = process.env.NEXT_PUBLIC_API_URL!;
export async function api<T>(path: string, params: Record<string, string | undefined> = {}) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  return read<T>(path, await fetch(`${BASE}${path}?${qs}`, { next: { revalidate: 900 } }));
}

/** For questions that depend on the user, so the answer is not stored. */
export async function apiPost<T>(path: string, body: unknown) {
  return read<T>(path, await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  }));
}

async function read<T>(path: string, res: Response) {
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json() as Promise<T>;
}
