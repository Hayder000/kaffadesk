import { Link, useNavigate } from '@tanstack/react-router';
import { Download, Printer } from 'lucide-react';
import { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { DashboardSkeleton } from '@/components/common/LoadingState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ExpenseLedgerSheet,
  type ExpenseLedgerFilter,
} from '@/features/expenses/ExpenseLedgerSheet';
import { downloadCsv } from '@/lib/csv';
import { buildCashFlowDrillTarget, presetToDateBounds } from '@/lib/date-ranges';
import { filsToJod, formatNumber, formatPeriodLabel } from '@/lib/format';
import { useReportsQuery } from '@/lib/mock-api/queries';
import { cn } from '@/lib/utils';
import type { DateRangePreset, Locale, ReportGrouping } from '@/types/domain';

const CashFlowChart = lazy(() =>
  import('@/components/charts/DashboardCharts').then((m) => ({ default: m.CashFlowChart })),
);
const ExpenseCategoryChart = lazy(() =>
  import('@/components/charts/ReportsCharts').then((m) => ({
    default: m.ExpenseCategoryChart,
  })),
);
const StatusDistributionChart = lazy(() =>
  import('@/components/charts/ReportsCharts').then((m) => ({
    default: m.StatusDistributionChart,
  })),
);

const RANGE_OPTIONS: Array<{ value: DateRangePreset; key: string }> = [
  { value: '30d', key: 'dashboard.range30d' },
  { value: '90d', key: 'dashboard.range90d' },
  { value: '6m', key: 'dashboard.range6m' },
  { value: '12m', key: 'dashboard.range12m' },
];

export function ReportsPage() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const navigate = useNavigate();
  const [range, setRange] = useState<DateRangePreset>('12m');
  const [grouping, setGrouping] = useState<ReportGrouping>('monthly');
  const [expenseFilter, setExpenseFilter] = useState<ExpenseLedgerFilter | null>(null);

  const query = useReportsQuery(range, grouping);

  const handleCashFlowSelect = (period: string, series: 'revenue' | 'expenses') => {
    const target = buildCashFlowDrillTarget(period, series);
    if (target.kind === 'invoices') {
      void navigate({ to: '/invoices', search: target.search });
      return;
    }
    setExpenseFilter(target.filter);
  };

  const handleExportCsv = () => {
    if (!query.data) return;
    downloadCsv(
      `kaffadesk-cashflow-${range}-${grouping}.csv`,
      [
        'Period',
        t('dashboard.revenueSeries'),
        t('dashboard.expensesSeries'),
        t('dashboard.netSeries'),
      ],
      query.data.cashFlowSeries.map((pt) => [
        formatPeriodLabel(pt.period, locale),
        filsToJod(pt.revenueFils).toFixed(3),
        filsToJod(pt.expensesFils).toFixed(3),
        filsToJod(pt.netFils).toFixed(3),
      ]),
    );
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('reports.title')}</h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('reports.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRange(opt.value)}
                aria-pressed={range === opt.value}
                className={cn(
                  'cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium',
                  range === opt.value
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                {t(opt.key as 'dashboard.range12m')}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
            {(['monthly', 'quarterly'] as ReportGrouping[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrouping(g)}
                aria-pressed={grouping === g}
                className={cn(
                  'cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium',
                  grouping === g
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                {g === 'monthly' ? t('reports.groupingMonthly') : t('reports.groupingQuarterly')}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!query.data}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('reports.exportReport')}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()} className="gap-1.5">
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('common.print')}</span>
          </Button>
        </div>
      </div>

      {query.isLoading ? (
        <DashboardSkeleton />
      ) : query.isError || !query.data ? (
        <ErrorState onRetry={() => void query.refetch()} isRetrying={query.isFetching} />
      ) : (
        <div className="kd-content-enter space-y-5">
          <div className="kd-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{t('reports.invoicedTotal')}</CardDescription>
                <div className="text-lg font-bold">
                  <JodAmount fils={query.data.totals.invoicedFils} />
                </div>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{t('reports.collectedTotal')}</CardDescription>
                <div className="text-lg font-bold text-[var(--chart-revenue)]">
                  <JodAmount fils={query.data.totals.collectedFils} />
                </div>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{t('reports.expensesTotal')}</CardDescription>
                <div className="text-lg font-bold text-[var(--chart-expense)]">
                  <JodAmount fils={query.data.totals.expensesFils} />
                </div>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{t('reports.netCashFlow')}</CardDescription>
                <div className="text-lg font-bold text-[var(--success-text)]">
                  <JodAmount fils={query.data.totals.netCashFlowFils} />
                </div>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{t('reports.collectionRate')}</CardDescription>
                <div className="text-lg font-bold">
                  <bdi dir="ltr" className="num-tabular">
                    {formatNumber(query.data.totals.collectionRatePercent, locale, 1)}%
                  </bdi>
                </div>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t('reports.cashFlowChartTitle')}</CardTitle>
              <CardDescription>{t('dashboard.cashFlowSubtitle')}</CardDescription>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<Skeleton aria-busy="true" className="h-72 w-full" />}>
                <CashFlowChart
                  data={query.data.cashFlowSeries}
                  onSelectPeriod={handleCashFlowSelect}
                />
              </Suspense>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.expensesChartTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Suspense fallback={<Skeleton aria-busy="true" className="h-72 w-full" />}>
                  <ExpenseCategoryChart
                    data={query.data.expensesByCategory}
                    onSelectCategory={(category) => setExpenseFilter({ range, category })}
                  />
                </Suspense>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('reports.statusChartTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                <Suspense fallback={<Skeleton aria-busy="true" className="h-72 w-full" />}>
                  <StatusDistributionChart
                    data={query.data.statusDistribution}
                    onSelectStatus={(status) => {
                      const { dateFrom, dateTo } = presetToDateBounds(range);
                      void navigate({
                        to: '/invoices',
                        search: {
                          status,
                          dateFrom,
                          dateTo,
                        },
                      });
                    }}
                  />
                </Suspense>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t('reports.topCustomersTitle')}</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Mobile Cards */}
              <div className="space-y-2.5 md:hidden">
                {query.data.topCustomers.map((tc) => (
                  <div
                    key={tc.customerId}
                    className="rounded-md border border-[var(--border-default)] p-3"
                  >
                    <Link
                      to="/customers/$customerId"
                      params={{ customerId: tc.customerId }}
                      className="block font-medium text-[var(--accent-ink)] hover:underline"
                    >
                      {locale === 'ar' ? tc.nameAr : tc.nameEn}
                    </Link>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-[var(--text-secondary)]">
                          {t('customers.totalBilled')}
                        </div>
                        <JodAmount fils={tc.totalBilledFils} className="font-semibold" />
                      </div>
                      <div>
                        <div className="text-[var(--text-secondary)]">
                          {t('customers.totalPaid')}
                        </div>
                        <JodAmount
                          fils={tc.paidFils}
                          className="font-semibold text-[var(--success-text)]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop/Tablet Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-sm">
                  <thead className="border-b border-[var(--border-default)] text-xs text-[var(--text-secondary)]">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-start font-semibold">
                        {t('invoices.columnsMap.customer')}
                      </th>
                      <th scope="col" className="px-3 py-2 text-end font-semibold">
                        {t('customers.invoiceCount')}
                      </th>
                      <th scope="col" className="px-3 py-2 text-end font-semibold">
                        {t('customers.totalBilled')}
                      </th>
                      <th scope="col" className="px-3 py-2 text-end font-semibold">
                        {t('customers.totalPaid')}
                      </th>
                      <th scope="col" className="px-3 py-2 text-end font-semibold">
                        {t('customers.outstanding')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {query.data.topCustomers.map((tc) => (
                      <tr key={tc.customerId} className="hover:bg-[var(--bg-subtle)]/60">
                        <td className="px-3 py-2">
                          <Link
                            to="/customers/$customerId"
                            params={{ customerId: tc.customerId }}
                            className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-ink)] hover:underline"
                          >
                            {locale === 'ar' ? tc.nameAr : tc.nameEn}
                          </Link>
                        </td>
                        <td className="num-tabular px-3 py-2 text-end text-xs">
                          {formatNumber(tc.invoiceCount, locale)}
                        </td>
                        <td className="px-3 py-2 text-end font-medium">
                          <JodAmount fils={tc.totalBilledFils} />
                        </td>
                        <td className="px-3 py-2 text-end text-[var(--success-text)]">
                          <JodAmount fils={tc.paidFils} />
                        </td>
                        <td className="px-3 py-2 text-end">
                          <JodAmount fils={tc.outstandingFils} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <ExpenseLedgerSheet
        filter={expenseFilter}
        open={Boolean(expenseFilter)}
        onOpenChange={(open) => {
          if (!open) setExpenseFilter(null);
        }}
      />
    </div>
  );
}
