import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { JodChartTooltip, RtlChartContainer } from '@/components/charts/RtlChartContainer';
import { filsToJod, formatCompactJodAxis } from '@/lib/format';
import type {
  ExpenseBreakdownPoint,
  ExpenseCategory,
  Locale,
  StatusBreakdownPoint,
} from '@/types/domain';

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  salaries: 'var(--chart-revenue)',
  inventory_supplies: 'var(--chart-aging-1)',
  rent_utilities: 'var(--chart-aging-2)',
  logistics_fuel: 'var(--chart-aging-3)',
  marketing_legal: 'var(--chart-aging-4)',
  cloud_telecom: 'var(--chart-aging-5)',
};

const STATUS_COLORS: Record<StatusBreakdownPoint['status'], string> = {
  paid: 'var(--chart-aging-2)',
  sent: 'var(--chart-revenue)',
  overdue: 'var(--chart-aging-5)',
  draft: 'var(--text-muted)',
  cancelled: 'var(--border-strong)',
};

export function ExpenseCategoryChart({ data }: { data: ExpenseBreakdownPoint[] }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData = data.map((item) => ({
    category: item.category,
    label: t(`reports.categories.${item.category}`),
    amount: filsToJod(item.amountFils),
    share: item.sharePercent,
    color: CATEGORY_COLORS[item.category],
  }));

  return (
    <RtlChartContainer heightClass="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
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
            width={132}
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
              <JodChartTooltip active={active} payload={payload} label={label} />
            )}
          />
          <Bar
            dataKey="amount"
            name={t('reports.expensesTotal')}
            background={{ fill: 'var(--chart-track)', radius: 6 }}
            radius={[6, 6, 6, 6]}
            minPointSize={4}
            maxBarSize={20}
            isAnimationActive={false}
          >
            {chartData.map((entry) => (
              <Cell key={entry.category} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </RtlChartContainer>
  );
}

export function StatusDistributionChart({ data }: { data: StatusBreakdownPoint[] }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData = data.map((item) => ({
    status: item.status,
    label: t(`invoices.statuses.${item.status}`),
    amount: filsToJod(item.amountFils),
    count: item.count,
    color: STATUS_COLORS[item.status],
  }));

  return (
    <RtlChartContainer heightClass="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: isRtl ? 4 : 12, left: isRtl ? 12 : 4, bottom: 4 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeOpacity={0.6}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            reversed={isRtl}
            tick={{ fontSize: 11, fill: 'var(--text-primary)' }}
            axisLine={{ stroke: 'var(--border-default)' }}
            tickLine={false}
          />
          <YAxis
            orientation={isRtl ? 'right' : 'left'}
            width={60}
            tickFormatter={(val: number) => formatCompactJodAxis(val, locale)}
            tick={{
              fontSize: 11,
              fill: 'var(--text-secondary)',
              direction: isRtl ? 'rtl' : 'ltr',
            }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--chart-cursor)', radius: 6 }}
            content={({ active, payload, label }) => (
              <JodChartTooltip active={active} payload={payload} label={label} />
            )}
          />
          <Bar
            dataKey="amount"
            name={t('reports.invoicedTotal')}
            radius={[6, 6, 0, 0]}
            maxBarSize={36}
            isAnimationActive={false}
          >
            {chartData.map((entry) => (
              <Cell key={entry.status} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </RtlChartContainer>
  );
}
