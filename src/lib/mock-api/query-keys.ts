import type { DateRangePreset, InvoiceListQuery, ReportGrouping } from '@/types/domain';

export const queryKeys = {
  dashboard: (range: DateRangePreset) => ['dashboard', range] as const,
  invoices: (query: InvoiceListQuery) => ['invoices', query] as const,
  invoice: (id: string) => ['invoice', id] as const,
  customers: (query: { q?: string; sortBy?: string; sortDir?: string }) =>
    ['customers', query] as const,
  customer: (id: string) => ['customer', id] as const,
  reports: (range: DateRangePreset, grouping: ReportGrouping) =>
    ['reports', range, grouping] as const,
  expenses: (query: {
    range?: DateRangePreset;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => ['expenses', query] as const,
  settings: () => ['settings'] as const,
};
