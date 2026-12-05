import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { mockApi, type UpsertCustomerInput, type UpsertInvoiceInput } from '@/lib/mock-api/client';
import { queryKeys } from '@/lib/mock-api/query-keys';
import type {
  CompanySettings,
  DateRangePreset,
  DemoDatabase,
  EnrichedInvoice,
  ExpenseCategory,
  InvoiceListQuery,
  InvoiceStatus,
  PaginatedResult,
  ReportGrouping,
} from '@/types/domain';

export function useDashboardQuery(range: DateRangePreset) {
  return useQuery({
    queryKey: queryKeys.dashboard(range),
    queryFn: () => mockApi.getDashboardSummary(range),
    retry: false,
  });
}

export function useInvoicesQuery(query: InvoiceListQuery) {
  return useQuery({
    queryKey: queryKeys.invoices(query),
    queryFn: () => mockApi.listInvoices(query),
    retry: false,
    placeholderData: (prev) => prev,
  });
}

export function useInvoiceQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.invoice(id),
    queryFn: () => mockApi.getInvoice(id),
    retry: false,
  });
}

export function useCustomersQuery(query: {
  q?: string;
  sortBy?: 'name' | 'billed' | 'outstanding' | 'invoices';
  sortDir?: 'asc' | 'desc';
}) {
  return useQuery({
    queryKey: queryKeys.customers(query),
    queryFn: () => mockApi.listCustomers(query),
    retry: false,
  });
}

export function useCustomerDetailQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.customer(id),
    queryFn: () => mockApi.getCustomerDetail(id),
    retry: false,
  });
}

export function useReportsQuery(range: DateRangePreset, grouping: ReportGrouping) {
  return useQuery({
    queryKey: queryKeys.reports(range, grouping),
    queryFn: () => mockApi.getReportsSummary(range, grouping),
    retry: false,
  });
}

export function useExpensesQuery(
  query: {
    range?: DateRangePreset;
    category?: ExpenseCategory;
    dateFrom?: string;
    dateTo?: string;
  },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.expenses(query),
    queryFn: () => mockApi.listExpenses(query),
    enabled,
    retry: false,
  });
}

export function useSettingsQuery() {
  return useQuery({
    queryKey: queryKeys.settings(),
    queryFn: () => mockApi.getSettings(),
    retry: false,
  });
}

function useInvalidateLedger() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['invoices'] });
    void queryClient.invalidateQueries({ queryKey: ['invoice'] });
    void queryClient.invalidateQueries({ queryKey: ['customers'] });
    void queryClient.invalidateQueries({ queryKey: ['customer'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
    void queryClient.invalidateQueries({ queryKey: ['settings'] });
  };
}

function showUndoToast(
  message: string,
  previousSnapshot: DemoDatabase,
  undoLabel: string,
  restoredLabel: string,
  invalidateAll: () => void,
) {
  toast.success(message, {
    duration: 6500,
    action: {
      label: undoLabel,
      onClick: () => {
        mockApi.restoreDatabaseSnapshot(previousSnapshot);
        invalidateAll();
        toast.info(restoredLabel);
      },
    },
  });
}

export function useBulkUpdateInvoiceStatusMutation() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const invalidateAll = useInvalidateLedger();

  return useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: InvoiceStatus }) =>
      mockApi.bulkUpdateInvoiceStatus(ids, status),
    onMutate: async ({ ids, status }) => {
      await queryClient.cancelQueries({ queryKey: ['invoices'] });
      await queryClient.cancelQueries({ queryKey: ['invoice'] });

      const previousLists = queryClient.getQueriesData<PaginatedResult<EnrichedInvoice>>({
        queryKey: ['invoices'],
      });
      const idSet = new Set(ids);

      for (const [key, data] of previousLists) {
        if (!data) continue;
        queryClient.setQueryData(key, {
          ...data,
          items: data.items.map((inv) => (idSet.has(inv.id) ? { ...inv, status } : inv)),
        });
      }

      const previousSingles = new Map<string, EnrichedInvoice | null>();
      for (const id of ids) {
        const single = queryClient.getQueryData<EnrichedInvoice | null>(queryKeys.invoice(id));
        if (single) {
          previousSingles.set(id, single);
          queryClient.setQueryData(queryKeys.invoice(id), {
            ...single,
            status,
          });
        }
      }

      return { previousLists, previousSingles };
    },
    onError: (_err, _vars, context) => {
      if (context) {
        for (const [key, data] of context.previousLists) {
          queryClient.setQueryData(key, data);
        }
        for (const [id, data] of context.previousSingles) {
          queryClient.setQueryData(queryKeys.invoice(id), data);
        }
      }
      toast.error(t('errors.actionFailed'));
    },
    onSuccess: (result) => {
      invalidateAll();
      showUndoToast(
        t('invoices.toastUpdated', { count: result.updatedCount }),
        result.previousSnapshot,
        t('common.undo'),
        t('common.restoredAction'),
        invalidateAll,
      );
    },
  });
}

export function useCreateInvoiceMutation() {
  const { t } = useTranslation();
  const invalidateAll = useInvalidateLedger();

  return useMutation({
    mutationFn: (input: UpsertInvoiceInput) => mockApi.createInvoice(input),
    onError: () => {
      toast.error(t('errors.actionFailed'));
    },
    onSuccess: (result) => {
      invalidateAll();
      showUndoToast(
        t('invoiceForm.toastCreated', { number: result.invoice.invoiceNumber }),
        result.previousSnapshot,
        t('common.undo'),
        t('common.restoredAction'),
        invalidateAll,
      );
    },
  });
}

export function useUpdateInvoiceMutation(id: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const invalidateAll = useInvalidateLedger();

  return useMutation({
    mutationFn: (input: UpsertInvoiceInput) => mockApi.updateInvoice(id, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.invoice(id) });
      const prev = queryClient.getQueryData<EnrichedInvoice | null>(queryKeys.invoice(id));
      if (prev) {
        queryClient.setQueryData(queryKeys.invoice(id), {
          ...prev,
          status: input.status,
          issueDate: input.issueDate,
          dueDate: input.dueDate,
          taxRatePercent: input.taxRatePercent,
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev !== undefined) {
        queryClient.setQueryData(queryKeys.invoice(id), ctx.prev);
      }
      toast.error(t('errors.actionFailed'));
    },
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.invoice(id), result.invoice);
      invalidateAll();
      showUndoToast(
        t('invoiceForm.toastSaved', { number: result.invoice.invoiceNumber }),
        result.previousSnapshot,
        t('common.undo'),
        t('common.restoredAction'),
        invalidateAll,
      );
    },
  });
}

export function useUpsertCustomerMutation() {
  const { t } = useTranslation();
  const invalidateAll = useInvalidateLedger();

  return useMutation({
    mutationFn: (input: UpsertCustomerInput) => mockApi.upsertCustomer(input),
    onError: () => {
      toast.error(t('errors.actionFailed'));
    },
    onSuccess: () => {
      invalidateAll();
      toast.success(t('customers.savedToast'));
    },
  });
}

export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const invalidateAll = useInvalidateLedger();

  return useMutation({
    mutationFn: (next: CompanySettings) => mockApi.updateSettings(next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.settings() });
      const prev = queryClient.getQueryData<CompanySettings>(queryKeys.settings());
      queryClient.setQueryData(queryKeys.settings(), next);
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(queryKeys.settings(), ctx.prev);
      }
      toast.error(t('errors.actionFailed'));
    },
    onSuccess: () => {
      invalidateAll();
      toast.success(t('settings.savedToast'));
    },
  });
}

export function useResetDemoMutation() {
  const { t } = useTranslation();
  const invalidateAll = useInvalidateLedger();

  return useMutation({
    mutationFn: () => mockApi.resetDatabase(),
    onError: () => {
      toast.error(t('errors.actionFailed'));
    },
    onSuccess: () => {
      invalidateAll();
      toast.success(t('settings.resetDone'));
    },
  });
}
