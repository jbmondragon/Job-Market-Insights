'use client';
import { useState, useTransition } from 'react';
import { saveMySkills } from '@/app/fit/actions';
import { MAX_SKILLS } from '@/lib/filters';

/** A searchable list of skills. Nothing is stored until Save is pressed. */
export function SkillPicker({ skills, saved }: { skills: string[]; saved: string[] }) {
  const [chosen, setChosen] = useState(saved);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const shown = skills.filter((skill) => skill.includes(search.trim().toLowerCase()));
  const changed = [...chosen].sort().join() !== [...saved].sort().join();
  const toggle = (skill: string) =>
    setChosen(chosen.includes(skill) ? chosen.filter((s) => s !== skill) : [...chosen, skill]);
  const save = () =>
    startTransition(async () => {
      try {
        setError(await saveMySkills(chosen));
      } catch {
        setError('Could not save your skills. Try again.');
      }
    });

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="text-lg font-semibold">Your skills</h2>
      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chosen.map((skill) => (
            <li key={skill}>
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                onClick={() => toggle(skill)}
                className="h-11 cursor-pointer rounded-full border border-zinc-300 px-4 text-sm dark:border-zinc-700"
              >
                {skill} <span aria-hidden>&times;</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        type="search"
        aria-label="Search skills"
        placeholder="Search skills"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-11 w-full rounded-md border border-zinc-300 bg-background px-3 text-sm dark:border-zinc-700"
      />
      <fieldset className="max-h-64 overflow-y-auto">
        <legend className="sr-only">Skills</legend>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((skill) => (
            <label key={skill} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={chosen.includes(skill)}
                disabled={chosen.length >= MAX_SKILLS && !chosen.includes(skill)}
                onChange={() => toggle(skill)}
                className="size-4 shrink-0"
              />
              {skill}
            </label>
          ))}
        </div>
        {shown.length === 0 && <p className="text-sm">No skill with that name in the job data.</p>}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending || !changed}
          className="h-11 cursor-pointer rounded-md bg-foreground px-5 text-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save
        </button>
        <p role="status" className="text-sm text-[var(--chart-muted)]">
          {pending ? 'Saving...' : changed ? 'Not saved yet' : chosen.length > 0 ? 'Saved' : ''}
        </p>
        {error && <p role="alert" className="text-sm">{error}</p>}
      </div>
    </section>
  );
}
