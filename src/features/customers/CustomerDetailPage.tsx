import { Link } from '@tanstack/react-router';
import { ArrowLeft, MessageCircle, Pencil, Phone } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { DetailSkeleton } from '@/components/common/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CustomerFormDialog } from '@/features/customers/CustomerFormDialog';
import { formatDate, formatJod } from '@/lib/format';
import { useCustomerDetailQuery } from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { useAppStore } from '@/stores/app-store';
import type { Locale } from '@/types/domain';

export function CustomerDetailPage({ customerId }: { customerId: string }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const user = useAppStore((s) => s.user);
  const permissions = getPermissions(user?.role);

  const [editOpen, setEditOpen] = useState(false);
  const detailQuery = useCustomerDetailQuery(customerId);

  if (detailQuery.isLoading) {
    return <DetailSkeleton />;
  }

  if (detailQuery.isError) {
    return (
      <ErrorState onRetry={() => void detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
    );
  }

  if (!detailQuery.data) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to="/customers">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t('customers.backToCustomers')}</span>
          </Link>
        </Button>
        <EmptyState title={t('common.noResults')} />
      </div>
    );
  }

  const { customer, invoices } = detailQuery.data;
  const waDigits = customer.phone.replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    locale === 'ar'
      ? `مرحباً ${customer.contactNameAr}، مرفق ملخص حسابكم في كفّة ديسك: الرصيد القائم ${formatJod(customer.outstandingFils, 'ar')}. (نموذج تجريبي)`
      : `Hello ${customer.contactNameEn}, your KaffaDesk demo account summary shows an open balance of ${formatJod(customer.outstandingFils, 'en')}. (Demo mode)`,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/customers">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t('customers.backToCustomers')}</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              {locale === 'ar' ? customer.nameAr : customer.nameEn}
            </h1>
            <p className="font-mono-code text-xs text-[var(--text-muted)]">
              <bdi dir="ltr">{customer.code}</bdi>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <a
              href={`https://wa.me/${waDigits}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle
                className="h-3.5 w-3.5 text-[var(--success-text)]"
                aria-hidden="true"
              />
              <span>{t('customers.whatsappFollowup')}</span>
            </a>
          </Button>
          {permissions.canManageCustomers ? (
            <Button
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('customers.editCustomer')}</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Balance KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t('customers.totalBilled')}</CardDescription>
            <div className="text-lg font-bold">
              <JodAmount fils={customer.totalBilledFils} />
            </div>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t('customers.totalPaid')}</CardDescription>
            <div className="text-lg font-bold text-[var(--success-text)]">
              <JodAmount fils={customer.totalPaidFils} />
            </div>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t('customers.outstanding')}</CardDescription>
            <div className="text-lg font-bold">
              <JodAmount fils={customer.outstandingFils} />
            </div>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{t('customers.overdue')}</CardDescription>
            <div className="text-lg font-bold text-[var(--danger-text)]">
              <JodAmount fils={customer.overdueFils} />
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Profile + Invoices */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="h-fit lg:col-span-4">
          <CardHeader>
            <CardTitle>{t('customers.contactPerson')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div>
              <div className="text-[var(--text-secondary)]">{t('customers.contactPerson')}</div>
              <div className="mt-0.5 font-medium text-[var(--text-primary)]">
                {locale === 'ar' ? customer.contactNameAr : customer.contactNameEn}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-secondary)]">{t('customers.location')}</div>
              <div className="mt-0.5 font-medium text-[var(--text-primary)]">
                {locale === 'ar'
                  ? `${customer.neighborhoodAr}، ${customer.cityAr}`
                  : `${customer.neighborhoodEn}, ${customer.cityEn}`}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-secondary)]">{t('customers.phone')}</div>
              <a
                href={`tel:${customer.phone.replace(/\s+/g, '')}`}
                className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <bdi dir="ltr" className="font-mono-code">
                  {customer.phone}
                </bdi>
              </a>
            </div>
            <div>
              <div className="text-[var(--text-secondary)]">{t('customers.email')}</div>
              <bdi dir="ltr" className="mt-0.5 block font-medium text-[var(--text-primary)]">
                {customer.email}
              </bdi>
            </div>
            <div>
              <div className="text-[var(--text-secondary)]">{t('customers.taxNumber')}</div>
              <bdi dir="ltr" className="font-mono-code mt-0.5 block font-medium">
                {customer.taxNumber}
              </bdi>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t('customers.customerInvoices')}</CardTitle>
              <CardDescription>
                {invoices.length} {t('common.invoicesUnit')}
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/invoices" search={{ customerId: customer.id }}>
                {t('dashboard.viewAllInvoices')}
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <EmptyState title={t('common.noResults')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead className="border-b border-[var(--border-default)] text-xs text-[var(--text-secondary)]">
                    <tr>
                      <th scope="col" className="px-2.5 py-2 text-start font-semibold">
                        {t('invoices.columnsMap.invoiceNumber')}
                      </th>
                      <th scope="col" className="px-2.5 py-2 text-start font-semibold">
                        {t('invoices.columnsMap.issueDate')}
                      </th>
                      <th scope="col" className="px-2.5 py-2 text-start font-semibold">
                        {t('invoices.columnsMap.status')}
                      </th>
                      <th scope="col" className="px-2.5 py-2 text-end font-semibold">
                        {t('invoices.columnsMap.total')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-[var(--bg-subtle)]/60">
                        <td className="px-2.5 py-2">
                          <Link
                            to="/invoices/$invoiceId"
                            params={{ invoiceId: inv.id }}
                            className="font-mono-code text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                          >
                            <bdi dir="ltr">{inv.invoiceNumber}</bdi>
                          </Link>
                        </td>
                        <td className="num-tabular px-2.5 py-2 text-xs text-[var(--text-secondary)]">
                          {formatDate(inv.issueDate, locale, 'short')}
                        </td>
                        <td className="px-2.5 py-2">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="px-2.5 py-2 text-end font-medium">
                          <JodAmount fils={inv.totalFils} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CustomerFormDialog open={editOpen} onOpenChange={setEditOpen} customer={customer} />
    </div>
  );
}
