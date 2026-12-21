# Website

A Next.js site that shows the results from the [API](../api/README.md) as charts.

| Page | Shows |
|---|---|
| `/` | Summary tiles, top skills and rising skills |
| `/salaries` | Salary range and median for each skill |
| `/skills` | Which skills appear together in the same job |
| `/jobs` | Searchable, filterable, paginated job listings linking to their source |
| `/quality` | Latest ingestion status and per-source data quality |
| `/methodology` | Collection, cleaning and chart definitions |

## Running it

You need Node.js 20.9 or later, and the API running on port 8000 (see [Running the API](../README.md#running-the-api)). From this folder:

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Settings

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | Address of the API, with no slash at the end. Visitors can see it, so never put a secret here |

Restart `npm run dev` after changing it. For a production site, set it before `npm run build`, because the build copies it into the pages.

If the site runs on another address than `http://localhost:3000`, add that address to the API's `ALLOWED_ORIGINS`.

## Checks

```powershell
npm run lint
npx tsc --noEmit
npm run build
```

There are no automated tests for the website yet.

## Where things are

| Path | Contents |
|---|---|
| `app/` | One folder per page |
| `components/` | Charts, filters and layout |
| `lib/data.ts` | One function for each API call the charts use |
| `lib/filters.ts` | The role options, and how every filter is read from the URL |

## Good to know

- API responses are cached for 15 minutes, so new data can take that long to appear.
- Skill pairs use ECharts. The other charts use Recharts.
- Rising skills shows a message until there are 8 weeks of data, because growth compares two 4-week periods.
- Pages are prepared in advance (`cacheComponents` in `next.config.ts`). Code that reads the URL must be inside `<Suspense>`, and code that reads the current time must call `await io()` first.
