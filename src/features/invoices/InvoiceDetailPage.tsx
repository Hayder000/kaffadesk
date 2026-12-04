import { Link } from '@tanstack/react-router';
import { ArrowLeft, Ban, CheckCircle2, MessageCircle, Pencil, Printer, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { DetailSkeleton } from '@/components/common/LoadingState';
import { LogoMark } from '@/components/common/LogoMark';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DEFAULT_SETTINGS } from '@/data/seed';
import { formatDate, formatJod } from '@/lib/format';
import {
  useBulkUpdateInvoiceStatusMutation,
  useCustomerDetailQuery,
  useInvoiceQuery,
  useSettingsQuery,
} from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { useAppStore } from '@/stores/app-store';
import type { Locale } from '@/types/domain';

function DemoQrPlaceholder() {
  const cells = [
    1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0,
    1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1,
  ];
  return (
    <svg
      viewBox="0 0 70 70"
      className="h-16 w-16 rounded border border-[var(--border-default)] bg-white p-1 text-slate-900"
      role="img"
      aria-label="Demo QR"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={(idx % 7) * 10}
            y={Math.floor(idx / 7) * 10}
            width="8"
            height="8"
            fill="currentColor"
          />
        ) : null,
      )}
    </svg>
  );
}

export function InvoiceDetailPage({ invoiceId }: { invoiceId: string }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const user = useAppStore((s) => s.user);
  const permissions = getPermissions(user?.role);

  const invoiceQuery = useInvoiceQuery(invoiceId);
  const settingsQuery = useSettingsQuery();
  const customerDetail = useCustomerDetailQuery(invoiceQuery.data?.customerId ?? '__skip__');
  const statusMutation = useBulkUpdateInvoiceStatusMutation();

  if (invoiceQuery.isLoading) {
    return <DetailSkeleton />;
  }

  if (invoiceQuery.isError) {
    return (
      <ErrorState
        onRetry={() => void invoiceQuery.refetch()}
        isRetrying={invoiceQuery.isFetching}
      />
    );
  }

  if (!invoiceQuery.data) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to="/invoices">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t('invoiceDetail.backToInvoices')}</span>
          </Link>
        </Button>
        <EmptyState
          title={t('invoiceDetail.notFoundTitle')}
          description={t('invoiceDetail.notFoundDesc')}
        />
      </div>
    );
  }

  const inv = invoiceQuery.data;
  const company = settingsQuery.data ?? DEFAULT_SETTINGS;
  const customer = customerDetail.data?.customer;

  const waDigits = inv.customerPhone.replace(/[^0-9]/g, '');
  const waMsg = encodeURIComponent(
    locale === 'ar'
      ? `مرحباً، نذكركم بالفاتورة رقم ${inv.invoiceNumber} بقيمة ${formatJod(inv.totalFils, 'ar')} المستحقة بتاريخ ${inv.dueDate}. (نموذج تجريبي)`
      : `Hello, reminder regarding invoice ${inv.invoiceNumber} for ${formatJod(inv.totalFils, 'en')} due ${inv.dueDate}. (Demo mode)`,
  );

  return (
    <div className="space-y-4">
      {/* Action toolbar */}
      <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/invoices">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t('invoiceDetail.backToInvoices')}</span>
            </Link>
          </Button>
          <bdi dir="ltr" className="font-mono-code text-base font-bold">
            {inv.invoiceNumber}
          </bdi>
          <StatusBadge status={inv.status} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canChangeInvoiceStatus && inv.status !== 'paid' ? (
            <Button
              size="sm"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ ids: [inv.id], status: 'paid' })}
              className="gap-1.5"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('invoiceDetail.markPaid')}</span>
            </Button>
          ) : null}

          {permissions.canChangeInvoiceStatus && inv.status === 'draft' ? (
            <Button
              size="sm"
              variant="outline"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ ids: [inv.id], status: 'sent' })}
              className="gap-1.5"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('invoiceDetail.markSent')}</span>
            </Button>
          ) : null}

          {permissions.canChangeInvoiceStatus &&
          inv.status !== 'cancelled' &&
          inv.status !== 'paid' ? (
            <Button
              size="sm"
              variant="outline"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ ids: [inv.id], status: 'cancelled' })}
              className="gap-1.5 text-[var(--danger-text)]"
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('invoiceDetail.cancelInvoice')}</span>
            </Button>
          ) : null}

          {(inv.status === 'sent' || inv.status === 'overdue') && waDigits ? (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <a
                href={`https://wa.me/${waDigits}?text=${waMsg}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle
                  className="h-3.5 w-3.5 text-[var(--success-text)]"
                  aria-hidden="true"
                />
                <span>{t('invoiceDetail.whatsappReminder')}</span>
              </a>
            </Button>
          ) : null}

          {permissions.canEditInvoice ? (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link to="/invoices/$invoiceId/edit" params={{ invoiceId: inv.id }}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('invoiceDetail.editInvoice')}</span>
              </Link>
            </Button>
          ) : null}

          <Button size="sm" variant="secondary" onClick={() => window.print()} className="gap-1.5">
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('invoiceDetail.printInvoice')}</span>
          </Button>
        </div>
      </div>

      {/* Printable bilingual invoice sheet */}
      <Card className="print-only-sheet overflow-hidden p-5 sm:p-8">
        {/* Demo watermark notice */}
        <div className="mb-5 rounded border border-[var(--demo-banner-border)] bg-[var(--demo-banner-bg)] px-3 py-1.5 text-center text-[11px] font-semibold text-[var(--demo-banner-text)]">
          {t('invoiceDetail.printWatermark')}
        </div>

        {/* Invoice header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-default)] pb-6 sm:flex-row">
          <div className="flex items-start gap-3">
            <LogoMark className="h-10 w-10 shrink-0" />
            <div className="space-y-1 text-xs">
              <h1 className="text-base font-bold text-[var(--text-primary)]">
                {locale === 'ar' ? company.companyNameAr : company.companyNameEn}
              </h1>
              <p className="text-[var(--text-secondary)]">
                {locale === 'ar' ? company.addressAr : company.addressEn}
              </p>
              <p className="text-[var(--text-secondary)]">
                {t('invoiceDetail.taxId')}:{' '}
                <bdi dir="ltr" className="font-mono-code">
                  {company.taxNumber}
                </bdi>
              </p>
              <p className="text-[var(--text-secondary)]">
                <bdi dir="ltr" className="font-mono-code">
                  {company.phone}
                </bdi>
                <span className="mx-2">•</span>
                <bdi dir="ltr">{company.email}</bdi>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex items-center gap-2">
              <bdi
                dir="ltr"
                className="font-mono-code text-lg font-bold text-[var(--text-primary)]"
              >
                {inv.invoiceNumber}
              </bdi>
              <StatusBadge status={inv.status} />
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              <dt className="text-[var(--text-secondary)]">{t('invoiceDetail.issueDate')}</dt>
              <dd className="num-tabular text-end font-medium">
                {formatDate(inv.issueDate, locale)}
              </dd>
              <dt className="text-[var(--text-secondary)]">{t('invoiceDetail.dueDate')}</dt>
              <dd className="num-tabular text-end font-medium">
                {formatDate(inv.dueDate, locale)}
              </dd>
              {inv.paidDate ? (
                <>
                  <dt className="text-[var(--text-secondary)]">{t('invoiceDetail.paidDate')}</dt>
                  <dd className="num-tabular text-end font-medium">
                    {formatDate(inv.paidDate, locale)}
                  </dd>
                </>
              ) : null}
              {inv.paymentMethod ? (
                <>
                  <dt className="text-[var(--text-secondary)]">
                    {t('invoiceDetail.paymentMethod')}
                  </dt>
                  <dd className="text-end font-medium">
                    {t(`invoiceForm.paymentMethods.${inv.paymentMethod}`)}
                  </dd>
                </>
              ) : null}
            </dl>
          </div>
        </div>

        {/* Bill To */}
        <div className="my-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1 text-xs">
            <div className="font-semibold text-[var(--text-secondary)]">
              {t('invoiceDetail.billedTo')}
            </div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              <Link
                to="/customers/$customerId"
                params={{ customerId: inv.customerId }}
                className="hover:text-[var(--accent-primary)] hover:underline"
              >
                {locale === 'ar' ? inv.customerNameAr : inv.customerNameEn}
              </Link>
            </div>
            {customer ? (
              <>
                <p className="text-[var(--text-secondary)]">
                  {locale === 'ar'
                    ? `${customer.contactNameAr} — ${customer.neighborhoodAr}، ${customer.cityAr}`
                    : `${customer.contactNameEn} — ${customer.neighborhoodEn}, ${customer.cityEn}`}
                </p>
                <p className="text-[var(--text-secondary)]">
                  <bdi dir="ltr" className="font-mono-code">
                    {customer.phone}
                  </bdi>
                  <span className="mx-2">•</span>
                  <span>
                    {t('invoiceDetail.taxId')}:{' '}
                    <bdi dir="ltr" className="font-mono-code">
                      {customer.taxNumber}
                    </bdi>
                  </span>
                </p>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <DemoQrPlaceholder />
            <span className="max-w-[9rem] text-[11px] text-[var(--text-secondary)]">
              {t('invoiceDetail.qrCaption')}
            </span>
          </div>
        </div>

        {/* Line items table */}
        <div className="overflow-x-auto rounded-md border border-[var(--border-default)]">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
              <tr>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">
                  {t('invoiceDetail.itemDescription')}
                </th>
                <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                  {t('invoiceDetail.qty')}
                </th>
                <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                  {t('invoiceDetail.unitPrice')}
                </th>
                <th scope="col" className="px-3 py-2.5 text-end font-semibold">
                  {t('invoiceDetail.lineTotal')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)]">
              {inv.lineItems.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5 text-start">
                    <div className="font-medium text-[var(--text-primary)]">
                      {locale === 'ar' ? item.descriptionAr : item.descriptionEn}
                    </div>
                  </td>
                  <td className="num-tabular px-3 py-2.5 text-end">{item.quantity}</td>
                  <td className="px-3 py-2.5 text-end">
                    <JodAmount fils={item.unitPriceFils} />
                  </td>
                  <td className="px-3 py-2.5 text-end font-medium">
                    <JodAmount fils={item.lineTotalFils} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & notes */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-12">
          <div className="text-xs text-[var(--text-secondary)] sm:col-span-7">
            <div className="font-semibold text-[var(--text-primary)]">
              {t('invoiceDetail.notes')}
            </div>
            <p className="mt-1">
              {locale === 'ar'
                ? inv.notesAr || company.addressAr
                : inv.notesEn || company.addressEn}
            </p>
          </div>

          <div className="space-y-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-4 text-sm sm:col-span-5">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>{t('invoiceForm.subtotalLabel')}</span>
              <JodAmount fils={inv.subtotalFils} />
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>{t('invoiceForm.taxLabel', { rate: inv.taxRatePercent })}</span>
              <JodAmount fils={inv.taxFils} />
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2 text-base font-bold text-[var(--text-primary)]">
              <span>{t('invoiceForm.totalLabel')}</span>
              <JodAmount fils={inv.totalFils} />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
