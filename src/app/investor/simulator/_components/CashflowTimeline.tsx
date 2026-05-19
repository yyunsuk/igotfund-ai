'use client';

import {
  Area,
  ComposedChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import type { ComponentProps } from 'react';
import { fmtShortWon } from '@/lib/formatters';
import type { CashflowPoint } from '../_lib/calc';

type TooltipFormatter = NonNullable<ComponentProps<typeof Tooltip>['formatter']>;

const formatTooltip: TooltipFormatter = (v, key) => {
  const n = Number(v);
  if (key === 'flow') return [fmtShortWon(n), '이벤트'];
  if (key === 'cumulative') return [fmtShortWon(n), '누계 cash'];
  return [String(v), String(key)];
};

const KIND_COLOR = {
  outflow: 'var(--danger)',
  refund: 'var(--primary)',
  distribution: 'var(--gp-trust)',
  exit: 'var(--try-amber)',
} as const;

export function CashflowTimeline({
  points,
  commit,
}: {
  points: CashflowPoint[];
  commit: number;
}) {
  const data = points;
  const breakEvenPoint = data.find((d) => d.cumulative >= 0);

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 14, right: 16, bottom: 4, left: 4 }}
        >
          <defs>
            <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 4" stroke="var(--hairline)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--ink-tertiary)', fontSize: 10 }}
            stroke="var(--hairline)"
          />
          <YAxis
            tick={{ fill: 'var(--ink-tertiary)', fontSize: 10 }}
            stroke="var(--hairline)"
            tickFormatter={(v) => fmtShortWon(Math.round(Number(v)))}
            width={64}
          />
          <Tooltip
            cursor={{ fill: 'rgba(94,106,210,0.08)' }}
            contentStyle={{
              background: 'var(--surface-2)',
              border: '1px solid var(--hairline-strong)',
              borderRadius: 6,
              fontSize: 12,
              color: 'var(--ink)',
            }}
            formatter={formatTooltip}
          />
          <ReferenceLine y={0} stroke="var(--ink-tertiary)" strokeDasharray="3 3" />
          <ReferenceLine
            y={commit}
            stroke="var(--try-amber)"
            strokeDasharray="3 3"
            label={{
              value: `약정액 ${fmtShortWon(commit)}`,
              position: 'right',
              fill: 'var(--try-amber)',
              fontSize: 10,
            }}
          />
          <Bar dataKey="flow" radius={[3, 3, 0, 0]} barSize={14}>
            {data.map((d, i) => (
              <Cell key={i} fill={KIND_COLOR[d.kind]} />
            ))}
          </Bar>
          <Area
            type="monotone"
            dataKey="cumulative"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#cumGrad)"
          />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="mt-2 flex items-center justify-center gap-3 text-[10px] text-[var(--ink-tertiary)]">
        <Legend color={KIND_COLOR.outflow} label="출자" />
        <Legend color={KIND_COLOR.refund} label="환급" />
        <Legend color={KIND_COLOR.distribution} label="분기 분배" />
        <Legend color={KIND_COLOR.exit} label="EXIT" />
        {breakEvenPoint && (
          <span className="ml-2 text-[var(--success)]">
            ✓ Break-even: {breakEvenPoint.label}
          </span>
        )}
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-block h-2 w-2 rounded" style={{ background: color }} />
      {label}
    </span>
  );
}
