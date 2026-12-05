import { Link, useNavigate } from '@tanstack/react-router';
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Send,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { DashboardSkeleton } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ExpenseLedgerSheet,
  type ExpenseLedgerFilter,
} from '@/features/expenses/ExpenseLedgerSheet';
import { buildCashFlowDrillTarget } from '@/lib/date-ranges';
import { formatDate, formatNumber } from '@/lib/format';
import { useDashboardQuery } from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/app-store';
import type { DateRangePreset, Locale } from '@/types/domain';

const SparklineChart = lazy(() =>
  import('@/components/charts/SparklineChart').then((m) => ({ default: m.SparklineChart })),
);
const CashFlowChart = lazy(() =>
  import('@/components/charts/DashboardCharts').then((m) => ({ default: m.CashFlowChart })),
);
const AgingChart = lazy(() =>
  import('@/components/charts/DashboardCharts').then((m) => ({ default: m.AgingChart })),
);

const RANGE_OPTIONS: Array<{ value: DateRangePreset; key: string }> = [
  { value: '30d', key: 'dashboard.range30d' },
  { value: '90d', key: 'dashboard.range90d' },
  { value: '6m', key: 'dashboard.range6m' },
  { value: '12m', key: 'dashboard.range12m' },
];

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const isRtl = locale === 'ar';
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const permissions = getPermissions(user?.role);

  const [range, setRange] = useState<DateRangePreset>('12m');
  const [expenseFilter, setExpenseFilter] = useState<ExpenseLedgerFilter | null>(null);
  const query = useDashboardQuery(range);

  const handleCashFlowSelect = (period: string, series: 'revenue' | 'expenses') => {
    const target = buildCashFlowDrillTarget(period, series);
    if (target.kind === 'invoices') {
      void navigate({ to: '/invoices', search: target.search });
      return;
    }
    setExpenseFilter(target.filter);
  };

  return (
    <div className="space-y-5">
      {/* Page header & Date Range Picker */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {t('dashboard.title')}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('dashboard.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t('dashboard.range12m')}
            className="inline-flex flex-wrap rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRange(opt.value)}
                  aria-pressed={active}
                  className={cn(
                    'cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  )}
                >
                  {t(opt.key as 'dashboard.range12m')}
                </button>
              );
            })}
          </div>

          {permissions.canCreateInvoice ? (
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/invoices/new">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('dashboard.quickNewInvoice')}</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {query.isLoading ? (
        <DashboardSkeleton />
      ) : query.isError || !query.data ? (
        <ErrorState onRetry={() => void query.refetch()} isRetrying={query.isFetching} />
      ) : (
        <div className="kd-content-enter space-y-5">
          {/* KPI Grid */}
          <section
            aria-label={t('dashboard.title')}
            className="kd-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Revenue */}
            <Card>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <CardDescription>{t('dashboard.kpiRevenue')}</CardDescription>
                  <div className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                    <JodAmount fils={query.data.kpis.revenueFils} />
                  </div>
                </div>
                <div className="rounded-md bg-[var(--accent-soft)] p-2 text-[var(--accent-ink)]">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Suspense fallback={<Skeleton aria-busy="true" className="h-11 w-full" />}>
                  <SparklineChart
                    values={query.data.kpis.revenueSparkline}
                    color="var(--chart-revenue)"
                    isRtl={isRtl}
                  />
                </Suspense>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {t('dashboard.paidInvoicesCount', {
                      count: query.data.kpis.paidCount,
                    })}
                  </span>
                  <Link
                    to="/invoices"
                    search={{ status: 'paid' }}
                    className="inline-flex items-center gap-0.5 font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>{t('common.view')}</span>
                    <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Outstanding */}
            <Card>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <CardDescription>{t('dashboard.kpiOutstanding')}</CardDescription>
                  <div className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                    <JodAmount fils={query.data.kpis.outstandingFils} />
                  </div>
                </div>
                <div className="rounded-md bg-[var(--bg-subtle)] p-2 text-[var(--text-secondary)]">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Suspense fallback={<Skeleton aria-busy="true" className="h-11 w-full" />}>
                  <SparklineChart
                    values={query.data.kpis.outstandingSparkline}
                    color="var(--chart-net)"
                    isRtl={isRtl}
                  />
                </Suspense>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {t('dashboard.openInvoicesCount', {
                      count: query.data.kpis.outstandingCount,
                    })}
                  </span>
                  <Link
                    to="/invoices"
                    search={{ status: 'sent' }}
                    className="inline-flex items-center gap-0.5 font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>{t('common.view')}</span>
                    <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Overdue */}
            <Card>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <CardDescription>{t('dashboard.kpiOverdue')}</CardDescription>
                  <div className="mt-1 text-xl font-bold text-[var(--danger-text)]">
                    <JodAmount fils={query.data.kpis.overdueFils} />
                  </div>
                </div>
                <div className="rounded-md bg-[var(--danger-bg)] p-2 text-[var(--danger-text)]">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Suspense fallback={<Skeleton aria-busy="true" className="h-11 w-full" />}>
                  <SparklineChart
                    values={query.data.kpis.overdueSparkline}
                    color="var(--chart-expense)"
                    isRtl={isRtl}
                  />
                </Suspense>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {t('dashboard.overdueInvoicesCount', {
                      count: query.data.kpis.overdueCount,
                    })}
                  </span>
                  <Link
                    to="/invoices"
                    search={{ status: 'overdue' }}
                    className="inline-flex items-center gap-0.5 font-medium text-[var(--danger-text)] hover:underline"
                  >
                    <span>{t('common.view')}</span>
                    <ArrowUpRight className="h-3 w-3 rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Avg Days to Pay */}
            <Card>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <CardDescription>{t('dashboard.kpiAvgDays')}</CardDescription>
                  <div className="mt-1 flex items-baseline gap-1.5 text-xl font-bold text-[var(--text-primary)]">
                    <bdi dir="ltr" className="num-tabular">
                      {formatNumber(query.data.kpis.averageDaysToPay, locale, 1)}
                    </bdi>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {t('common.daysUnit')}
                    </span>
                  </div>
                </div>
                <div className="rounded-md bg-[var(--success-bg)] p-2 text-[var(--success-text)]">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Suspense fallback={<Skeleton aria-busy="true" className="h-11 w-full" />}>
                  <SparklineChart
                    values={query.data.kpis.avgDaysSparkline}
                    color="var(--chart-aging-2)"
                    isRtl={isRtl}
                  />
                </Suspense>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>{t('dashboard.targetBenchmark')}</span>
                  <Badge variant={query.data.kpis.averageDaysToPay <= 25 ? 'success' : 'warning'}>
                    {query.data.kpis.averageDaysToPay <= 25
                      ? t('dashboard.onTarget')
                      : t('dashboard.aboveTarget')}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Charts row */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>{t('dashboard.cashFlowTitle')}</CardTitle>
                <CardDescription>{t('dashboard.cashFlowSubtitle')}</CardDescription>
              </CardHeader>
              <CardContent>
                <Suspense fallback={<Skeleton aria-busy="true" className="h-72 w-full" />}>
                  <CashFlowChart data={query.data.cashFlow} onSelectPeriod={handleCashFlowSelect} />
                </Suspense>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>{t('dashboard.agingTitle')}</CardTitle>
                <CardDescription>{t('dashboard.agingSubtitle')}</CardDescription>
              </CardHeader>
              <CardContent>
                <Suspense fallback={<Skeleton aria-busy="true" className="h-72 w-full" />}>
                  <AgingChart
                    data={query.data.aging}
                    onSelectBucket={(bucket) =>
                      void navigate({
                        to: '/invoices',
                        search: { aging: bucket },
                      })
                    }
                  />
                </Suspense>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>{t('dashboard.recentActivityTitle')}</CardTitle>
                <CardDescription>{t('dashboard.recentActivitySubtitle')}</CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/invoices">{t('dashboard.viewAllInvoices')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {query.data.recentActivity.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  {t('dashboard.noActivity')}
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-default)]">
                  {query.data.recentActivity.map((act) => {
                    const isInvoice = act.entityId.startsWith('inv-');
                    const isCustomer = act.entityId.startsWith('cust-');
                    const ActivityIcon =
                      act.type === 'invoice_paid'
                        ? CheckCircle2
                        : act.type === 'invoice_sent'
                          ? Send
                          : act.type === 'invoice_cancelled'
                            ? Ban
                            : FileText;
                    const iconColorClass =
                      act.type === 'invoice_paid'
                        ? 'bg-[var(--success-bg)] text-[var(--success-text)]'
                        : act.type === 'invoice_cancelled'
                          ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]';
                    return (
                      <li
                        key={act.id}
                        className="flex flex-col justify-between gap-1.5 py-2.5 text-sm sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className={cn(
                              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                              iconColorClass,
                            )}
                          >
                            <ActivityIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {isInvoice ? (
                                <Link
                                  to="/invoices/$invoiceId"
                                  params={{ invoiceId: act.entityId }}
                                  className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-ink)] hover:underline"
                                >
                                  {t(`dashboard.activityTypes.${act.type}`, {
                                    label: act.entityLabel,
                                  })}
                                </Link>
                              ) : isCustomer ? (
                                <Link
                                  to="/customers/$customerId"
                                  params={{ customerId: act.entityId }}
                                  className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-ink)] hover:underline"
                                >
                                  {t(`dashboard.activityTypes.${act.type}`, {
                                    label: act.entityLabel,
                                  })}
                                </Link>
                              ) : (
                                <span className="font-medium text-[var(--text-primary)]">
                                  {t(`dashboard.activityTypes.${act.type}`, {
                                    label: act.entityLabel,
                                  })}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              <span>{locale === 'ar' ? act.actorNameAr : act.actorNameEn}</span>
                              <span className="mx-1.5">•</span>
                              <span>{formatDate(act.timestamp.slice(0, 10), locale)}</span>
                            </div>
                          </div>
                        </div>
                        {typeof act.amountFils === 'number' ? (
                          <div className="shrink-0 ps-9 text-sm font-semibold sm:ps-0">
                            <JodAmount fils={act.amountFils} />
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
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
