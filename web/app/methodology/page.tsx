import type { Metadata } from 'next';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = { title: 'Methodology' };

const sectionClass = 'space-y-3 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800';

export default function Methodology() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Methodology"
        description="How job data is collected, cleaned and turned into the charts."
      />

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">Collection</h2>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          The pipeline runs every six hours and reads public APIs from Remotive, Himalayas and Arbeitnow.
          It does not scrape job-board pages. Each posting is stored with its source so you can open the
          original listing from the Jobs explorer.
        </p>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          The Jobs explorer shows paginated listing details and links to the source. CSV downloads are
          limited to aggregated chart data; raw job listings are not available as bulk downloads.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">Cleaning and active jobs</h2>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          Records from the different APIs are converted to a common format. A job is considered active
          when it has been seen in the last three days and has not expired. Because some sources are
          paginated with a collection limit, an open listing can be marked inactive if it falls beyond
          the pages collected.
        </p>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          Postings from the same company with nearly the same title, first seen within 14 days of each
          other, count as one job. The charts and the Jobs page use only the one that was seen first. The
          percentages on the Quality page include duplicates.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">Skills and role families</h2>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          Skills are matched from job titles and descriptions against a dictionary of 21 skills and their
          known spellings. A skill can be missed if it is not in that dictionary, and a word match can
          occasionally be ambiguous. The planned AI skill-extraction step is not connected.
        </p>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          Role families are assigned from title keywords; the first matching category wins. The current
          categories are data analyst, virtual assistant, AI automation, web developer and other. These
          broad rules can place an unusual title in an imperfect category.
        </p>
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">How to read the charts</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          <li>
            Skill share is the percentage of active jobs in a role that mention the skill.
            Jobs without a detected skill remain in the denominator, and one job can mention several skills.
          </li>
          <li>
            Rising skills compare job counts in the last 28 days with the preceding 28 days. The view
            needs eight weeks of collection history; older jobs were not collected before the pipeline began.
          </li>
          <li>
            Skill pairs count jobs that mention both skills. Each pair is counted once per job.
          </li>
          <li>
            Salary ranges use jobs with both a minimum and maximum. The job range midpoint is used for
            the chart, and quartiles are shown in annual US dollars. Unstated pay periods may be inferred;
            fixed exchange rates are used until updated.
          </li>
        </ul>
      </section>

      <section className={sectionClass}>
        <h2 className="text-lg font-semibold">Known limitations</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          <li>Only the dictionary skills are counted; skill matching has not been accuracy-tested.</li>
          <li>Broad title-based role rules can misclassify jobs.</li>
          <li>Older jobs can fall out of the sources&apos; fetched pages and appear inactive.</li>
          <li>Some pay periods are inferred, exchange rates are fixed, and unsupported currencies are omitted.</li>
          <li>Growth counts active jobs, so it can overstate growth as older listings close.</li>
        </ul>
      </section>
    </div>
  );
}
