import { useId } from 'react';
import { Area, AreaChart, ResponsiveContainer, XAxis } from 'recharts';

export function SparklineChart({
  values,
  color = 'var(--chart-revenue)',
  isRtl,
}: {
  values: number[];
  color?: string;
  isRtl: boolean;
}) {
  const gradId = useId();
  const data = values.map((v, i) => ({ idx: i, value: v }));

  return (
    <div dir="ltr" className="h-11 w-full min-w-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.28} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="idx" hide reversed={isRtl} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.75}
            fill={`url(#${gradId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
