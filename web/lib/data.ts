import { io } from 'next/cache';
import { api, apiPost } from '@/lib/api';
import { formatDate } from '@/lib/format';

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
export type Job = {
  job_key: string;
  source: string;
  job_url: string | null;
  title: string;
  company: string;
  location: string | null;
  posted_at: string | null;
  skills: string[];
};
export type JobResults = {
  total: number;
  page: number;
  page_size: number;
  items: Job[];
};
export type JobFilters = { roles: string[]; skills: string[] };
export type Fit = {
  jobs: number;
  matched: number;
  coverage: number;
  learn: { skill: string; share_pct: number; extra_jobs: number; extra_pct: number }[];
};
export type SourceQuality = {
  source: string;
  last_run_status: string;
  last_run_at: string;
  active_jobs: number;
  pct_with_salary: number | null;
  pct_with_3_skills: number | null;
  pct_duplicates: number | null;
};

type Role = string | undefined;
export const getSummary = (role: Role) => api<Summary>('/meta/summary', { role });
export const getTopSkills = (role: Role) => api<SkillShare[]>('/skills/trending', { role, limit: '15' });
export const getRisingSkills = (role: Role) => api<SkillGrowth[]>('/skills/rising', { role });
export const getSalaries = (role: Role) => api<Salary[]>('/salaries', { role });
export const getSkillPairs = (role: Role) => api<SkillPair[]>('/skills/pairs', { role, limit: '250' });
export const getJobFilters = () => api<JobFilters>('/meta/filters');
export const getFit = (role: Role, skills: string[]) => apiPost<Fit>('/fit', { role, skills });
export const getSourceQuality = () => api<SourceQuality[]>('/meta/quality');
export const getJobs = ({ page, ...filters }: { q?: string; role: Role; skill?: string; page: number }) =>
  api<JobResults>('/jobs', { ...filters, page: String(page), page_size: '25' });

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
