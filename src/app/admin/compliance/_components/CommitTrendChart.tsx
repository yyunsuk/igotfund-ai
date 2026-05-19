'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';

interface Datum {
  label: string;
  cum: number;
  limit: number;
}

export function CommitTrendChart({ data }: { data: Datum[] }) {
  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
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
            domain={[0, 49]}
            width={36}
          />
          <ReferenceLine y={49} stroke="#fbbf24" strokeDasharray="3 3" />
          <Tooltip
            contentStyle={{
              background: '#0f1011',
              border: '1px solid #23252a',
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: '#d0d6e0' }}
          />
          <Line
            dataKey="cum"
            stroke="#5e6ad2"
            strokeWidth={2}
            dot={{ r: 3, fill: '#5e6ad2' }}
            name="LP 누계"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
