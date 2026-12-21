'use client';

import dynamic from 'next/dynamic';
import { useSyncExternalStore } from 'react';
import type { EChartsOption } from 'echarts';

const ReactECharts = dynamic(() => import('echarts-for-react'), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

function subscribeToColourScheme(callback: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function getColourSchemeSnapshot() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function SkillHeatmap({
  skills,
  pairs,
}: {
  skills: string[];
  pairs: { skill_a: string; skill_b: string; jobs: number }[];
}) {
  const dark = useSyncExternalStore(
    subscribeToColourScheme,
    getColourSchemeSnapshot,
    () => false,
  );

  const pairMap = new Map<string, number>();
  for (const pair of pairs) {
    const key = [pair.skill_a, pair.skill_b].sort().join('\u0000');
    pairMap.set(key, pair.jobs);
  }

  const data: (number | string)[][] = [];
  let maxJobs = 0;
  // Lower triangle. The first row and last column would be empty, so they are left out.
  for (let row = 1; row < skills.length; row += 1) {
    for (let column = 0; column < row; column += 1) {
      const jobs =
        pairMap.get([skills[column], skills[row]].sort().join('\u0000')) ?? 0;
      maxJobs = Math.max(maxJobs, jobs);
      data.push([column, row - 1, jobs]);
    }
  }

  const surface = dark ? '#0a0a0a' : '#ffffff';
  const zero = dark ? '#262626' : '#efefef';
  const text = dark ? '#ededed' : '#171717';
  const muted = dark ? '#9c9c9c' : '#666666';
  const blues = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];
  const scale = dark ? blues.toReversed() : blues;
  const height = (skills.length - 1) * 30 + 160;

  const option: EChartsOption = {
    backgroundColor: surface,
    textStyle: { fontFamily: 'Arial, Helvetica, sans-serif' },
    animation: false,
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        if (
          typeof params !== 'object' ||
          params === null ||
          !('data' in params)
        ) {
          return '';
        }
        const value = (params as { data: unknown }).data;
        if (!Array.isArray(value)) return '';
        const column = value[0];
        const row = value[1];
        const jobs = value[2];
        if (
          typeof column !== 'number' ||
          typeof row !== 'number' ||
          typeof jobs !== 'number'
        ) {
          return '';
        }
        return `${skills[column]} + ${skills[row + 1]}: ${jobs} ${jobs === 1 ? 'job' : 'jobs'}`;
      },
      backgroundColor: surface,
      borderColor: dark ? '#303030' : '#e7e7e7',
      textStyle: { color: text },
    },
    grid: {
      left: 120,
      right: 50,
      top: 90,
      bottom: 70,
    },
    xAxis: {
      type: 'category',
      data: skills.slice(0, -1),
      position: 'top',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: text, rotate: -45, interval: 0 },
    },
    yAxis: {
      type: 'category',
      data: skills.slice(1),
      inverse: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: text, interval: 0 },
    },
    visualMap: {
      type: 'continuous',
      min: 0,
      max: Math.max(maxJobs, 1),
      orient: 'horizontal',
      left: 'center',
      bottom: 10,
      text: [`${maxJobs} jobs`, '0'],
      textStyle: { color: muted },
      inRange: { color: [zero, ...scale] },
    },
    series: [
      {
        type: 'heatmap',
        data,
        itemStyle: {
          borderWidth: 2,
          borderColor: surface,
        },
      },
    ],
  };

  return (
    <div
      className="overflow-x-auto"
      role="img"
      aria-label="Heatmap of how many jobs ask for each pair of skills"
    >
      <div className="min-w-[640px]" style={{ height }}>
        <ReactECharts
          option={option}
          style={{ width: '100%', height }}
          notMerge
        />
      </div>
    </div>
  );
}
