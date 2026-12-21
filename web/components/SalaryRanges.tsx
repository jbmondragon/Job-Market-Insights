'use client';

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function SalaryRanges({
  data,
}: {
  data: {
    skill: string;
    n: number;
    p25_usd: number;
    median_usd: number;
    p75_usd: number;
  }[];
}) {
  const chartData = data.map((row) => ({
    ...row,
    label: `${row.skill} (n=${row.n})`,
    p25Start: row.p25_usd,
    middleHalf: row.p75_usd - row.p25_usd,
  }));
  const step = 50_000;
  const steps = Math.ceil(Math.max(...data.map((row) => row.p75_usd)) / step);
  const ticks = Array.from({ length: steps + 1 }, (_, i) => i * step);
  const height = data.length * 34 + 50;

  return (
    <div>
      <div className="mb-2 flex items-center gap-4 text-xs text-[var(--chart-muted)]">
        <span className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-4 rounded-sm"
            style={{ backgroundColor: 'var(--chart-1)' }}
          />
          middle half of salaries
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: 'var(--foreground)',
              boxShadow: '0 0 0 2px var(--background)',
            }}
          />
          median
        </span>
      </div>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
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
              domain={[0, steps * step]}
              ticks={ticks}
              tickFormatter={(value: number) => (value ? `$${value / 1000}K` : '$0')}
            />
            <YAxis
              type="category"
              dataKey="label"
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
                  | {
                      skill: string;
                      n: number;
                      p25_usd: number;
                      median_usd: number;
                      p75_usd: number;
                    }
                  | undefined;
                if (!active || !row) return null;
                const usd = (value: number) =>
                  `$${Math.round(value / 1000)}K`;
                return (
                  <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-background p-2 text-sm">
                    <div className="font-bold">{row.skill}</div>
                    <div>25th percentile: {usd(row.p25_usd)}</div>
                    <div>Median: {usd(row.median_usd)}</div>
                    <div>75th percentile: {usd(row.p75_usd)}</div>
                    <div>{row.n} salaries</div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="p25Start"
              stackId="salary"
              fill="transparent"
              maxBarSize={20}
              isAnimationActive={false}
              legendType="none"
              radius={0}
            />
            <Bar
              dataKey="middleHalf"
              stackId="salary"
              fill="var(--chart-1)"
              maxBarSize={20}
              radius={4}
              isAnimationActive={false}
            />
            {/* ReferenceDot, because Scatter has no x value when the category axis is vertical. */}
            {chartData.map((row) => (
              <ReferenceDot
                key={row.label}
                x={row.median_usd}
                y={row.label}
                r={5}
                fill="var(--foreground)"
                stroke="var(--background)"
                strokeWidth={2}
                style={{ pointerEvents: 'none' }}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
