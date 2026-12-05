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
import {
  ChartDrillFooter,
  JodChartTooltip,
  RtlChartContainer,
} from '@/components/charts/RtlChartContainer';
import { extractBarDatumPayload } from '@/components/charts/chart-utils';
import { filsToJod, formatCompactJodAxis, formatNumber, formatPeriodLabel } from '@/lib/format';
import type { AgingBucketKey, AgingBucketPoint, CashFlowPoint, Locale } from '@/types/domain';

interface CashFlowChartRow {
  period: string;
  revenue: number;
  expenses: number;
  net: number;
}

interface AgingChartRow {
  bucket: AgingBucketKey;
  label: string;
  amount: number;
  count: number;
  color: string;
}

const AGING_COLORS: Record<AgingBucketPoint['bucket'], string> = {
  current: 'var(--chart-aging-1)',
  days_1_30: 'var(--chart-aging-2)',
  days_31_60: 'var(--chart-aging-3)',
  days_61_90: 'var(--chart-aging-4)',
  days_90_plus: 'var(--chart-aging-5)',
};

export function CashFlowChart({
  data,
  onSelectPeriod,
}: {
  data: CashFlowPoint[];
  onSelectPeriod?: (period: string, series: 'revenue' | 'expenses') => void;
}) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData: CashFlowChartRow[] = data.map((d) => ({
    period: d.period,
    revenue: filsToJod(d.revenueFils),
    expenses: filsToJod(d.expensesFils),
    net: filsToJod(d.netFils),
  }));

  const clickHint = onSelectPeriod ? t('dashboard.cashFlowClickHint') : undefined;

  return (
    <RtlChartContainer
      heightClass="h-72"
      legend={
        <>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: 'var(--chart-revenue)' }}
            />
            <span>{t('dashboard.revenueSeries')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: 'var(--chart-expense)', opacity: 0.85 }}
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
      footer={
        onSelectPeriod && clickHint ? (
          <ChartDrillFooter
            hint={clickHint}
            items={chartData.flatMap((row) => [
              {
                key: `${row.period}-revenue`,
                label: `${formatPeriodLabel(row.period, locale, true)} — ${t('dashboard.revenueSeries')}`,
                onSelect: () => onSelectPeriod(row.period, 'revenue'),
              },
              {
                key: `${row.period}-expenses`,
                label: `${formatPeriodLabel(row.period, locale, true)} — ${t('dashboard.expensesSeries')}`,
                onSelect: () => onSelectPeriod(row.period, 'expenses'),
              },
            ])}
          />
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          barGap={3}
          barCategoryGap="24%"
          margin={{ top: 10, right: isRtl ? 4 : 12, left: isRtl ? 12 : 4, bottom: 4 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeOpacity={0.65}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="period"
            reversed={isRtl}
            tickFormatter={(val: string) => formatPeriodLabel(val, locale, false)}
            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
            axisLine={{ stroke: 'var(--border-default)' }}
            tickLine={false}
          />
          <YAxis
            orientation={isRtl ? 'right' : 'left'}
            width={64}
            tickFormatter={(val: number) => formatCompactJodAxis(val, locale)}
            tick={{
              fontSize: 11,
              fill: 'var(--text-secondary)',
              direction: isRtl ? 'rtl' : 'ltr',
              textAnchor: 'end',
            }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--chart-cursor)', radius: 6 }}
            content={({ active, payload, label }) => (
              <JodChartTooltip
                active={active}
                payload={payload}
                label={label}
                formatLabel={(p) => formatPeriodLabel(p, locale, true)}
                hint={clickHint}
              />
            )}
          />
          <Bar
            dataKey="revenue"
            name={t('dashboard.revenueSeries')}
            fill="var(--chart-revenue)"
            radius={[4, 4, 0, 0]}
            minPointSize={6}
            maxBarSize={18}
            cursor={onSelectPeriod ? 'pointer' : undefined}
            onClick={(datum, _index, event) => {
              event.stopPropagation();
              const row = extractBarDatumPayload<CashFlowChartRow>(datum);
              if (row) onSelectPeriod?.(row.period, 'revenue');
            }}
            isAnimationActive={false}
          />
          <Bar
            dataKey="expenses"
            name={t('dashboard.expensesSeries')}
            fill="var(--chart-expense)"
            fillOpacity={0.85}
            radius={[4, 4, 0, 0]}
            minPointSize={6}
            maxBarSize={18}
            cursor={onSelectPeriod ? 'pointer' : undefined}
            onClick={(datum, _index, event) => {
              event.stopPropagation();
              const row = extractBarDatumPayload<CashFlowChartRow>(datum);
              if (row) onSelectPeriod?.(row.period, 'expenses');
            }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="net"
            name={t('dashboard.netSeries')}
            stroke="var(--chart-net)"
            strokeWidth={2}
            strokeDasharray="4 3"
            dot={false}
            activeDot={{
              r: 4,
              fill: 'var(--chart-net)',
              stroke: 'var(--bg-surface)',
              strokeWidth: 2,
            }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </RtlChartContainer>
  );
}

export function AgingChart({
  data,
  onSelectBucket,
}: {
  data: AgingBucketPoint[];
  onSelectBucket?: (bucket: AgingBucketKey) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData: AgingChartRow[] = data.map((item) => ({
    bucket: item.bucket,
    label: t(`dashboard.agingBuckets.${item.bucket}`),
    amount: filsToJod(item.amountFils),
    count: item.count,
    color: AGING_COLORS[item.bucket],
  }));

  const clickHint = onSelectBucket ? t('dashboard.chartClickHint') : undefined;

  return (
    <RtlChartContainer
      heightClass="h-72"
      footer={
        onSelectBucket && clickHint ? (
          <ChartDrillFooter
            hint={clickHint}
            items={chartData.map((row) => ({
              key: row.bucket,
              label: `${row.label} (${formatNumber(row.count, locale)})`,
              onSelect: () => onSelectBucket(row.bucket),
            }))}
          />
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          className={onSelectBucket ? 'cursor-pointer' : undefined}
          onClick={(state) => {
            if (!onSelectBucket || state.activeLabel === undefined) return;
            const found = chartData.find((d) => d.label === String(state.activeLabel));
            if (found) onSelectBucket(found.bucket);
          }}
          margin={{ top: 8, right: isRtl ? 6 : 16, left: isRtl ? 16 : 6, bottom: 4 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeOpacity={0.6}
            strokeDasharray="3 3"
            horizontal={false}
          />
          <XAxis
            type="number"
            reversed={isRtl}
            tickFormatter={(val: number) => formatCompactJodAxis(val, locale)}
            tick={{
              fontSize: 11,
              fill: 'var(--text-secondary)',
              direction: isRtl ? 'rtl' : 'ltr',
            }}
            axisLine={{ stroke: 'var(--border-default)' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            orientation={isRtl ? 'right' : 'left'}
            width={106}
            style={onSelectBucket ? { cursor: 'pointer' } : undefined}
            onClick={(tick, _index, event) => {
              event.stopPropagation();
              if (!onSelectBucket || !tick || typeof tick !== 'object' || !('value' in tick)) {
                return;
              }
              const labelStr = String((tick as { value: unknown }).value);
              const found = chartData.find((d) => d.label === labelStr);
              if (found) onSelectBucket(found.bucket);
            }}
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
            cursor={{ fill: 'var(--chart-cursor)', radius: 6 }}
            content={({ active, payload, label }) => (
              <JodChartTooltip active={active} payload={payload} label={label} hint={clickHint} />
            )}
          />
          <Bar
            dataKey="amount"
            name={t('dashboard.kpiOutstanding')}
            background={{ fill: 'var(--chart-track)', radius: 6 }}
            radius={[6, 6, 6, 6]}
            minPointSize={8}
            maxBarSize={20}
            cursor={onSelectBucket ? 'pointer' : undefined}
            onClick={(datum, _index, event) => {
              event.stopPropagation();
              const row = extractBarDatumPayload<AgingChartRow>(datum);
              if (row) onSelectBucket?.(row.bucket);
            }}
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
