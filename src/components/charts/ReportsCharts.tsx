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
import {
  ChartDrillFooter,
  JodChartTooltip,
  RtlChartContainer,
} from '@/components/charts/RtlChartContainer';
import { extractBarDatumPayload } from '@/components/charts/chart-utils';
import { filsToJod, formatCompactJodAxis, formatNumber } from '@/lib/format';
import type {
  ExpenseBreakdownPoint,
  ExpenseCategory,
  InvoiceStatus,
  Locale,
  StatusBreakdownPoint,
} from '@/types/domain';

interface CategoryChartRow {
  category: ExpenseCategory;
  label: string;
  amount: number;
  share: number;
  color: string;
}

interface StatusChartRow {
  status: InvoiceStatus;
  label: string;
  amount: number;
  count: number;
  color: string;
}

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

export function ExpenseCategoryChart({
  data,
  onSelectCategory,
}: {
  data: ExpenseBreakdownPoint[];
  onSelectCategory?: (category: ExpenseCategory) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData: CategoryChartRow[] = data.map((item) => ({
    category: item.category,
    label: t(`reports.categories.${item.category}`),
    amount: filsToJod(item.amountFils),
    share: item.sharePercent,
    color: CATEGORY_COLORS[item.category],
  }));

  const clickHint = onSelectCategory ? t('reports.chartClickHint') : undefined;

  return (
    <RtlChartContainer
      heightClass="h-72"
      footer={
        onSelectCategory && clickHint ? (
          <ChartDrillFooter
            hint={clickHint}
            items={chartData.map((row) => ({
              key: row.category,
              label: `${row.label} (${formatNumber(row.share, locale, 1)}%)`,
              onSelect: () => onSelectCategory(row.category),
            }))}
          />
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          className={onSelectCategory ? 'cursor-pointer' : undefined}
          onClick={(state) => {
            if (!onSelectCategory || state.activeLabel === undefined) return;
            const found = chartData.find((d) => d.label === String(state.activeLabel));
            if (found) onSelectCategory(found.category);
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
            width={132}
            style={onSelectCategory ? { cursor: 'pointer' } : undefined}
            onClick={(tick, _index, event) => {
              event.stopPropagation();
              if (!onSelectCategory || !tick || typeof tick !== 'object' || !('value' in tick)) {
                return;
              }
              const labelStr = String((tick as { value: unknown }).value);
              const found = chartData.find((d) => d.label === labelStr);
              if (found) onSelectCategory(found.category);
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
            name={t('reports.expensesTotal')}
            background={{ fill: 'var(--chart-track)', radius: 6 }}
            radius={[6, 6, 6, 6]}
            minPointSize={8}
            maxBarSize={20}
            cursor={onSelectCategory ? 'pointer' : undefined}
            onClick={(datum, _index, event) => {
              event.stopPropagation();
              const row = extractBarDatumPayload<CategoryChartRow>(datum);
              if (row) onSelectCategory?.(row.category);
            }}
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

export function StatusDistributionChart({
  data,
  onSelectStatus,
}: {
  data: StatusBreakdownPoint[];
  onSelectStatus?: (status: InvoiceStatus) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const chartData: StatusChartRow[] = data.map((item) => ({
    status: item.status,
    label: t(`invoices.statuses.${item.status}`),
    amount: filsToJod(item.amountFils),
    count: item.count,
    color: STATUS_COLORS[item.status],
  }));

  const clickHint = onSelectStatus ? t('reports.chartClickHint') : undefined;

  return (
    <RtlChartContainer
      heightClass="h-72"
      footer={
        onSelectStatus && clickHint ? (
          <ChartDrillFooter
            hint={clickHint}
            items={chartData.map((row) => ({
              key: row.status,
              label: `${row.label} (${formatNumber(row.count, locale)})`,
              onSelect: () => onSelectStatus(row.status),
            }))}
          />
        ) : undefined
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          className={onSelectStatus ? 'cursor-pointer' : undefined}
          onClick={(state) => {
            if (!onSelectStatus || state.activeLabel === undefined) return;
            const found = chartData.find((d) => d.label === String(state.activeLabel));
            if (found) onSelectStatus(found.status);
          }}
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
            style={onSelectStatus ? { cursor: 'pointer' } : undefined}
            onClick={(tick, _index, event) => {
              event.stopPropagation();
              if (!onSelectStatus || !tick || typeof tick !== 'object' || !('value' in tick)) {
                return;
              }
              const labelStr = String((tick as { value: unknown }).value);
              const found = chartData.find((d) => d.label === labelStr);
              if (found) onSelectStatus(found.status);
            }}
            tick={{ fontSize: 11, fill: 'var(--text-primary)' }}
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
              <JodChartTooltip active={active} payload={payload} label={label} hint={clickHint} />
            )}
          />
          <Bar
            dataKey="amount"
            name={t('reports.invoicedTotal')}
            radius={[6, 6, 0, 0]}
            minPointSize={6}
            maxBarSize={36}
            cursor={onSelectStatus ? 'pointer' : undefined}
            onClick={(datum, _index, event) => {
              event.stopPropagation();
              const row = extractBarDatumPayload<StatusChartRow>(datum);
              if (row) onSelectStatus?.(row.status);
            }}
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
