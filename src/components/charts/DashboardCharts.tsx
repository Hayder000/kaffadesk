import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { JodChartTooltip, RtlChartContainer } from '@/components/charts/RtlChartContainer';
import { filsToJod, formatCompactJodAxis, formatPeriodLabel } from '@/lib/format';
import type { AgingBucketPoint, CashFlowPoint, Locale } from '@/types/domain';

const AGING_COLORS: Record<AgingBucketPoint['bucket'], string> = {
  current: 'var(--chart-aging-1)',
  days_1_30: 'var(--chart-aging-2)',
  days_31_60: 'var(--chart-aging-3)',
  days_61_90: 'var(--chart-aging-4)',
  days_90_plus: 'var(--chart-aging-5)',
};

export function CashFlowChart({ data }: { data: CashFlowPoint[] }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';
  const hatchId = useId();

  const chartData = data.map((d) => ({
    period: d.period,
    revenue: filsToJod(d.revenueFils),
    expenses: filsToJod(d.expensesFils),
    net: filsToJod(d.netFils),
  }));

  return (
    <RtlChartContainer
      heightClass="h-72"
      legend={
        <>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-2.5 w-3 rounded-[2px]"
              style={{ backgroundColor: 'var(--chart-revenue)' }}
            />
            <span>{t('dashboard.revenueSeries')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-2.5 w-3 rounded-[2px] border border-[var(--chart-expense)]"
              style={{
                background:
                  'repeating-linear-gradient(45deg, var(--chart-expense), var(--chart-expense) 2px, transparent 2px, transparent 5px)',
              }}
            />
            <span>{t('dashboard.expensesSeries')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-0.5 w-4 border-t-2 border-dashed"
              style={{ borderColor: 'var(--chart-net)' }}
            />
            <span>{t('dashboard.netSeries')}</span>
          </span>
        </>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 10, right: isRtl ? 4 : 12, left: isRtl ? 12 : 4, bottom: 4 }}
        >
          <defs>
            <pattern
              id={hatchId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" fill="var(--chart-expense)" fillOpacity={0.22} />
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--chart-expense)" strokeWidth="2.2" />
            </pattern>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="period"
            reversed={isRtl}
            tickFormatter={(val: string) => formatPeriodLabel(val, locale)}
            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
            axisLine={{ stroke: 'var(--border-default)' }}
            tickLine={false}
          />
          <YAxis
            orientation={isRtl ? 'right' : 'left'}
            width={52}
            tickFormatter={(val: number) => formatCompactJodAxis(val, locale)}
            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={({ active, payload, label }) => (
              <JodChartTooltip
                active={active}
                payload={payload}
                label={label}
                formatLabel={(p) => formatPeriodLabel(p, locale)}
              />
            )}
          />
          <Bar
            dataKey="revenue"
            name={t('dashboard.revenueSeries')}
            fill="var(--chart-revenue)"
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
            isAnimationActive={false}
          />
          <Bar
            dataKey="expenses"
            name={t('dashboard.expensesSeries')}
            fill={`url(#${hatchId})`}
            stroke="var(--chart-expense)"
            strokeWidth={1}
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="net"
            name={t('dashboard.netSeries')}
            stroke="var(--chart-net)"
            strokeWidth={2}
            strokeDasharray="4 3"
            dot={{ r: 3, fill: 'var(--chart-net)', strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </RtlChartContainer>
  );
}

export function AgingChart({ data }: { data: AgingBucketPoint[] }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData = data.map((item) => ({
    bucket: item.bucket,
    label: t(`dashboard.agingBuckets.${item.bucket}`),
    amount: filsToJod(item.amountFils),
    count: item.count,
    color: AGING_COLORS[item.bucket],
  }));

  return (
    <RtlChartContainer heightClass="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: isRtl ? 6 : 16, left: isRtl ? 16 : 6, bottom: 4 }}
        >
          <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            reversed={isRtl}
            tickFormatter={(val: number) => formatCompactJodAxis(val, locale)}
            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
            axisLine={{ stroke: 'var(--border-default)' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            orientation={isRtl ? 'right' : 'left'}
            width={106}
            tick={{
              fontSize: 11,
              fill: 'var(--text-primary)',
              direction: isRtl ? 'rtl' : 'ltr',
              textAnchor: 'end',
            }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={({ active, payload, label }) => (
              <JodChartTooltip active={active} payload={payload} label={label} />
            )}
          />
          <Bar
            dataKey="amount"
            name={t('dashboard.kpiOutstanding')}
            radius={isRtl ? [4, 0, 0, 4] : [0, 4, 4, 0]}
            maxBarSize={26}
            isAnimationActive={false}
          >
            {chartData.map((entry) => (
              <Cell key={entry.bucket} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </RtlChartContainer>
  );
}
