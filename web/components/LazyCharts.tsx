'use client';
// Loads the chart library after the rest of the page, so the page responds sooner.
import dynamic from 'next/dynamic';
import type { ComponentProps } from 'react';
import type { RisingSkills as Rising } from '@/components/RisingSkills';
import type { SalaryRanges as Salaries } from '@/components/SalaryRanges';
import type { TopSkills as Top } from '@/components/TopSkills';

const RisingChart = dynamic(() => import('@/components/RisingSkills').then((m) => m.RisingSkills), { ssr: false });
const SalaryChart = dynamic(() => import('@/components/SalaryRanges').then((m) => m.SalaryRanges), { ssr: false });
const TopChart = dynamic(() => import('@/components/TopSkills').then((m) => m.TopSkills), { ssr: false });

// Keeps the space free, so nothing moves when the chart appears. Same height as in the charts.
const space = (rows: unknown[], legend = 0) => ({ minHeight: rows.length * 34 + 50 + legend });

export const RisingSkills = ({ data }: ComponentProps<typeof Rising>) => (
  <div style={space(data)}><RisingChart data={data} /></div>
);
export const SalaryRanges = ({ data }: ComponentProps<typeof Salaries>) => (
  <div style={space(data, 24)}><SalaryChart data={data} /></div>
);
export const TopSkills = ({ data }: ComponentProps<typeof Top>) => (
  <div style={space(data)}><TopChart data={data} /></div>
);
