import type { Metadata } from 'next';
import { ChartCard } from '@/components/ChartCard';
import { ChartPage } from '@/components/ChartPage';
import { DataTable } from '@/components/DataTable';
import { Loading } from '@/components/Loading';
import { Placeholder } from '@/components/Placeholder';
import { SkillHeatmap } from '@/components/SkillHeatmap';
import { getSkillPairs, getTopSkills } from '@/lib/data';
import { NO_DATA } from '@/lib/filters';

export const metadata: Metadata = { title: 'Skills' };

export default function Skills({ searchParams }: PageProps<'/skills'>) {
  return (
    <ChartPage
      title="Skills"
      description="Which skills employers ask for together."
      searchParams={searchParams}
      loading={<Loading heights={[700]} />}
    >
      {(role) => <PairChart role={role} />}
    </ChartPage>
  );
}

async function PairChart({ role }: { role: string | undefined }) {
  const [top, allPairs] = await Promise.all([getTopSkills(role), getSkillPairs(role)]);
  const skills = top.map((s) => s.skill);
  const pairs = allPairs.filter((p) => skills.includes(p.skill_a) && skills.includes(p.skill_b));

  return (
    <ChartCard
      title="Skills that go together"
      note="Each square is the number of jobs that ask for both the skill on the left and the skill at the top. A stronger colour means more jobs. Shows up to 15 of the most requested skills."
      csv={{ name: 'skill-pairs', role, rows: pairs.map(({ skill_a, skill_b, jobs }) => ({ skill_a, skill_b, jobs })) }}
      table={pairs.length > 0 && (
        <DataTable
          caption="Skill pairs"
          columns={['Skills', 'Jobs']}
          rows={pairs.map((p) => [`${p.skill_a} + ${p.skill_b}`, p.jobs])}
        />
      )}
    >
      {pairs.length > 0 ? <SkillHeatmap skills={skills} pairs={pairs} /> : <Placeholder>{NO_DATA}</Placeholder>}
    </ChartCard>
  );
}
