'use server';
import { refresh } from 'next/cache';
import { getUser } from '@/lib/auth/server';
import { getJobFilters } from '@/lib/data';
import { MAX_SKILLS } from '@/lib/filters';
import { saveSkills } from '@/lib/userSkills';

/** Replaces the signed-in user's skills. Returns a message when that did not work. */
export async function saveMySkills(skills: string[]): Promise<string | undefined> {
  const user = await getUser();
  if (!user) return 'Your session has ended. Sign in again.';

  // Anyone can call a server action with any value, so check the skills here.
  if (!Array.isArray(skills)) return 'Choose skills from the list.';
  const { skills: known } = await getJobFilters();
  const chosen = known.filter((skill) => skills.includes(skill));
  if (chosen.length > MAX_SKILLS) return `Choose at most ${MAX_SKILLS} skills.`;

  try {
    await saveSkills(user.id, chosen);
  } catch (error) {
    console.error('Saving skills failed:', error instanceof Error ? error.message : 'unknown error');
    return 'Could not save your skills. Try again.';
  }
  refresh();
}
