import { Link, useNavigate } from '@tanstack/react-router';
import {
  type ColumnDef,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Columns3,
  Download,
  Eye,
  FilePlus2,
  Pencil,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useInvoicesSearchParams } from '@/app/router';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { JodAmount } from '@/components/common/JodAmount';
import { TableSkeleton } from '@/components/common/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { downloadCsv } from '@/lib/csv';
import { filsToJod, formatDate } from '@/lib/format';
import { mockApi } from '@/lib/mock-api/client';
import {
  useBulkUpdateInvoiceStatusMutation,
  useCustomersQuery,
  useInvoicesQuery,
} from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/app-store';
import type { EnrichedInvoice, InvoiceSortField, InvoiceStatus, Locale } from '@/types/domain';

const STATUS_TABS: Array<InvoiceStatus | 'all'> = [
  'all',
  'draft',
  'sent',
  'paid',
  'overdue',
  'cancelled',
];

export function InvoicesPage() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const navigate = useNavigate();
  const search = useInvoicesSearchParams();
  const user = useAppStore((s) => s.user);
  const permissions = getPermissions(user?.role);

  const activeQuery = {
    q: search.q ?? '',
    status: search.status ?? 'all',
    aging: search.aging,
    customerId: search.customerId ?? '',
    dateFrom: search.dateFrom ?? '',
    dateTo: search.dateTo ?? '',
    dateBasis: search.dateBasis,
    sortBy: search.sortBy ?? 'issueDate',
    sortDir: search.sortDir ?? 'desc',
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 15,
  };

  const [searchInput, setSearchInput] = useState(activeQuery.q);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setSearchInput(activeQuery.q);
  }, [activeQuery.q]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === activeQuery.q.trim()) return;
    const timer = setTimeout(() => {
      void navigate({
        to: '/invoices',
        search: (prev) => ({
          ...prev,
          q: trimmed || undefined,
          page: 1,
        }),
        replace: true,
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput, activeQuery.q, navigate]);

  const invoicesQuery = useInvoicesQuery(activeQuery);
  const customersQuery = useCustomersQuery({ sortBy: 'name', sortDir: 'asc' });
  const bulkStatusMutation = useBulkUpdateInvoiceStatusMutation();

  const updateUrlSearch = (patch: Partial<typeof search>, resetPage = true) => {
    setRowSelection({});
    void navigate({
      to: '/invoices',
      search: (prev) => ({
        ...prev,
        ...patch,
        page: resetPage ? 1 : (patch.page ?? prev.page),
      }),
    });
  };

  const toggleSort = (field: InvoiceSortField) => {
    const nextDir = activeQuery.sortBy === field && activeQuery.sortDir === 'desc' ? 'asc' : 'desc';
    updateUrlSearch({ sortBy: field, sortDir: nextDir }, false);
  };

  const renderSortIcon = (field: InvoiceSortField) => {
    if (activeQuery.sortBy !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />;
    }
    return activeQuery.sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
    );
  };

  const rows = invoicesQuery.data?.items ?? [];

  const columns = useMemo<ColumnDef<EnrichedInvoice>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected()
                ? true
                : table.getIsSomePageRowsSelected()
                  ? 'indeterminate'
                  : false
            }
            onCheckedChange={(val) => table.toggleAllPageRowsSelected(Boolean(val))}
            aria-label={t('invoices.columnsMap.invoiceNumber')}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(val) => row.toggleSelected(Boolean(val))}
            aria-label={row.original.invoiceNumber}
          />
        ),
        enableHiding: false,
      },
      {
        accessorKey: 'invoiceNumber',
        header: () => (
          <button
            type="button"
            data-dense-ignore="true"
            onClick={() => toggleSort('invoiceNumber')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
          >
            <span>{t('invoices.columnsMap.invoiceNumber')}</span>
            {renderSortIcon('invoiceNumber')}
          </button>
        ),
        cell: ({ row }) => (
          <Link
            to="/invoices/$invoiceId"
            params={{ invoiceId: row.original.id }}
            className="font-mono-code text-xs font-semibold whitespace-nowrap text-[var(--accent-ink)] hover:underline"
          >
            <bdi dir="ltr">{row.original.invoiceNumber}</bdi>
          </Link>
        ),
        enableHiding: false,
      },
      {
        accessorKey: 'customer',
        header: () => (
          <button
            type="button"
            data-dense-ignore="true"
            onClick={() => toggleSort('customer')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
          >
            <span>{t('invoices.columnsMap.customer')}</span>
            {renderSortIcon('customer')}
          </button>
        ),
        cell: ({ row }) => (
          <div className="max-w-[14rem] min-w-0">
            <Link
              to="/customers/$customerId"
              params={{ customerId: row.original.customerId }}
              className="block truncate font-medium text-[var(--text-primary)] hover:text-[var(--accent-ink)] hover:underline"
            >
              {locale === 'ar' ? row.original.customerNameAr : row.original.customerNameEn}
            </Link>
            <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
              <bdi dir="ltr">{row.original.customerCode}</bdi>
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'issueDate',
        header: () => (
          <button
            type="button"
            data-dense-ignore="true"
            onClick={() => toggleSort('issueDate')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
          >
            <span>{t('invoices.columnsMap.issueDate')}</span>
            {renderSortIcon('issueDate')}
          </button>
        ),
        cell: ({ row }) => (
          <span className="num-tabular text-xs whitespace-nowrap text-[var(--text-secondary)]">
            {formatDate(row.original.issueDate, locale, 'short')}
          </span>
        ),
      },
      {
        accessorKey: 'dueDate',
        header: () => (
          <button
            type="button"
            data-dense-ignore="true"
            onClick={() => toggleSort('dueDate')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
          >
            <span>{t('invoices.columnsMap.dueDate')}</span>
            {renderSortIcon('dueDate')}
          </button>
        ),
        cell: ({ row }) => (
          <span className="num-tabular text-xs whitespace-nowrap text-[var(--text-secondary)]">
            {formatDate(row.original.dueDate, locale, 'short')}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: () => (
          <button
            type="button"
            data-dense-ignore="true"
            onClick={() => toggleSort('status')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
          >
            <span>{t('invoices.columnsMap.status')}</span>
            {renderSortIcon('status')}
          </button>
        ),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'taxRatePercent',
        header: () => <span>{t('invoices.columnsMap.taxRate')}</span>,
        cell: ({ row }) => (
          <bdi dir="ltr" className="num-tabular text-xs text-[var(--text-secondary)]">
            {row.original.taxRatePercent}%
          </bdi>
        ),
      },
      {
        accessorKey: 'totalFils',
        header: () => (
          <button
            type="button"
            data-dense-ignore="true"
            onClick={() => toggleSort('totalFils')}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
          >
            <span>{t('invoices.columnsMap.total')}</span>
            {renderSortIcon('totalFils')}
          </button>
        ),
        cell: ({ row }) => (
          <JodAmount
            fils={row.original.totalFils}
            className="font-semibold text-[var(--text-primary)]"
          />
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">{t('invoices.columnsMap.actions')}</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            {permissions.canChangeInvoiceStatus &&
            (row.original.status === 'sent' || row.original.status === 'overdue') ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-[var(--success-text)]"
                aria-label={`${t('invoiceDetail.markPaid')} ${row.original.invoiceNumber}`}
                disabled={bulkStatusMutation.isPending}
                onClick={() =>
                  bulkStatusMutation.mutate({ ids: [row.original.id], status: 'paid' })
                }
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            ) : null}
            <Button asChild variant="ghost" size="icon" className="h-8 w-8">
              <Link
                to="/invoices/$invoiceId"
                params={{ invoiceId: row.original.id }}
                aria-label={`${t('common.view')} ${row.original.invoiceNumber}`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
            {permissions.canEditInvoice ? (
              <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                <Link
                  to="/invoices/$invoiceId/edit"
                  params={{ invoiceId: row.original.id }}
                  aria-label={`${t('common.edit')} ${row.original.invoiceNumber}`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        ),
        enableHiding: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, activeQuery.sortBy, activeQuery.sortDir, permissions.canEditInvoice, t],
  );

  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    state: {
      rowSelection,
      columnVisibility,
    },
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  });

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);
  const hasFilters = Boolean(
    activeQuery.q ||
    activeQuery.status !== 'all' ||
    activeQuery.aging ||
    activeQuery.customerId ||
    activeQuery.dateFrom ||
    activeQuery.dateTo,
  );

  const clearAllFilters = () => {
    setSearchInput('');
    updateUrlSearch({
      q: undefined,
      status: 'all',
      aging: undefined,
      customerId: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      dateBasis: undefined,
    });
  };

  const exportRowsToCsv = async (onlySelected: boolean) => {
    setExporting(true);
    try {
      const list = onlySelected
        ? rows.filter((r) => selectedIds.includes(r.id))
        : await mockApi.exportFilteredInvoices(activeQuery);

      downloadCsv(
        `kaffadesk-invoices-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          t('invoices.columnsMap.invoiceNumber'),
          t('invoices.columnsMap.customer'),
          t('invoices.columnsMap.issueDate'),
          t('invoices.columnsMap.dueDate'),
          t('invoices.columnsMap.status'),
          t('invoices.columnsMap.taxRate'),
          t('invoices.columnsMap.total'),
        ],
        list.map((inv) => [
          inv.invoiceNumber,
          locale === 'ar' ? inv.customerNameAr : inv.customerNameEn,
          inv.issueDate,
          inv.dueDate,
          t(`invoices.statuses.${inv.status}`),
          `${inv.taxRatePercent}%`,
          filsToJod(inv.totalFils).toFixed(3),
        ]),
      );
      toast.success(t('invoices.toastExported', { count: list.length }));
    } catch {
      toast.error(t('errors.actionFailed'));
    } finally {
      setExporting(false);
    }
  };

  const handleBulkStatus = (status: InvoiceStatus) => {
    if (!permissions.canChangeInvoiceStatus || selectedIds.length === 0) return;
    bulkStatusMutation.mutate(
      { ids: selectedIds, status },
      {
        onSuccess: () => {
          setRowSelection({});
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">{t('invoices.title')}</h1>
            {permissions.isReadOnly ? <Badge variant="warning">{t('roles.viewer')}</Badge> : null}
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('invoices.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void exportRowsToCsv(false)}
            disabled={exporting || (invoicesQuery.data?.totalCount ?? 0) === 0}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('common.exportCsv')}</span>
          </Button>
          {permissions.canCreateInvoice ? (
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/invoices/new">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('invoices.newInvoice')}</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {permissions.isReadOnly ? (
        <div className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          {t('common.readOnlyNotice')}
        </div>
      ) : null}

      {/* Filter toolbar */}
      <div className="space-y-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5">
        {/* Status pills */}
        <div
          role="tablist"
          aria-label={t('invoices.columnsMap.status')}
          className="flex flex-wrap gap-1.5"
        >
          {STATUS_TABS.map((status) => {
            const active = activeQuery.status === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updateUrlSearch({ status })}
                className={cn(
                  'cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                )}
              >
                {t(`invoices.statuses.${status}`)}
              </button>
            );
          })}
        </div>

        {/* Search + Customer + Dates + Columns */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-end">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              aria-label={t('common.search')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('invoices.searchPlaceholder')}
              className="ps-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              value={activeQuery.customerId || '__all__'}
              onValueChange={(val) =>
                updateUrlSearch({ customerId: val === '__all__' ? undefined : val })
              }
            >
              <SelectTrigger aria-label={t('invoices.filterCustomer')}>
                <SelectValue placeholder={t('invoices.allCustomers')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">{t('invoices.allCustomers')}</SelectItem>
                {(customersQuery.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 md:col-span-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="filter-date-from"
                className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]"
              >
                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t('invoices.dateFrom')}</span>
              </label>
              <div className="relative" dir="ltr">
                <Input
                  id="filter-date-from"
                  type="date"
                  dir="ltr"
                  value={activeQuery.dateFrom}
                  onChange={(e) => updateUrlSearch({ dateFrom: e.target.value || undefined })}
                  className="kd-date-input pl-8 md:pl-3"
                />
                <Calendar
                  className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)] md:hidden"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-date-to"
                className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]"
              >
                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t('invoices.dateTo')}</span>
              </label>
              <div className="relative" dir="ltr">
                <Input
                  id="filter-date-to"
                  type="date"
                  dir="ltr"
                  value={activeQuery.dateTo}
                  onChange={(e) => updateUrlSearch({ dateTo: e.target.value || undefined })}
                  className="kd-date-input pl-8 md:pl-3"
                />
                <Calendar
                  className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)] md:hidden"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 md:col-span-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="w-full gap-1.5 md:w-auto">
                  <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="md:hidden lg:inline">{t('invoices.columns')}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-20">
                <DropdownMenuLabel>{t('invoices.columns')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {table
                  .getAllColumns()
                  .filter((col) => col.getCanHide())
                  .map((col) => {
                    const keyMap: Record<string, string> = {
                      customer: t('invoices.columnsMap.customer'),
                      issueDate: t('invoices.columnsMap.issueDate'),
                      dueDate: t('invoices.columnsMap.dueDate'),
                      status: t('invoices.columnsMap.status'),
                      taxRatePercent: t('invoices.columnsMap.taxRate'),
                      totalFils: t('invoices.columnsMap.total'),
                    };
                    return (
                      <DropdownMenuCheckboxItem
                        key={col.id}
                        checked={col.getIsVisible()}
                        onSelect={(event) => event.preventDefault()}
                        onCheckedChange={(val) => col.toggleVisibility(Boolean(val))}
                      >
                        {keyMap[col.id] ?? col.id}
                      </DropdownMenuCheckboxItem>
                    );
                  })}
                <div className="sticky -bottom-1 -mx-1 mt-1 border-t border-[var(--border-default)] bg-[var(--bg-surface)] p-1">
                  <DropdownMenuItem className="justify-center font-medium text-[var(--accent-ink)]">
                    {t('common.done')}
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {hasFilters ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeQuery.aging ? (
                <button
                  type="button"
                  data-testid="active-aging-chip"
                  onClick={() => updateUrlSearch({ aging: undefined })}
                  aria-label={`${t('invoices.removeFilter')}: ${t(`dashboard.agingBuckets.${activeQuery.aging}`)}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--accent-foreground)]"
                >
                  <span>
                    {t('invoices.activeAgingChip', {
                      bucket: t(`dashboard.agingBuckets.${activeQuery.aging}`),
                    })}
                  </span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ) : null}
              {activeQuery.dateBasis === 'paid' && (activeQuery.dateFrom || activeQuery.dateTo) ? (
                <button
                  type="button"
                  data-testid="active-date-basis-chip"
                  onClick={() =>
                    updateUrlSearch({
                      dateFrom: undefined,
                      dateTo: undefined,
                      dateBasis: undefined,
                    })
                  }
                  aria-label={`${t('invoices.removeFilter')}: ${t('invoices.dateBasisPaid')}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <span className="num-tabular">
                    {t('invoices.activeDateRangeChip', {
                      basis: t('invoices.dateBasisPaid'),
                      from: activeQuery.dateFrom || '…',
                      to: activeQuery.dateTo || '…',
                    })}
                  </span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="ms-auto gap-1 text-xs"
              onClick={clearAllFilters}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.clearFilters')}</span>
            </Button>
          </div>
        ) : null}
      </div>

      {/* Bulk actions bar */}
      {selectedIds.length > 0 ? (
        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs"
        >
          <span className="font-semibold text-[var(--accent-ink)]">
            {t('invoices.selectedCount', { count: selectedIds.length })}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {permissions.canChangeInvoiceStatus ? (
              <>
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => handleBulkStatus('paid')}
                  disabled={bulkStatusMutation.isPending}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('invoices.bulkMarkPaid')}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkStatus('sent')}
                  disabled={bulkStatusMutation.isPending}
                  className="gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('invoices.bulkMarkSent')}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkStatus('cancelled')}
                  disabled={bulkStatusMutation.isPending}
                >
                  {t('invoices.bulkCancel')}
                </Button>
              </>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              onClick={() => void exportRowsToCsv(true)}
              disabled={exporting}
            >
              {t('invoices.bulkExport')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRowSelection({})}>
              {t('invoices.clearSelection')}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Data region */}
      {invoicesQuery.isLoading ? (
        <TableSkeleton rows={10} />
      ) : invoicesQuery.isError || !invoicesQuery.data ? (
        <ErrorState
          onRetry={() => void invoicesQuery.refetch()}
          isRetrying={invoicesQuery.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={t('invoices.emptyTitle')}
          description={t('common.noResultsHint')}
          actionLabel={hasFilters ? t('invoices.emptyAction') : undefined}
          onAction={hasFilters ? clearAllFilters : undefined}
        />
      ) : (
        <div className="kd-content-enter space-y-4">
          {/* Mobile Card List (< 768px) */}
          <div className="space-y-2.5 md:hidden">
            {rows.map((inv) => {
              const checked = Boolean(rowSelection[inv.id]);
              const showCustomer = columnVisibility.customer !== false;
              const showIssueDate = columnVisibility.issueDate !== false;
              const showDueDate = columnVisibility.dueDate !== false;
              const showStatus = columnVisibility.status !== false;
              const showTaxRate = columnVisibility.taxRatePercent !== false;
              const showTotal = columnVisibility.totalFils !== false;
              const showMetaRow = showIssueDate || showDueDate || showTaxRate || showTotal;

              return (
                <article
                  key={inv.id}
                  data-testid="mobile-invoice-card"
                  className={cn(
                    'rounded-lg border bg-[var(--bg-surface)] p-3.5 transition-colors',
                    checked
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-default)]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(val) =>
                          setRowSelection((prev) => ({
                            ...prev,
                            [inv.id]: Boolean(val),
                          }))
                        }
                        aria-label={inv.invoiceNumber}
                      />
                      <div className="min-w-0">
                        <Link
                          to="/invoices/$invoiceId"
                          params={{ invoiceId: inv.id }}
                          className="font-mono-code text-sm font-semibold text-[var(--accent-ink)] hover:underline"
                        >
                          <bdi dir="ltr">{inv.invoiceNumber}</bdi>
                        </Link>
                        {showCustomer ? (
                          <div className="mt-0.5 truncate text-xs font-medium text-[var(--text-primary)]">
                            {locale === 'ar' ? inv.customerNameAr : inv.customerNameEn}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    {showStatus ? <StatusBadge status={inv.status} /> : null}
                  </div>

                  {showMetaRow ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-[var(--border-default)] pt-2.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                        {showIssueDate ? (
                          <span>
                            <span>{t('invoices.columnsMap.issueDate')}: </span>
                            <span className="num-tabular">
                              {formatDate(inv.issueDate, locale, 'short')}
                            </span>
                          </span>
                        ) : null}
                        {showDueDate ? (
                          <span>
                            <span>{t('invoices.columnsMap.dueDate')}: </span>
                            <span className="num-tabular">
                              {formatDate(inv.dueDate, locale, 'short')}
                            </span>
                          </span>
                        ) : null}
                        {showTaxRate ? (
                          <span>
                            <span>{t('invoices.columnsMap.taxRate')}: </span>
                            <bdi dir="ltr" className="num-tabular">
                              {inv.taxRatePercent}%
                            </bdi>
                          </span>
                        ) : null}
                      </div>
                      {showTotal ? (
                        <JodAmount
                          fils={inv.totalFils}
                          className="ms-auto text-sm font-bold text-[var(--text-primary)]"
                        />
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-2.5 flex items-center justify-end gap-2">
                    {permissions.canChangeInvoiceStatus &&
                    (inv.status === 'sent' || inv.status === 'overdue') ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-[var(--success-text)]"
                        disabled={bulkStatusMutation.isPending}
                        onClick={() => bulkStatusMutation.mutate({ ids: [inv.id], status: 'paid' })}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('invoiceDetail.markPaid')}</span>
                      </Button>
                    ) : null}
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link to="/invoices/$invoiceId" params={{ invoiceId: inv.id }}>
                        {t('common.view')}
                      </Link>
                    </Button>
                    {permissions.canEditInvoice ? (
                      <Button asChild variant="secondary" size="sm" className="flex-1">
                        <Link to="/invoices/$invoiceId/edit" params={{ invoiceId: inv.id }}>
                          {t('common.edit')}
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop / Tablet Data Table (>= 768px) with sticky first column */}
          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] md:block">
            <table className="w-full border-collapse text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header, idx) => (
                      <th
                        key={header.id}
                        scope="col"
                        className={cn(
                          'px-3 py-2.5 text-start font-semibold whitespace-nowrap',
                          idx === 0 && 'sticky start-0 z-10 w-10 bg-[var(--bg-subtle)]',
                          idx === 1 && 'sticky start-10 z-10 bg-[var(--bg-subtle)]',
                        )}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {table.getRowModel().rows.map((row) => {
                  const selected = row.getIsSelected();
                  return (
                    <tr
                      key={row.id}
                      data-state={selected ? 'selected' : undefined}
                      className={cn(
                        'transition-colors hover:bg-[var(--bg-subtle)]/70',
                        selected && 'bg-[var(--accent-soft)]/70',
                      )}
                    >
                      {row.getVisibleCells().map((cell, idx) => (
                        <td
                          key={cell.id}
                          className={cn(
                            'px-3 py-2.5 align-middle',
                            idx === 0 && 'sticky start-0 z-10 w-10 bg-[var(--bg-surface)]',
                            idx === 1 && 'sticky start-10 z-10 bg-[var(--bg-surface)]',
                            selected && idx <= 1 && 'bg-[var(--accent-soft)]',
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs sm:flex-row">
            <span className="num-tabular text-[var(--text-secondary)]">
              {t('invoices.pagination', {
                page: invoicesQuery.data.page,
                totalPages: invoicesQuery.data.totalPages,
                totalCount: invoicesQuery.data.totalCount,
              })}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-secondary)]">{t('invoices.rowsPerPage')}</span>
                <Select
                  value={String(activeQuery.pageSize)}
                  onValueChange={(val) =>
                    updateUrlSearch({ pageSize: Number(val), page: 1 }, false)
                  }
                >
                  <SelectTrigger aria-label={t('invoices.rowsPerPage')} className="h-8 w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[10, 15, 25, 50].map((sz) => (
                      <SelectItem key={sz} value={String(sz)}>
                        {sz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={invoicesQuery.data.page <= 1}
                onClick={() =>
                  updateUrlSearch({ page: Math.max(1, invoicesQuery.data.page - 1) }, false)
                }
              >
                {t('invoices.prevPage')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={invoicesQuery.data.page >= invoicesQuery.data.totalPages}
                onClick={() =>
                  updateUrlSearch(
                    {
                      page: Math.min(invoicesQuery.data.totalPages, invoicesQuery.data.page + 1),
                    },
                    false,
                  )
                }
              >
                {t('invoices.nextPage')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
