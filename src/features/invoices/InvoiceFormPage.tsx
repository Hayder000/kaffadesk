import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { DetailSkeleton } from '@/components/common/LoadingState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DEMO_TODAY } from '@/data/seed';
import { computeInvoiceTotals, computeLineTotalFils, filsToJod, jodToFils } from '@/lib/format';
import {
  useCreateInvoiceMutation,
  useCustomersQuery,
  useInvoiceQuery,
  useSettingsQuery,
  useUpdateInvoiceMutation,
} from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { useAppStore } from '@/stores/app-store';
import type { InvoiceStatus, Locale, PaymentMethod } from '@/types/domain';

const lineItemSchema = z
  .object({
    id: z.string().optional(),
    descriptionAr: z.string(),
    descriptionEn: z.string(),
    quantity: z.coerce.number().min(1),
    unitPriceJod: z.coerce.number().min(0.001),
  })
  .refine((item) => item.descriptionAr.trim().length > 0 || item.descriptionEn.trim().length > 0, {
    path: ['descriptionEn'],
    message: 'required',
  });

const invoiceFormSchema = z
  .object({
    customerId: z.string().min(1),
    status: z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled']),
    issueDate: z.string().min(10),
    dueDate: z.string().min(10),
    taxRatePercent: z.coerce.number().min(0).max(50),
    paymentMethod: z.enum(['cliq', 'bank_transfer', 'cash', 'cheque']).optional(),
    notesAr: z.string().optional(),
    notesEn: z.string().optional(),
    lineItems: z.array(lineItemSchema).min(1),
  })
  .refine((val) => val.dueDate >= val.issueDate, {
    path: ['dueDate'],
    message: 'dueBeforeIssue',
  });

type InvoiceFormInput = z.input<typeof invoiceFormSchema>;
type InvoiceFormParsed = z.output<typeof invoiceFormSchema>;

export function InvoiceFormPage({
  mode,
  invoiceId,
}: {
  mode: 'create' | 'edit';
  invoiceId?: string;
}) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const navigate = useNavigate();
  const user = useAppStore((s) => s.user);
  const permissions = getPermissions(user?.role);

  const customersQuery = useCustomersQuery({ sortBy: 'name', sortDir: 'asc' });
  const settingsQuery = useSettingsQuery();
  const existingQuery = useInvoiceQuery(mode === 'edit' && invoiceId ? invoiceId : '__skip__');

  const createMutation = useCreateInvoiceMutation();
  const updateMutation = useUpdateInvoiceMutation(invoiceId ?? '__none__');

  const defaultTax = settingsQuery.data?.defaultTaxRatePercent ?? 16;

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InvoiceFormInput, unknown, InvoiceFormParsed>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      customerId: '',
      status: 'sent',
      issueDate: DEMO_TODAY,
      dueDate: '2027-01-04',
      taxRatePercent: defaultTax,
      paymentMethod: 'cliq',
      notesAr: '',
      notesEn: '',
      lineItems: [
        {
          descriptionAr: '',
          descriptionEn: '',
          quantity: 1,
          unitPriceJod: 100,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lineItems',
  });

  useEffect(() => {
    if (mode === 'create' && settingsQuery.data) {
      reset((prev) => ({
        ...prev,
        taxRatePercent: settingsQuery.data.defaultTaxRatePercent,
      }));
    }
  }, [mode, settingsQuery.data, reset]);

  useEffect(() => {
    if (mode === 'edit' && existingQuery.data) {
      const inv = existingQuery.data;
      reset({
        customerId: inv.customerId,
        status: inv.status,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        taxRatePercent: inv.taxRatePercent,
        paymentMethod: inv.paymentMethod ?? 'cliq',
        notesAr: inv.notesAr ?? '',
        notesEn: inv.notesEn ?? '',
        lineItems: inv.lineItems.map((li) => ({
          id: li.id,
          descriptionAr: li.descriptionAr,
          descriptionEn: li.descriptionEn,
          quantity: li.quantity,
          unitPriceJod: filsToJod(li.unitPriceFils),
        })),
      });
    }
  }, [mode, existingQuery.data, reset]);

  const watchedItems = useWatch({ control, name: 'lineItems' });
  const watchedTaxRaw = useWatch({ control, name: 'taxRatePercent' });
  const watchedTax = Number(watchedTaxRaw ?? 0);
  const watchedStatus = useWatch({ control, name: 'status' });

  const computedTotals = computeInvoiceTotals(
    (watchedItems ?? []).map((item) => ({
      quantity: Number(item?.quantity ?? 0) || 0,
      unitPriceFils: jodToFils(Number(item?.unitPriceJod ?? 0) || 0),
    })),
    Number.isFinite(watchedTax) ? watchedTax : 0,
  );

  if (!permissions.canCreateInvoice) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to="/invoices">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t('invoiceDetail.backToInvoices')}</span>
          </Link>
        </Button>
        <div
          role="alert"
          className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-6 text-sm text-[var(--danger-text)]"
        >
          {t('invoiceForm.roleBlocked')}
        </div>
      </div>
    );
  }

  if (mode === 'edit' && existingQuery.isLoading) {
    return <DetailSkeleton />;
  }

  if (mode === 'edit' && (existingQuery.isError || !existingQuery.data)) {
    return (
      <ErrorState
        onRetry={() => void existingQuery.refetch()}
        isRetrying={existingQuery.isFetching}
      />
    );
  }

  const onSubmit = async (data: InvoiceFormParsed) => {
    const payload = {
      customerId: data.customerId,
      status: data.status as InvoiceStatus,
      issueDate: data.issueDate,
      dueDate: data.dueDate,
      taxRatePercent: data.taxRatePercent,
      paymentMethod: data.paymentMethod as PaymentMethod | undefined,
      notesAr: data.notesAr,
      notesEn: data.notesEn,
      lineItems: data.lineItems.map((li) => ({
        id: li.id,
        descriptionAr: li.descriptionAr.trim() || li.descriptionEn.trim(),
        descriptionEn: li.descriptionEn.trim() || li.descriptionAr.trim(),
        quantity: li.quantity,
        unitPriceFils: jodToFils(li.unitPriceJod),
      })),
    };

    if (mode === 'create') {
      const res = await createMutation.mutateAsync(payload);
      void navigate({ to: '/invoices/$invoiceId', params: { invoiceId: res.invoice.id } });
    } else if (invoiceId) {
      const res = await updateMutation.mutateAsync(payload);
      void navigate({ to: '/invoices/$invoiceId', params: { invoiceId: res.invoice.id } });
    }
  };

  const pending = isSubmitting || createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/invoices">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t('invoiceDetail.backToInvoices')}</span>
            </Link>
          </Button>
          <h1 className="text-xl font-bold tracking-tight">
            {mode === 'create'
              ? t('invoiceForm.createTitle')
              : t('invoiceForm.editTitle', { number: existingQuery.data?.invoiceNumber ?? '' })}
          </h1>
        </div>

        <Button type="submit" disabled={pending}>
          {pending
            ? t('common.saving')
            : mode === 'create'
              ? t('invoiceForm.saveCreate')
              : t('invoiceForm.saveEdit')}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>{t('invoiceForm.lineItemsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Customer & Dates */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="inv-customer">{t('invoiceForm.customerLabel')}</Label>
                <Controller
                  control={control}
                  name="customerId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="inv-customer" aria-invalid={Boolean(errors.customerId)}>
                        <SelectValue placeholder={t('invoiceForm.customerPlaceholder')} />
                      </SelectTrigger>
                      <SelectContent>
                        {(customersQuery.data ?? []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {locale === 'ar' ? c.nameAr : c.nameEn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.customerId ? (
                  <p role="alert" className="text-xs text-[var(--danger-text)]">
                    {t('validation.required')}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-issue-date">{t('invoiceForm.issueDateLabel')}</Label>
                <Input
                  id="inv-issue-date"
                  type="date"
                  dir="ltr"
                  aria-invalid={Boolean(errors.issueDate)}
                  {...register('issueDate')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-due-date">{t('invoiceForm.dueDateLabel')}</Label>
                <Input
                  id="inv-due-date"
                  type="date"
                  dir="ltr"
                  aria-invalid={Boolean(errors.dueDate)}
                  {...register('dueDate')}
                />
                {errors.dueDate ? (
                  <p role="alert" className="text-xs text-[var(--danger-text)]">
                    {t('validation.dueBeforeIssue')}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-status">{t('invoiceForm.statusLabel')}</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="inv-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(['draft', 'sent', 'paid', 'overdue', 'cancelled'] as InvoiceStatus[]).map(
                          (st) => (
                            <SelectItem key={st} value={st}>
                              {t(`invoices.statuses.${st}`)}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-tax-rate">{t('invoiceForm.taxModeLabel')}</Label>
                <Controller
                  control={control}
                  name="taxRatePercent"
                  render={({ field }) => (
                    <Select
                      value={String(field.value ?? 16)}
                      onValueChange={(v) => field.onChange(Number(v))}
                    >
                      <SelectTrigger id="inv-tax-rate">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={String(defaultTax)}>
                          {defaultTax === 16 ? t('invoiceForm.taxStandard') : `${defaultTax}%`}
                        </SelectItem>
                        {defaultTax !== 16 ? (
                          <SelectItem value="16">{t('invoiceForm.taxStandard')}</SelectItem>
                        ) : null}
                        <SelectItem value="0">{t('invoiceForm.taxExempt')}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {watchedStatus === 'paid' ? (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="inv-payment-method">{t('invoiceForm.paymentMethodLabel')}</Label>
                  <Controller
                    control={control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <Select value={field.value ?? 'cliq'} onValueChange={field.onChange}>
                        <SelectTrigger id="inv-payment-method">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(['cliq', 'bank_transfer', 'cash', 'cheque'] as PaymentMethod[]).map(
                            (pm) => (
                              <SelectItem key={pm} value={pm}>
                                {t(`invoiceForm.paymentMethods.${pm}`)}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              ) : null}
            </div>

            {/* Dynamic line items */}
            <div className="space-y-3 border-t border-[var(--border-default)] pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">{t('invoiceForm.lineItemsTitle')}</h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() =>
                    append({
                      descriptionAr: '',
                      descriptionEn: '',
                      quantity: 1,
                      unitPriceJod: 25,
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('invoiceForm.addLineItem')}</span>
                </Button>
              </div>

              {fields.map((field, index) => {
                const itemVal = watchedItems?.[index];
                const rowFils = computeLineTotalFils(
                  Number(itemVal?.quantity ?? 0) || 0,
                  jodToFils(Number(itemVal?.unitPriceJod ?? 0) || 0),
                );
                const rowErrors = errors.lineItems?.[index];

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-1 gap-2.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-3 sm:grid-cols-12"
                  >
                    <div className="space-y-1 sm:col-span-5">
                      <Label htmlFor={`li-ar-${index}`}>{t('invoiceForm.descArLabel')}</Label>
                      <Input
                        id={`li-ar-${index}`}
                        dir="rtl"
                        placeholder="مثال: عقد صيانة شهري…"
                        {...register(`lineItems.${index}.descriptionAr`)}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-5">
                      <Label htmlFor={`li-en-${index}`}>{t('invoiceForm.descEnLabel')}</Label>
                      <Input
                        id={`li-en-${index}`}
                        dir="ltr"
                        placeholder="e.g. Monthly maintenance…"
                        {...register(`lineItems.${index}.descriptionEn`)}
                      />
                      {rowErrors?.descriptionEn ? (
                        <p role="alert" className="text-xs text-[var(--danger-text)]">
                          {t('validation.required')}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-end justify-end sm:col-span-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={fields.length <= 1}
                        aria-label={t('invoiceForm.removeLineItem')}
                        onClick={() => remove(index)}
                        className="text-[var(--danger-text)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="space-y-1 sm:col-span-3">
                      <Label htmlFor={`li-qty-${index}`}>{t('invoiceForm.qtyLabel')}</Label>
                      <Input
                        id={`li-qty-${index}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        dir="ltr"
                        {...register(`lineItems.${index}.quantity`)}
                      />
                      {rowErrors?.quantity ? (
                        <p role="alert" className="text-xs text-[var(--danger-text)]">
                          {t('validation.minNumber')}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1 sm:col-span-5">
                      <Label htmlFor={`li-price-${index}`}>{t('invoiceForm.unitPriceLabel')}</Label>
                      <Input
                        id={`li-price-${index}`}
                        type="number"
                        inputMode="decimal"
                        min={0.001}
                        step="0.001"
                        dir="ltr"
                        {...register(`lineItems.${index}.unitPriceJod`)}
                      />
                      {rowErrors?.unitPriceJod ? (
                        <p role="alert" className="text-xs text-[var(--danger-text)]">
                          {t('validation.minNumber')}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-col justify-end sm:col-span-4">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {t('invoiceForm.lineTotalLabel')}
                      </span>
                      <div className="flex h-9 items-center font-semibold">
                        <JodAmount fils={rowFils} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Notes */}
            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-default)] pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-notes-ar">{t('invoiceForm.notesArLabel')}</Label>
                <Input id="inv-notes-ar" dir="rtl" {...register('notesAr')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-notes-en">{t('invoiceForm.notesEnLabel')}</Label>
                <Input id="inv-notes-en" dir="ltr" {...register('notesEn')} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Computed totals sidebar */}
        <Card className="h-fit lg:col-span-4">
          <CardHeader>
            <CardTitle>{t('invoiceForm.totalLabel')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>{t('invoiceForm.subtotalLabel')}</span>
              <JodAmount fils={computedTotals.subtotalFils} />
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>
                {t('invoiceForm.taxLabel', { rate: Number.isFinite(watchedTax) ? watchedTax : 0 })}
              </span>
              <JodAmount fils={computedTotals.taxFils} />
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-base font-bold text-[var(--text-primary)]">
              <span>{t('invoiceForm.totalLabel')}</span>
              <JodAmount fils={computedTotals.totalFils} />
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
