'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { ComponentProps } from 'react';
import type { DomainSlice } from '../_lib/calc';

type TooltipFormatter = NonNullable<ComponentProps<typeof Tooltip>['formatter']>;
const formatPct: TooltipFormatter = (v, name) => [`${v}%`, String(name)];

export function DomainDonut({ slices }: { slices: DomainSlice[] }) {
  const data = slices.map((s) => ({
    name: s.domain,
    value: Math.round(s.weight * 1000) / 10, // pct with 1 decimal
    color: s.color,
  }));

  return (
    <div className="relative">
      <div className="h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={70}
              paddingAngle={2}
              startAngle={90}
              endAngle={-270}
              stroke="var(--surface-1)"
              strokeWidth={2}
            >
              {data.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              cursor={false}
              contentStyle={{
                background: 'var(--surface-2)',
                border: '1px solid var(--hairline-strong)',
                borderRadius: 6,
                fontSize: 12,
                color: 'var(--ink)',
              }}
              formatter={formatPct}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* center text */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div className="t-caption text-[var(--ink-tertiary)]">도메인</div>
          <div className="mono text-[14px] text-[var(--ink)] font-medium">{slices.length}개</div>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {data.map((d) => (
          <div key={d.name} className="flex items-center gap-2 text-[12px]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ background: d.color }}
            />
            <span className="text-[var(--ink-muted)] flex-1 truncate" style={{ color: d.color }}>
              {d.name}
            </span>
            <span className="mono text-[var(--ink-subtle)]">{d.value.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
