export type Locale = 'ar' | 'en';
export type UserRole = 'owner' | 'accountant' | 'viewer';
export type ThemeMode = 'light' | 'dark' | 'system';

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export type PaymentMethod = 'cliq' | 'bank_transfer' | 'cash' | 'cheque';

export type ExpenseCategory =
  | 'salaries'
  | 'rent_utilities'
  | 'cloud_telecom'
  | 'logistics_fuel'
  | 'inventory_supplies'
  | 'marketing_legal';

export type DateRangePreset = '30d' | '90d' | '6m' | '12m';
export type ReportGrouping = 'monthly' | 'quarterly';

export interface DemoUser {
  id: string;
  email: string;
  password: string;
  role: UserRole;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
}

export interface Customer {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  contactNameAr: string;
  contactNameEn: string;
  cityAr: string;
  cityEn: string;
  neighborhoodAr: string;
  neighborhoodEn: string;
  phone: string;
  email: string;
  taxNumber: string;
  createdAt: string;
}

export interface CustomerWithStats extends Customer {
  invoiceCount: number;
  totalBilledFils: number;
  totalPaidFils: number;
  outstandingFils: number;
  overdueFils: number;
}

export interface InvoiceLineItem {
  id: string;
  descriptionAr: string;
  descriptionEn: string;
  quantity: number;
  unitPriceFils: number;
  lineTotalFils: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: PaymentMethod;
  taxRatePercent: number;
  subtotalFils: number;
  taxFils: number;
  totalFils: number;
  lineItems: InvoiceLineItem[];
  notesAr?: string;
  notesEn?: string;
  updatedAt: string;
}

export interface EnrichedInvoice extends Invoice {
  customerNameAr: string;
  customerNameEn: string;
  customerCode: string;
  customerPhone: string;
}

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  vendorAr: string;
  vendorEn: string;
  amountFils: number;
  reference: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actorNameAr: string;
  actorNameEn: string;
  type:
    | 'invoice_created'
    | 'invoice_updated'
    | 'invoice_paid'
    | 'invoice_sent'
    | 'invoice_cancelled'
    | 'settings_updated'
    | 'customer_created';
  entityId: string;
  entityLabel: string;
  amountFils?: number;
}

export interface CompanySettings {
  companyNameAr: string;
  companyNameEn: string;
  taxNumber: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  email: string;
  defaultTaxRatePercent: number;
  notifications: {
    overdueAlerts: boolean;
    overdueGraceDays: number;
    paymentToasts: boolean;
    weeklyDigest: boolean;
  };
}

export type InvoiceSortField =
  'invoiceNumber' | 'customer' | 'issueDate' | 'dueDate' | 'totalFils' | 'status';

export type SortDirection = 'asc' | 'desc';

export type AgingBucketKey = 'current' | 'days_1_30' | 'days_31_60' | 'days_61_90' | 'days_90_plus';

export interface InvoiceListQuery {
  q?: string;
  status?: InvoiceStatus | 'all';
  aging?: AgingBucketKey;
  customerId?: string;
  dateFrom?: string;
  dateTo?: string;
  dateBasis?: 'issue' | 'paid';
  sortBy?: InvoiceSortField;
  sortDir?: SortDirection;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CashFlowPoint {
  period: string;
  revenueFils: number;
  expensesFils: number;
  netFils: number;
}

export interface AgingBucketPoint {
  bucket: 'current' | 'days_1_30' | 'days_31_60' | 'days_61_90' | 'days_90_plus';
  amountFils: number;
  count: number;
}

export interface DashboardSummary {
  range: DateRangePreset;
  kpis: {
    revenueFils: number;
    paidCount: number;
    revenueSparkline: number[];
    outstandingFils: number;
    outstandingCount: number;
    outstandingSparkline: number[];
    overdueFils: number;
    overdueCount: number;
    overdueSparkline: number[];
    averageDaysToPay: number;
    avgDaysSparkline: number[];
  };
  cashFlow: CashFlowPoint[];
  aging: AgingBucketPoint[];
  recentActivity: ActivityEvent[];
}

export interface ExpenseBreakdownPoint {
  category: ExpenseCategory;
  amountFils: number;
  sharePercent: number;
}

export interface StatusBreakdownPoint {
  status: InvoiceStatus;
  count: number;
  amountFils: number;
}

export interface TopCustomerPoint {
  customerId: string;
  code: string;
  nameAr: string;
  nameEn: string;
  invoiceCount: number;
  totalBilledFils: number;
  paidFils: number;
  outstandingFils: number;
}

export interface ReportsSummary {
  range: DateRangePreset;
  grouping: ReportGrouping;
  totals: {
    invoicedFils: number;
    collectedFils: number;
    expensesFils: number;
    netCashFlowFils: number;
    collectionRatePercent: number;
  };
  cashFlowSeries: CashFlowPoint[];
  expensesByCategory: ExpenseBreakdownPoint[];
  statusDistribution: StatusBreakdownPoint[];
  topCustomers: TopCustomerPoint[];
}

export interface DemoDatabase {
  version: number;
  customers: Customer[];
  invoices: Invoice[];
  expenses: Expense[];
  activities: ActivityEvent[];
  settings: CompanySettings;
  nextInvoiceSeq: number;
  nextCustomerSeq: number;
}
