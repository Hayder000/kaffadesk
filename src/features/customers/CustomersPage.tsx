import { Link } from '@tanstack/react-router';
import { Pencil, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { TableSkeleton } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CustomerFormDialog } from '@/features/customers/CustomerFormDialog';
import { formatNumber } from '@/lib/format';
import { useCustomersQuery } from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { useAppStore } from '@/stores/app-store';
import type { Customer, Locale } from '@/types/domain';

type CustomerSortBy = 'name' | 'billed' | 'outstanding' | 'invoices';

export function CustomersPage() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const user = useAppStore((s) => s.user);
  const permissions = getPermissions(user?.role);

  const [q, setQ] = useState('');
  const [sortBy, setSortBy] = useState<CustomerSortBy>('billed');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const query = useCustomersQuery({
    q: q.trim() || undefined,
    sortBy,
    sortDir: sortBy === 'name' ? 'asc' : 'desc',
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('customers.title')}</h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('customers.subtitle')}</p>
        </div>

        {permissions.canManageCustomers ? (
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setEditingCustomer(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t('customers.addCustomer')}</span>
          </Button>
        ) : null}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <Input
            aria-label={t('common.search')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('customers.searchPlaceholder')}
            className="ps-9"
          />
        </div>
        <div className="sm:col-span-4">
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as CustomerSortBy)}>
            <SelectTrigger aria-label={t('customers.sortLabel')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="billed">{t('customers.sortBilled')}</SelectItem>
              <SelectItem value="outstanding">{t('customers.sortOutstanding')}</SelectItem>
              <SelectItem value="name">{t('customers.sortName')}</SelectItem>
              <SelectItem value="invoices">{t('customers.sortInvoices')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isLoading ? (
        <TableSkeleton rows={8} />
      ) : query.isError || !query.data ? (
        <ErrorState onRetry={() => void query.refetch()} isRetrying={query.isFetching} />
      ) : query.data.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('common.noResults')}
          description={t('common.noResultsHint')}
          actionLabel={q ? t('common.clearFilters') : undefined}
          onAction={q ? () => setQ('') : undefined}
        />
      ) : (
        <div className="kd-content-enter">
          {/* Mobile cards */}
          <div className="space-y-2.5 md:hidden">
            {query.data.map((c) => (
              <article
                key={c.id}
                className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to="/customers/$customerId"
                      params={{ customerId: c.id }}
                      className="block truncate text-sm font-semibold text-[var(--accent-ink)] hover:underline"
                    >
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {locale === 'ar'
                        ? `${c.neighborhoodAr}، ${c.cityAr}`
                        : `${c.neighborhoodEn}, ${c.cityEn}`}
                    </p>
                  </div>
                  {c.overdueFils > 0 ? (
                    <Badge variant="danger">{t('customers.overdue')}</Badge>
                  ) : (
                    <Badge variant="default">
                      <bdi dir="ltr" className="font-mono-code text-[11px]">
                        {c.code}
                      </bdi>
                    </Badge>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-default)] pt-2.5 text-xs">
                  <div>
                    <div className="text-[var(--text-secondary)]">{t('customers.totalBilled')}</div>
                    <JodAmount fils={c.totalBilledFils} className="font-semibold" />
                  </div>
                  <div>
                    <div className="text-[var(--text-secondary)]">{t('customers.outstanding')}</div>
                    <JodAmount
                      fils={c.outstandingFils}
                      className={
                        c.overdueFils > 0
                          ? 'font-semibold text-[var(--danger-text)]'
                          : 'font-semibold'
                      }
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop/Tablet Table */}
          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] md:block">
            <table className="w-full border-collapse text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                <tr>
                  <th
                    scope="col"
                    className="sticky start-0 z-10 bg-[var(--bg-subtle)] px-3 py-2.5 text-start font-semibold"
                  >
                    {t('invoices.columnsMap.customer')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                    {t('customers.location')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                    {t('customers.phone')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                    {t('customers.invoiceCount')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                    {t('customers.totalBilled')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                    {t('customers.outstanding')}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                    <span className="sr-only">{t('common.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {query.data.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-subtle)]/70">
                    <td className="sticky start-0 z-10 bg-[var(--bg-surface)] px-3 py-2.5">
                      <Link
                        to="/customers/$customerId"
                        params={{ customerId: c.id }}
                        className="block max-w-[16rem] truncate font-medium text-[var(--text-primary)] hover:text-[var(--accent-ink)] hover:underline"
                      >
                        {locale === 'ar' ? c.nameAr : c.nameEn}
                      </Link>
                      <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                        <bdi dir="ltr">{c.code}</bdi>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap text-[var(--text-secondary)]">
                      {locale === 'ar'
                        ? `${c.neighborhoodAr}، ${c.cityAr}`
                        : `${c.neighborhoodEn}, ${c.cityEn}`}
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap text-[var(--text-secondary)]">
                      <bdi dir="ltr" className="font-mono-code">
                        {c.phone}
                      </bdi>
                    </td>
                    <td className="num-tabular px-3 py-2.5 text-end text-xs">
                      {formatNumber(c.invoiceCount, locale)}
                    </td>
                    <td className="px-3 py-2.5 text-end font-medium">
                      <JodAmount fils={c.totalBilledFils} />
                    </td>
                    <td className="px-3 py-2.5 text-end font-medium">
                      <JodAmount
                        fils={c.outstandingFils}
                        className={c.overdueFils > 0 ? 'text-[var(--danger-text)]' : ''}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-end">
                      <div className="inline-flex items-center gap-1">
                        <Button asChild variant="ghost" size="sm">
                          <Link to="/customers/$customerId" params={{ customerId: c.id }}>
                            {t('common.view')}
                          </Link>
                        </Button>
                        {permissions.canManageCustomers ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`${t('common.edit')} ${locale === 'ar' ? c.nameAr : c.nameEn}`}
                            onClick={() => {
                              setEditingCustomer(c);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CustomerFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        customer={editingCustomer}
      />
    </div>
  );
}
