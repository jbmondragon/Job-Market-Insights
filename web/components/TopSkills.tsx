'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function TopSkills({
  data,
}: {
  data: { skill: string; jobs: number; share_pct: number }[];
}) {
  const height = data.length * 34 + 50;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="0"
            horizontal={false}
            vertical={true}
          />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-muted)', fontSize: 12 }}
            tickFormatter={(value: number) => `${value}%`}
          />
          <YAxis
            type="category"
            dataKey="skill"
            width={115}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--foreground)', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: 'transparent' }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as
                | { skill: string; jobs: number; share_pct: number }
                | undefined;
              if (!active || !row) return null;
              return (
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-background p-2 text-sm">
                  <div className="font-bold">{row.skill}</div>
                  <div>{row.share_pct}% of jobs</div>
                  <div>{row.jobs} jobs</div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="share_pct"
            fill="var(--chart-1)"
            maxBarSize={20}
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
