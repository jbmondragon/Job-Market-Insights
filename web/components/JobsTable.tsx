import type { Job } from '@/lib/data';
import { formatDate, sourceName } from '@/lib/format';

const COLUMNS = ['Title', 'Company', 'Location', 'Skills', 'Posted', 'Source'];

export function JobsTable({ jobs }: { jobs: Job[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
        <caption className="sr-only">Job postings</caption>
        <thead className="bg-zinc-50 dark:bg-zinc-900">
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-semibold">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.job_key} className="border-t border-zinc-200 align-top dark:border-zinc-800">
              <th scope="row" className="max-w-sm px-4 py-3 font-medium">{job.title}</th>
              <td className="px-4 py-3">{job.company}</td>
              <td className="max-w-56 px-4 py-3">{job.location || 'Not stated'}</td>
              <td className="px-4 py-3">
                <ul className="flex max-w-sm flex-wrap gap-1.5">
                  {job.skills.map((skill) => (
                    <li key={skill} className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{skill}</li>
                  ))}
                </ul>
              </td>
              <td className="whitespace-nowrap px-4 py-3">{job.posted_at ? formatDate(job.posted_at) : 'Not stated'}</td>
              <td className="whitespace-nowrap px-4 py-3"><SourceLink job={job} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SourceLink({ job }: { job: Job }) {
  const name = sourceName(job.source);
  // The address comes from the job board, so only link to it if it is a normal web address.
  if (!/^https?:\/\//i.test(job.job_url ?? '')) return <>{name}</>;
  return (
    <a
      href={job.job_url!}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View on ${name}: ${job.title}`}
      className="-my-3 inline-block py-3 font-medium text-blue-700 underline underline-offset-2 dark:text-blue-400"
    >
      View on {name}
    </a>
  );
}
