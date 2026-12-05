import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Download, Receipt } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { TableSkeleton } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { downloadCsv } from '@/lib/csv';
import { filsToJod, formatDate, formatPeriodLabel } from '@/lib/format';
import { useExpensesQuery } from '@/lib/mock-api/queries';
import type { DateRangePreset, ExpenseCategory, Locale } from '@/types/domain';

export interface ExpenseLedgerFilter {
  category?: ExpenseCategory;
  dateFrom?: string;
  dateTo?: string;
  range?: DateRangePreset;
  period?: string;
}

export function ExpenseLedgerSheet({
  filter,
  open,
  onOpenChange,
}: {
  filter: ExpenseLedgerFilter | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';

  const query = useExpensesQuery(
    {
      range: filter?.range,
      category: filter?.category,
      dateFrom: filter?.dateFrom,
      dateTo: filter?.dateTo,
    },
    open && Boolean(filter),
  );

  const items = query.data ?? [];
  const totalFils = items.reduce((sum, item) => sum + item.amountFils, 0);

  const subtitle = filter?.category
    ? t('expenses.categorySubtitle', {
        category: t(`reports.categories.${filter.category}`),
      })
    : filter?.period
      ? t('expenses.periodSubtitle', {
          period: formatPeriodLabel(filter.period, locale, true),
        })
      : t('expenses.allSubtitle');

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const suffix = filter?.category ?? filter?.period ?? filter?.range ?? 'all';
    downloadCsv(
      `kaffadesk-expenses-${suffix}.csv`,
      [
        t('expenses.reference'),
        t('expenses.date'),
        t('expenses.vendor'),
        t('expenses.category'),
        t('expenses.amount'),
      ],
      items.map((exp) => [
        exp.reference,
        exp.date,
        locale === 'ar' ? exp.vendorAr : exp.vendorEn,
        t(`reports.categories.${exp.category}`),
        filsToJod(exp.amountFils).toFixed(3),
      ]),
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="end"
        closeLabel={t('common.close')}
        className="w-full max-w-[92vw] gap-0 p-0 sm:max-w-xl"
      >
        {/* Header */}
        <div className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-5 py-4 pe-14">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--bg-subtle)] text-[var(--chart-expense)]">
              <Receipt className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                {t('expenses.drawerTitle')}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {subtitle}
              </DialogPrimitive.Description>
            </div>
          </div>
        </div>

        {/* Summary & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/50 px-5 py-3">
          <div>
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t('expenses.totalExpenses')}
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <JodAmount
                fils={totalFils}
                className="text-base font-bold text-[var(--text-primary)]"
              />
              <span className="num-tabular text-xs text-[var(--text-muted)]">
                ({t('expenses.entriesCount', { count: items.length })})
              </span>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={handleExportCsv}
            disabled={items.length === 0 || query.isLoading}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('expenses.exportCsv')}</span>
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {query.isLoading ? (
            <TableSkeleton rows={6} />
          ) : query.isError ? (
            <ErrorState onRetry={() => query.refetch()} isRetrying={query.isRefetching} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title={t('expenses.emptyTitle')}
              description={t('expenses.emptyDesc')}
            />
          ) : (
            <div className="space-y-2">
              {items.map((exp) => (
                <div
                  key={exp.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {locale === 'ar' ? exp.vendorAr : exp.vendorEn}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="num-tabular font-mono text-[11px] text-[var(--text-muted)]">
                        {exp.reference}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="num-tabular">{formatDate(exp.date, locale, 'medium')}</span>
                      {!filter?.category ? (
                        <Badge variant="default" className="text-[10px]">
                          {t(`reports.categories.${exp.category}`)}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="text-end">
                    <JodAmount fils={exp.amountFils} className="text-sm font-semibold" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
