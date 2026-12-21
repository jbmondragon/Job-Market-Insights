# Website

A Next.js site that shows the results from the [API](../api/README.md) as charts.

| Page | Shows |
|---|---|
| `/` | Summary tiles, top skills and rising skills |
| `/salaries` | Salary range and median for each skill |
| `/skills` | Which skills appear together in the same job |
| `/jobs` | Searchable, filterable, paginated job listings linking to their source |
| `/fit` | How many jobs the visitor's saved skills match, and what to learn next. Needs sign-in |
| `/quality` | Latest ingestion status and per-source data quality |
| `/methodology` | Collection, cleaning and chart definitions |

## Running it

You need Node.js 20.9 or later, and the API running on port 8000 (see [Running the API](../docs/technical.md#running-the-api)). From this folder:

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
| `NEON_AUTH_BASE_URL` | Address of Neon Auth. `neon neon-auth status` prints it |
| `NEON_AUTH_COOKIE_SECRET` | Any random text of at least 32 characters |
| `USER_SKILLS_DATABASE_URL` | Database address with the `web_app` role: `neon connection-string --pooled --role-name web_app` |

The last three are only for `/fit`. Without them the page says that sign-in is not set up, and the rest of the site works. Keep them secret.

Restart `npm run dev` after a change. For a production site, set `NEXT_PUBLIC_API_URL` before `npm run build`, because the build copies it into the pages.

If the site runs on another address than `http://localhost:3000`, add that address to the API's `ALLOWED_ORIGINS`.

## Checks

```powershell
npm run lint
npx tsc --noEmit
npm run build
```

The browser tests need the API on port 8000 and the built site on port 3000 (`npm run build`, then `npm run start`), each in its own window:

```powershell
npx playwright install chromium
npm run test:e2e
```

The first command is only needed once.

## Where things are

| Path | Contents |
|---|---|
| `app/` | One folder per page |
| `components/` | Charts, filters and layout |
| `lib/auth/`, `app/api/auth/` | Sign-in with Neon Auth |
| `lib/userSkills.ts` | Reads and saves a user's skills |
| `tests/` | Browser tests |
| `lib/data.ts` | One function for each API call the charts use |
| `lib/filters.ts` | The role options, and how every filter is read from the URL |

## Good to know

- API responses are cached for 15 minutes, so new data can take that long to appear.
- Sign-in uses a code sent by email. There are no passwords.
- `components/LazyCharts.tsx` loads the chart libraries after the page. Import the charts from there.
- Skill pairs use ECharts. The other charts use Recharts.
- Rising skills shows a message until there are 8 weeks of data, because growth compares two 4-week periods.
- Pages are prepared in advance (`cacheComponents` in `next.config.ts`). Code that reads the URL must be inside `<Suspense>`, and code that reads the current time must call `await io()` first.
