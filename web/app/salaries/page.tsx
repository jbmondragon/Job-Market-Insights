import type { Metadata } from 'next';
import { ChartCard } from '@/components/ChartCard';
import { ChartPage } from '@/components/ChartPage';
import { DataTable } from '@/components/DataTable';
import { Loading } from '@/components/Loading';
import { Placeholder } from '@/components/Placeholder';
import { SalaryRanges } from '@/components/SalaryRanges';
import { getSalaries, getSummary } from '@/lib/data';
import { NO_DATA } from '@/lib/filters';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Salaries' };

const MIN_SALARIES = 20;
const usd = (value: number) => `$${value.toLocaleString('en-US')}`;

export default function Salaries({ searchParams }: PageProps<'/salaries'>) {
  return (
    <ChartPage
      title="Salaries"
      description="Yearly pay in US dollars, by role and skill."
      searchParams={searchParams}
      loading={<Loading heights={[560]} />}
    >
      {(role) => <SalaryChart role={role} />}
    </ChartPage>
  );
}

async function SalaryChart({ role }: { role: string | undefined }) {
  const [salaries, summary] = await Promise.all([getSalaries(role), getSummary(role)]);
  const rows = salaries
    .filter((s) => s.n >= MIN_SALARIES)
    .map((s) => ({ ...s, skill: s.skill === '(all)' ? 'All jobs' : s.skill }));
  const rates = summary.fx_as_of ? ` as of ${formatDate(summary.fx_as_of)}` : '';

  return (
    <ChartCard
      title="Salary range by skill"
      note={`Half of the salaries fall inside each bar. Ranges with fewer than ${MIN_SALARIES} salaries are hidden. Annual USD, converted at fixed rates${rates}. Some periods are inferred.`}
      csv={{
        name: 'salary-ranges',
        role,
        rows: rows.map(({ skill, n, p25_usd, median_usd, p75_usd }) => ({ skill, n, p25_usd, median_usd, p75_usd })),
      }}
      table={rows.length > 0 && (
        <DataTable
          caption="Salary range by skill, in US dollars a year"
          columns={['Skill', 'Salaries', '25th percentile', 'Median', '75th percentile']}
          rows={rows.map((s) => [s.skill, s.n, usd(s.p25_usd), usd(s.median_usd), usd(s.p75_usd)])}
        />
      )}
    >
      {rows.length > 0 ? <SalaryRanges data={rows} /> : <Placeholder>{NO_DATA}</Placeholder>}
    </ChartCard>
  );
}
