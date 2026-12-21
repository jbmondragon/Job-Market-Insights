import { ChartCard } from '@/components/ChartCard';
import { ChartPage } from '@/components/ChartPage';
import { DataTable } from '@/components/DataTable';
import { Loading } from '@/components/Loading';
import { Placeholder } from '@/components/Placeholder';
import { RisingSkills } from '@/components/RisingSkills';
import { StatTiles } from '@/components/StatTiles';
import { TopSkills } from '@/components/TopSkills';
import { getRisingSkills, getSummary, getTopSkills, growthAvailableFrom, type SkillGrowth } from '@/lib/data';
import { NO_DATA } from '@/lib/filters';

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <ChartPage
      title="Overview"
      description="What employers are asking for right now."
      searchParams={searchParams}
      loading={<Loading heights={[90, 640, 460]} />}
    >
      {(role) => <Overview role={role} />}
    </ChartPage>
  );
}

async function Overview({ role }: { role: string | undefined }) {
  const [summary, top, rising] = await Promise.all([getSummary(role), getTopSkills(role), getRisingSkills(role)]);
  const availableFrom = await growthAvailableFrom(summary);
  const growing = rising
    .filter((s): s is SkillGrowth & { growth_pct: number } => s.growth_pct !== null)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <StatTiles summary={summary} />
      <ChartCard
        title="Top skills"
        note="Share of active jobs that ask for each skill. One job can ask for several skills."
        csv={{ name: 'top-skills', role, rows: top.map(({ skill, jobs, share_pct }) => ({ skill, jobs, share_pct })) }}
        table={top.length > 0 && (
          <DataTable
            caption="Top skills"
            columns={['Skill', 'Share of jobs', 'Jobs']}
            rows={top.map((s) => [s.skill, `${s.share_pct}%`, s.jobs])}
          />
        )}
      >
        {top.length > 0 ? <TopSkills data={top} /> : <Placeholder>{NO_DATA}</Placeholder>}
      </ChartCard>
      <ChartCard
        title="Rising skills"
        note="Compares the last 4 weeks with the 4 weeks before. Only skills with 20+ jobs are shown."
        csv={{
          name: 'rising-skills',
          role,
          rows: availableFrom ? [] : growing.map(({ skill, growth_pct, recent, prior }) => ({ skill, growth_pct, recent, prior })),
        }}
        table={!availableFrom && growing.length > 0 && (
          <DataTable
            caption="Rising skills"
            columns={['Skill', 'Growth', 'Last 4 weeks', '4 weeks before']}
            rows={growing.map((s) => [s.skill, `${s.growth_pct}%`, s.recent, s.prior])}
          />
        )}
      >
        {availableFrom ? (
          <Placeholder>Not enough history yet. Growth needs 8 weeks of data, so this chart starts on {availableFrom}.</Placeholder>
        ) : growing.length > 0 ? (
          <RisingSkills data={growing} />
        ) : (
          <Placeholder>{NO_DATA}</Placeholder>
        )}
      </ChartCard>
    </div>
  );
}
