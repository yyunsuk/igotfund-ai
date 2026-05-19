'use client';

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { fmtShortWon } from '@/lib/formatters';

interface Datum {
  label: string;
  distribution: number;
  refund: number;
  cum: number;
}

export function CashflowChart({ data }: { data: Datum[] }) {
  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="lav" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5e6ad2" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#5e6ad2" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="amber" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#23252a" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#62666d"
            tick={{ fill: '#8a8f98', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            stroke="#62666d"
            tick={{ fill: '#8a8f98', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => (v >= 1e8 ? `${(v / 1e8).toFixed(0)}억` : v >= 1e7 ? `${(v / 1e7).toFixed(0)}천만` : v >= 1e4 ? `${(v / 1e4).toFixed(0)}만` : `${v}`)}
            width={48}
          />
          <Tooltip
            contentStyle={{
              background: '#0f1011',
              border: '1px solid #23252a',
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: '#d0d6e0' }}
            formatter={(value) => fmtShortWon(Number(value))}
          />
          <Area
            dataKey="distribution"
            stroke="#5e6ad2"
            strokeWidth={1.5}
            fill="url(#lav)"
            name="분배"
          />
          <Area
            dataKey="refund"
            stroke="#fbbf24"
            strokeWidth={1.5}
            fill="url(#amber)"
            name="환급"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
