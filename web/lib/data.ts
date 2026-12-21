import { io } from 'next/cache';
import { api } from '@/lib/api';

export type Summary = {
  active_jobs: number;
  companies: number;
  pct_with_salary: number | null;
  last_refresh_at: string | null;
  data_since: string | null;
  fx_as_of: string | null;
};
export type SkillShare = { skill: string; jobs: number; share_pct: number };
export type SkillGrowth = { skill: string; recent: number; prior: number; growth_pct: number | null };
export type Salary = { skill: string; n: number; p25_usd: number; median_usd: number; p75_usd: number };
export type SkillPair = { skill_a: string; skill_b: string; jobs: number };

type Role = string | undefined;
export const getSummary = (role: Role) => api<Summary>('/meta/summary', { role });
export const getTopSkills = (role: Role) => api<SkillShare[]>('/skills/trending', { role, limit: '15' });
export const getRisingSkills = (role: Role) => api<SkillGrowth[]>('/skills/rising', { role });
export const getSalaries = (role: Role) => api<Salary[]>('/salaries', { role });
export const getSkillPairs = (role: Role) => api<SkillPair[]>('/skills/pairs', { role, limit: '250' });

export const formatDate = (value: string | number) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

/**
 * The date growth can first be measured, or null once it has passed. Jobs older than the
 * first run were never collected, so before then every skill would look like it is rising.
 */
export async function growthAvailableFrom(summary: Summary) {
  if (!summary.data_since) return null;
  const from = new Date(summary.data_since).getTime() + 56 * 24 * 60 * 60 * 1000;
  await io(); // Next.js needs this before reading the clock, or it would prerender the time.
  return from > Date.now() ? formatDate(from) : null;
}
