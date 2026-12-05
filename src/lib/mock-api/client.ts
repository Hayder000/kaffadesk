import { DEMO_TODAY, createSeedDatabase } from '@/data/seed';
import { computeInvoiceTotals, computeLineTotalFils } from '@/lib/format';
import { useAppStore } from '@/stores/app-store';
import type {
  ActivityEvent,
  AgingBucketKey,
  AgingBucketPoint,
  CashFlowPoint,
  CompanySettings,
  Customer,
  CustomerWithStats,
  DashboardSummary,
  DateRangePreset,
  DemoDatabase,
  EnrichedInvoice,
  Expense,
  ExpenseBreakdownPoint,
  ExpenseCategory,
  Invoice,
  InvoiceListQuery,
  InvoiceStatus,
  PaginatedResult,
  PaymentMethod,
  ReportGrouping,
  ReportsSummary,
  StatusBreakdownPoint,
  TopCustomerPoint,
} from '@/types/domain';

const DB_STORAGE_KEY = 'kaffadesk_db_v1';

export class MockApiError extends Error {
  readonly code: 'SIMULATED_ERROR' | 'NOT_FOUND' | 'FORBIDDEN';

  constructor(message: string, code: 'SIMULATED_ERROR' | 'NOT_FOUND' | 'FORBIDDEN') {
    super(message);
    this.name = 'MockApiError';
    this.code = code;
  }
}

function readDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.invoices)) {
        return parsed;
      }
    }
  } catch {
    // Corrupted local cache falls back cleanly to deterministic seed
  }
  const seeded = createSeedDatabase();
  writeDb(seeded);
  return seeded;
}

function writeDb(db: DemoDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in private browsing fallback
  }
}

async function simulateNetwork(): Promise<void> {
  const delay = 140 + Math.floor(Math.random() * 140);
  await new Promise<void>((resolve) => {
    setTimeout(resolve, delay);
  });
  const { simulateApiError, occasionalErrorRate } = useAppStore.getState();
  if (simulateApiError || (occasionalErrorRate > 0 && Math.random() < occasionalErrorRate)) {
    throw new MockApiError('Simulated API failure for retry verification', 'SIMULATED_ERROR');
  }
}

function rangeStartDate(range: DateRangePreset): string {
  switch (range) {
    case '30d':
      return '2026-11-05';
    case '90d':
      return '2026-09-06';
    case '6m':
      return '2026-06-05';
    case '12m':
      return '2026-01-01';
  }
}

function diffDays(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T12:00:00Z`).getTime();
  const b = new Date(`${toIso}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

function enrichInvoices(invoices: Invoice[], customers: Customer[]): EnrichedInvoice[] {
  const customerMap = new Map<string, Customer>();
  for (const c of customers) {
    customerMap.set(c.id, c);
  }
  return invoices.map((inv) => {
    const c = customerMap.get(inv.customerId);
    return {
      ...inv,
      customerNameAr: c?.nameAr ?? 'عميل غير معروف',
      customerNameEn: c?.nameEn ?? 'Unknown customer',
      customerCode: c?.code ?? 'CUST-000',
      customerPhone: c?.phone ?? '+962 70 000 0000',
    };
  });
}

function getAgingBucket(dueDate: string): AgingBucketKey {
  const late = diffDays(dueDate, DEMO_TODAY);
  if (late <= 0) return 'current';
  if (late <= 30) return 'days_1_30';
  if (late <= 60) return 'days_31_60';
  if (late <= 90) return 'days_61_90';
  return 'days_90_plus';
}

function filterInvoicesList(list: EnrichedInvoice[], query: InvoiceListQuery): EnrichedInvoice[] {
  const search = query.q?.trim().toLowerCase() ?? '';
  const status = query.status ?? 'all';
  const aging = query.aging;
  const customerId = query.customerId?.trim() ?? '';
  const dateFrom = query.dateFrom?.trim() ?? '';
  const dateTo = query.dateTo?.trim() ?? '';
  const dateBasis = query.dateBasis ?? 'issue';

  return list.filter((inv) => {
    if (status !== 'all' && inv.status !== status) return false;
    if (aging) {
      if (inv.status !== 'sent' && inv.status !== 'overdue') return false;
      if (getAgingBucket(inv.dueDate) !== aging) return false;
    }
    if (customerId && inv.customerId !== customerId) return false;
    const targetDate = dateBasis === 'paid' ? (inv.paidDate ?? inv.issueDate) : inv.issueDate;
    if (dateFrom && targetDate < dateFrom) return false;
    if (dateTo && targetDate > dateTo) return false;
    if (search) {
      const hay =
        `${inv.invoiceNumber} ${inv.customerNameAr} ${inv.customerNameEn} ${inv.customerCode}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });
}

function sortInvoicesList(
  list: EnrichedInvoice[],
  sortBy: InvoiceListQuery['sortBy'] = 'issueDate',
  sortDir: InvoiceListQuery['sortDir'] = 'desc',
): EnrichedInvoice[] {
  const factor = sortDir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (sortBy) {
      case 'invoiceNumber':
        cmp = a.invoiceNumber.localeCompare(b.invoiceNumber);
        break;
      case 'customer':
        cmp = a.customerNameEn.localeCompare(b.customerNameEn);
        break;
      case 'dueDate':
        cmp = a.dueDate.localeCompare(b.dueDate);
        break;
      case 'totalFils':
        cmp = a.totalFils - b.totalFils;
        break;
      case 'status':
        cmp = a.status.localeCompare(b.status);
        break;
      case 'issueDate':
      default:
        cmp = a.issueDate.localeCompare(b.issueDate);
        break;
    }
    if (cmp === 0) {
      cmp = a.invoiceNumber.localeCompare(b.invoiceNumber);
    }
    return cmp * factor;
  });
}

function getAllMonths2026(): string[] {
  return Array.from({ length: 12 }, (_, idx) => `2026-${String(idx + 1).padStart(2, '0')}`);
}

function toQuarterKey(yyyyMm: string): string {
  const [year, monthStr] = yyyyMm.split('-');
  const month = Number(monthStr ?? '1');
  const q = Math.ceil(month / 3);
  return `${year ?? '2026'}-Q${q}`;
}

function computeCashFlow(
  db: DemoDatabase,
  range: DateRangePreset,
  grouping: ReportGrouping = 'monthly',
): CashFlowPoint[] {
  const start = rangeStartDate(range);
  const startMonth = start.slice(0, 7);
  const months = getAllMonths2026().filter((m) => m >= startMonth);

  const monthRev = new Map<string, number>();
  const monthExp = new Map<string, number>();
  for (const m of months) {
    monthRev.set(m, 0);
    monthExp.set(m, 0);
  }

  for (const inv of db.invoices) {
    if (inv.status !== 'paid') continue;
    const revDate = inv.paidDate ?? inv.issueDate;
    const m = revDate.slice(0, 7);
    if (monthRev.has(m)) {
      monthRev.set(m, (monthRev.get(m) ?? 0) + inv.totalFils);
    }
  }

  for (const exp of db.expenses) {
    const m = exp.date.slice(0, 7);
    if (monthExp.has(m)) {
      monthExp.set(m, (monthExp.get(m) ?? 0) + exp.amountFils);
    }
  }

  const monthlyPoints: CashFlowPoint[] = months.map((period) => {
    const revenueFils = monthRev.get(period) ?? 0;
    const expensesFils = monthExp.get(period) ?? 0;
    return {
      period,
      revenueFils,
      expensesFils,
      netFils: revenueFils - expensesFils,
    };
  });

  if (grouping === 'monthly') return monthlyPoints;

  const quarterMap = new Map<string, CashFlowPoint>();
  for (const pt of monthlyPoints) {
    const qKey = toQuarterKey(pt.period);
    const prev = quarterMap.get(qKey) ?? {
      period: qKey,
      revenueFils: 0,
      expensesFils: 0,
      netFils: 0,
    };
    prev.revenueFils += pt.revenueFils;
    prev.expensesFils += pt.expensesFils;
    prev.netFils = prev.revenueFils - prev.expensesFils;
    quarterMap.set(qKey, prev);
  }
  return Array.from(quarterMap.values());
}

function recordActivity(
  db: DemoDatabase,
  partial: Omit<ActivityEvent, 'id' | 'timestamp' | 'actorNameAr' | 'actorNameEn'>,
): void {
  const user = useAppStore.getState().user;
  const event: ActivityEvent = {
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    actorNameAr: user?.nameAr ?? 'طارق الحوامدة',
    actorNameEn: user?.nameEn ?? 'Tariq Al-Hawamdeh',
    ...partial,
  };
  db.activities = [event, ...db.activities].slice(0, 30);
}

export interface UpsertInvoiceInput {
  customerId: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: PaymentMethod;
  taxRatePercent: number;
  lineItems: Array<{
    id?: string;
    descriptionAr: string;
    descriptionEn: string;
    quantity: number;
    unitPriceFils: number;
  }>;
  notesAr?: string;
  notesEn?: string;
}

export interface UpsertCustomerInput {
  id?: string;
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
}

export const mockApi = {
  getDatabaseSnapshot(): DemoDatabase {
    return readDb();
  },

  restoreDatabaseSnapshot(snapshot: DemoDatabase): DemoDatabase {
    writeDb(snapshot);
    return snapshot;
  },

  async resetDatabase(): Promise<DemoDatabase> {
    await simulateNetwork();
    const seeded = createSeedDatabase();
    writeDb(seeded);
    return seeded;
  },

  async getDashboardSummary(range: DateRangePreset): Promise<DashboardSummary> {
    await simulateNetwork();
    const db = readDb();
    const start = rangeStartDate(range);

    const paidInRange = db.invoices.filter((inv) => {
      if (inv.status !== 'paid') return false;
      const d = inv.paidDate ?? inv.issueDate;
      return d >= start && d <= DEMO_TODAY;
    });

    const revenueFils = paidInRange.reduce((acc, inv) => acc + inv.totalFils, 0);

    const openInvoices = db.invoices.filter(
      (inv) => inv.status === 'sent' || inv.status === 'overdue',
    );
    const outstandingFils = openInvoices.reduce((acc, inv) => acc + inv.totalFils, 0);

    const overdueInvoices = db.invoices.filter((inv) => inv.status === 'overdue');
    const overdueFils = overdueInvoices.reduce((acc, inv) => acc + inv.totalFils, 0);

    const daySamples = (
      paidInRange.length > 0 ? paidInRange : db.invoices.filter((inv) => inv.status === 'paid')
    )
      .map((inv) => Math.max(1, diffDays(inv.issueDate, inv.paidDate ?? inv.issueDate)))
      .filter((d) => Number.isFinite(d));

    const averageDaysToPay =
      daySamples.length > 0
        ? Math.round((daySamples.reduce((a, b) => a + b, 0) / daySamples.length) * 10) / 10
        : 0;

    const cashFlow = computeCashFlow(db, range, 'monthly');
    const revSpark = cashFlow.map((c) => Math.round(c.revenueFils / 1000));
    const allMonths = getAllMonths2026();
    const monthSlices = allMonths.slice(-Math.max(4, cashFlow.length));

    const outstandingSpark = monthSlices.map((m) =>
      Math.round(
        db.invoices
          .filter(
            (inv) =>
              (inv.status === 'sent' || inv.status === 'overdue') && inv.issueDate.slice(0, 7) <= m,
          )
          .reduce((s, inv) => s + inv.totalFils, 0) / 1000,
      ),
    );

    const overdueSpark = monthSlices.map((m) =>
      Math.round(
        db.invoices
          .filter((inv) => inv.status === 'overdue' && inv.dueDate.slice(0, 7) <= m)
          .reduce((s, inv) => s + inv.totalFils, 0) / 1000,
      ),
    );

    const avgDaysSpark = monthSlices.map((m) => {
      const mPaid = db.invoices.filter(
        (inv) => inv.status === 'paid' && (inv.paidDate ?? inv.issueDate).slice(0, 7) === m,
      );
      if (mPaid.length === 0) return averageDaysToPay;
      const totalD = mPaid.reduce(
        (s, inv) => s + Math.max(1, diffDays(inv.issueDate, inv.paidDate ?? inv.issueDate)),
        0,
      );
      return Math.round((totalD / mPaid.length) * 10) / 10;
    });

    const agingBuckets: Record<AgingBucketPoint['bucket'], AgingBucketPoint> = {
      current: { bucket: 'current', amountFils: 0, count: 0 },
      days_1_30: { bucket: 'days_1_30', amountFils: 0, count: 0 },
      days_31_60: { bucket: 'days_31_60', amountFils: 0, count: 0 },
      days_61_90: { bucket: 'days_61_90', amountFils: 0, count: 0 },
      days_90_plus: { bucket: 'days_90_plus', amountFils: 0, count: 0 },
    };

    for (const inv of openInvoices) {
      const late = diffDays(inv.dueDate, DEMO_TODAY);
      const bucketKey: AgingBucketPoint['bucket'] =
        late <= 0
          ? 'current'
          : late <= 30
            ? 'days_1_30'
            : late <= 60
              ? 'days_31_60'
              : late <= 90
                ? 'days_61_90'
                : 'days_90_plus';
      agingBuckets[bucketKey].amountFils += inv.totalFils;
      agingBuckets[bucketKey].count += 1;
    }

    return {
      range,
      kpis: {
        revenueFils,
        paidCount: paidInRange.length,
        revenueSparkline: revSpark.length >= 2 ? revSpark : [revSpark[0] ?? 0, revSpark[0] ?? 0],
        outstandingFils,
        outstandingCount: openInvoices.length,
        outstandingSparkline: outstandingSpark,
        overdueFils,
        overdueCount: overdueInvoices.length,
        overdueSparkline: overdueSpark,
        averageDaysToPay,
        avgDaysSparkline: avgDaysSpark,
      },
      cashFlow,
      aging: Object.values(agingBuckets),
      recentActivity: db.activities.slice(0, 8),
    };
  },

  async listInvoices(query: InvoiceListQuery): Promise<PaginatedResult<EnrichedInvoice>> {
    await simulateNetwork();
    const db = readDb();
    const enriched = enrichInvoices(db.invoices, db.customers);
    const filtered = filterInvoicesList(enriched, query);
    const sorted = sortInvoicesList(filtered, query.sortBy, query.sortDir);

    const pageSize = Math.max(5, Math.min(50, query.pageSize ?? 15));
    const totalCount = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const page = Math.max(1, Math.min(totalPages, query.page ?? 1));
    const offset = (page - 1) * pageSize;

    return {
      items: sorted.slice(offset, offset + pageSize),
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  },

  async exportFilteredInvoices(query: InvoiceListQuery): Promise<EnrichedInvoice[]> {
    await simulateNetwork();
    const db = readDb();
    const enriched = enrichInvoices(db.invoices, db.customers);
    const filtered = filterInvoicesList(enriched, query);
    return sortInvoicesList(filtered, query.sortBy, query.sortDir);
  },

  async getInvoice(id: string): Promise<EnrichedInvoice | null> {
    await simulateNetwork();
    const db = readDb();
    const found = db.invoices.find((inv) => inv.id === id);
    if (!found) return null;
    return enrichInvoices([found], db.customers)[0] ?? null;
  },

  async createInvoice(input: UpsertInvoiceInput): Promise<{
    invoice: EnrichedInvoice;
    previousSnapshot: DemoDatabase;
  }> {
    await simulateNetwork();
    const db = readDb();
    const previousSnapshot = structuredClone(db);
    const seq = db.nextInvoiceSeq;
    const id = `inv-${String(seq).padStart(4, '0')}`;
    const invoiceNumber = `KD-2026-${String(seq).padStart(4, '0')}`;

    const lineItems = input.lineItems.map((item, idx) => ({
      id: item.id ?? `li-${seq}-${idx + 1}`,
      descriptionAr: item.descriptionAr,
      descriptionEn: item.descriptionEn,
      quantity: item.quantity,
      unitPriceFils: item.unitPriceFils,
      lineTotalFils: computeLineTotalFils(item.quantity, item.unitPriceFils),
    }));

    const { subtotalFils, taxFils, totalFils } = computeInvoiceTotals(
      lineItems,
      input.taxRatePercent,
    );

    const newInvoice: Invoice = {
      id,
      invoiceNumber,
      customerId: input.customerId,
      status: input.status,
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      paidDate: input.status === 'paid' ? (input.paidDate ?? DEMO_TODAY) : undefined,
      paymentMethod: input.status === 'paid' ? (input.paymentMethod ?? 'cliq') : undefined,
      taxRatePercent: input.taxRatePercent,
      subtotalFils,
      taxFils,
      totalFils,
      lineItems,
      notesAr: input.notesAr,
      notesEn: input.notesEn,
      updatedAt: new Date().toISOString(),
    };

    db.invoices = [newInvoice, ...db.invoices];
    db.nextInvoiceSeq = seq + 1;
    recordActivity(db, {
      type: input.status === 'paid' ? 'invoice_paid' : 'invoice_created',
      entityId: newInvoice.id,
      entityLabel: newInvoice.invoiceNumber,
      amountFils: newInvoice.totalFils,
    });
    writeDb(db);

    const enriched = enrichInvoices([newInvoice], db.customers)[0]!;
    return { invoice: enriched, previousSnapshot };
  },

  async updateInvoice(
    id: string,
    input: UpsertInvoiceInput,
  ): Promise<{ invoice: EnrichedInvoice; previousSnapshot: DemoDatabase }> {
    await simulateNetwork();
    const db = readDb();
    const previousSnapshot = structuredClone(db);
    const idx = db.invoices.findIndex((inv) => inv.id === id);
    if (idx === -1) {
      throw new MockApiError('Invoice not found', 'NOT_FOUND');
    }
    const existing = db.invoices[idx]!;
    const lineItems = input.lineItems.map((item, liIdx) => ({
      id: item.id ?? `li-${existing.id}-${liIdx + 1}`,
      descriptionAr: item.descriptionAr,
      descriptionEn: item.descriptionEn,
      quantity: item.quantity,
      unitPriceFils: item.unitPriceFils,
      lineTotalFils: computeLineTotalFils(item.quantity, item.unitPriceFils),
    }));
    const { subtotalFils, taxFils, totalFils } = computeInvoiceTotals(
      lineItems,
      input.taxRatePercent,
    );

    const updated: Invoice = {
      ...existing,
      customerId: input.customerId,
      status: input.status,
      issueDate: input.issueDate,
      dueDate: input.dueDate,
      paidDate:
        input.status === 'paid' ? (input.paidDate ?? existing.paidDate ?? DEMO_TODAY) : undefined,
      paymentMethod:
        input.status === 'paid'
          ? (input.paymentMethod ?? existing.paymentMethod ?? 'cliq')
          : undefined,
      taxRatePercent: input.taxRatePercent,
      subtotalFils,
      taxFils,
      totalFils,
      lineItems,
      notesAr: input.notesAr,
      notesEn: input.notesEn,
      updatedAt: new Date().toISOString(),
    };

    db.invoices[idx] = updated;
    recordActivity(db, {
      type:
        updated.status === 'paid' && existing.status !== 'paid'
          ? 'invoice_paid'
          : 'invoice_updated',
      entityId: updated.id,
      entityLabel: updated.invoiceNumber,
      amountFils: updated.totalFils,
    });
    writeDb(db);

    const enriched = enrichInvoices([updated], db.customers)[0]!;
    return { invoice: enriched, previousSnapshot };
  },

  async bulkUpdateInvoiceStatus(
    ids: string[],
    status: InvoiceStatus,
  ): Promise<{ updatedCount: number; previousSnapshot: DemoDatabase }> {
    await simulateNetwork();
    const db = readDb();
    const previousSnapshot = structuredClone(db);
    const idSet = new Set(ids);
    let updatedCount = 0;

    db.invoices = db.invoices.map((inv) => {
      if (!idSet.has(inv.id)) return inv;
      updatedCount += 1;
      return {
        ...inv,
        status,
        paidDate: status === 'paid' ? (inv.paidDate ?? DEMO_TODAY) : undefined,
        paymentMethod: status === 'paid' ? (inv.paymentMethod ?? 'cliq') : undefined,
        updatedAt: new Date().toISOString(),
      };
    });

    if (updatedCount > 0) {
      const firstId = ids[0] ?? '';
      const firstInv = db.invoices.find((i) => i.id === firstId);
      recordActivity(db, {
        type:
          status === 'paid'
            ? 'invoice_paid'
            : status === 'cancelled'
              ? 'invoice_cancelled'
              : status === 'sent'
                ? 'invoice_sent'
                : 'invoice_updated',
        entityId: firstId,
        entityLabel:
          updatedCount === 1 && firstInv ? firstInv.invoiceNumber : `${updatedCount} invoices`,
      });
    }

    writeDb(db);
    return { updatedCount, previousSnapshot };
  },

  async listCustomers(query: {
    q?: string;
    sortBy?: 'name' | 'billed' | 'outstanding' | 'invoices';
    sortDir?: 'asc' | 'desc';
  }): Promise<CustomerWithStats[]> {
    await simulateNetwork();
    const db = readDb();
    const search = query.q?.trim().toLowerCase() ?? '';

    const statsMap = new Map<
      string,
      { count: number; billed: number; paid: number; outstanding: number; overdue: number }
    >();

    for (const inv of db.invoices) {
      const s = statsMap.get(inv.customerId) ?? {
        count: 0,
        billed: 0,
        paid: 0,
        outstanding: 0,
        overdue: 0,
      };
      s.count += 1;
      if (inv.status !== 'cancelled' && inv.status !== 'draft') {
        s.billed += inv.totalFils;
      }
      if (inv.status === 'paid') {
        s.paid += inv.totalFils;
      }
      if (inv.status === 'sent' || inv.status === 'overdue') {
        s.outstanding += inv.totalFils;
      }
      if (inv.status === 'overdue') {
        s.overdue += inv.totalFils;
      }
      statsMap.set(inv.customerId, s);
    }

    const withStats: CustomerWithStats[] = db.customers
      .map((c) => {
        const s = statsMap.get(c.id) ?? {
          count: 0,
          billed: 0,
          paid: 0,
          outstanding: 0,
          overdue: 0,
        };
        return {
          ...c,
          invoiceCount: s.count,
          totalBilledFils: s.billed,
          totalPaidFils: s.paid,
          outstandingFils: s.outstanding,
          overdueFils: s.overdue,
        };
      })
      .filter((c) => {
        if (!search) return true;
        const hay =
          `${c.code} ${c.nameAr} ${c.nameEn} ${c.contactNameAr} ${c.contactNameEn} ${c.cityAr} ${c.cityEn} ${c.phone}`.toLowerCase();
        return hay.includes(search);
      });

    const dir = query.sortDir === 'asc' ? 1 : -1;
    const sortBy = query.sortBy ?? 'billed';
    return withStats.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.nameEn.localeCompare(b.nameEn) * dir;
        case 'outstanding':
          return (a.outstandingFils - b.outstandingFils) * dir;
        case 'invoices':
          return (a.invoiceCount - b.invoiceCount) * dir;
        case 'billed':
        default:
          return (a.totalBilledFils - b.totalBilledFils) * dir;
      }
    });
  },

  async getCustomerDetail(id: string): Promise<{
    customer: CustomerWithStats;
    invoices: EnrichedInvoice[];
  } | null> {
    await simulateNetwork();
    const db = readDb();
    const customer = db.customers.find((c) => c.id === id);
    if (!customer) return null;

    const customerInvoices = enrichInvoices(
      db.invoices.filter((inv) => inv.customerId === id),
      db.customers,
    ).sort((a, b) => b.issueDate.localeCompare(a.issueDate));

    let billed = 0;
    let paid = 0;
    let outstanding = 0;
    let overdue = 0;

    for (const inv of customerInvoices) {
      if (inv.status !== 'cancelled' && inv.status !== 'draft') {
        billed += inv.totalFils;
      }
      if (inv.status === 'paid') paid += inv.totalFils;
      if (inv.status === 'sent' || inv.status === 'overdue') outstanding += inv.totalFils;
      if (inv.status === 'overdue') overdue += inv.totalFils;
    }

    return {
      customer: {
        ...customer,
        invoiceCount: customerInvoices.length,
        totalBilledFils: billed,
        totalPaidFils: paid,
        outstandingFils: outstanding,
        overdueFils: overdue,
      },
      invoices: customerInvoices,
    };
  },

  async upsertCustomer(input: UpsertCustomerInput): Promise<Customer> {
    await simulateNetwork();
    const db = readDb();

    if (input.id) {
      const idx = db.customers.findIndex((c) => c.id === input.id);
      if (idx === -1) throw new MockApiError('Customer not found', 'NOT_FOUND');
      const updated: Customer = {
        ...db.customers[idx]!,
        ...input,
        id: input.id,
      };
      db.customers[idx] = updated;
      writeDb(db);
      return updated;
    }

    const seq = db.nextCustomerSeq;
    const customer: Customer = {
      id: `cust-${String(seq).padStart(3, '0')}`,
      code: `CUST-${String(seq).padStart(3, '0')}`,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      contactNameAr: input.contactNameAr,
      contactNameEn: input.contactNameEn,
      cityAr: input.cityAr,
      cityEn: input.cityEn,
      neighborhoodAr: input.neighborhoodAr,
      neighborhoodEn: input.neighborhoodEn,
      phone: input.phone,
      email: input.email,
      taxNumber: input.taxNumber,
      createdAt: DEMO_TODAY,
    };

    db.customers = [customer, ...db.customers];
    db.nextCustomerSeq = seq + 1;
    recordActivity(db, {
      type: 'customer_created',
      entityId: customer.id,
      entityLabel: customer.nameEn,
    });
    writeDb(db);
    return customer;
  },

  async getReportsSummary(
    range: DateRangePreset,
    grouping: ReportGrouping,
  ): Promise<ReportsSummary> {
    await simulateNetwork();
    const db = readDb();
    const start = rangeStartDate(range);

    const cashFlowSeries = computeCashFlow(db, range, grouping);
    const collectedFils = cashFlowSeries.reduce((s, c) => s + c.revenueFils, 0);
    const expensesFils = cashFlowSeries.reduce((s, c) => s + c.expensesFils, 0);
    const netCashFlowFils = collectedFils - expensesFils;

    const invoicesInRange = db.invoices.filter(
      (inv) => inv.issueDate >= start && inv.issueDate <= DEMO_TODAY,
    );
    const invoicedFils = invoicesInRange
      .filter((inv) => inv.status !== 'cancelled' && inv.status !== 'draft')
      .reduce((s, inv) => s + inv.totalFils, 0);

    const collectionRatePercent =
      invoicedFils > 0 ? Math.round((collectedFils / invoicedFils) * 1000) / 10 : 0;

    const expensesInRange = db.expenses.filter((e) => e.date >= start && e.date <= DEMO_TODAY);
    const catTotals = new Map<ExpenseCategory, number>();
    for (const exp of expensesInRange) {
      catTotals.set(exp.category, (catTotals.get(exp.category) ?? 0) + exp.amountFils);
    }
    const totalExp = expensesInRange.reduce((s, e) => s + e.amountFils, 0) || 1;
    const expensesByCategory: ExpenseBreakdownPoint[] = Array.from(catTotals.entries())
      .map(([category, amountFils]) => ({
        category,
        amountFils,
        sharePercent: Math.round((amountFils / totalExp) * 1000) / 10,
      }))
      .sort((a, b) => b.amountFils - a.amountFils);

    const statuses: InvoiceStatus[] = ['paid', 'sent', 'overdue', 'draft', 'cancelled'];
    const statusDistribution: StatusBreakdownPoint[] = statuses.map((status) => {
      const matching = invoicesInRange.filter((inv) => inv.status === status);
      return {
        status,
        count: matching.length,
        amountFils: matching.reduce((s, inv) => s + inv.totalFils, 0),
      };
    });

    const customerAgg = new Map<
      string,
      { count: number; total: number; paid: number; outstanding: number }
    >();
    for (const inv of invoicesInRange) {
      if (inv.status === 'cancelled' || inv.status === 'draft') continue;
      const cur = customerAgg.get(inv.customerId) ?? {
        count: 0,
        total: 0,
        paid: 0,
        outstanding: 0,
      };
      cur.count += 1;
      cur.total += inv.totalFils;
      if (inv.status === 'paid') cur.paid += inv.totalFils;
      if (inv.status === 'sent' || inv.status === 'overdue') cur.outstanding += inv.totalFils;
      customerAgg.set(inv.customerId, cur);
    }

    const customerById = new Map(db.customers.map((c) => [c.id, c]));
    const topCustomers: TopCustomerPoint[] = Array.from(customerAgg.entries())
      .map(([customerId, agg]) => {
        const c = customerById.get(customerId);
        return {
          customerId,
          code: c?.code ?? 'CUST-000',
          nameAr: c?.nameAr ?? '',
          nameEn: c?.nameEn ?? '',
          invoiceCount: agg.count,
          totalBilledFils: agg.total,
          paidFils: agg.paid,
          outstandingFils: agg.outstanding,
        };
      })
      .sort((a, b) => b.totalBilledFils - a.totalBilledFils)
      .slice(0, 10);

    return {
      range,
      grouping,
      totals: {
        invoicedFils,
        collectedFils,
        expensesFils,
        netCashFlowFils,
        collectionRatePercent,
      },
      cashFlowSeries,
      expensesByCategory,
      statusDistribution,
      topCustomers,
    };
  },

  async getSettings(): Promise<CompanySettings> {
    await simulateNetwork();
    return readDb().settings;
  },

  async listExpenses(query: {
    range?: DateRangePreset;
    category?: ExpenseCategory;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<Expense[]> {
    await simulateNetwork();
    const db = readDb();
    const minDate = query.range ? rangeStartDate(query.range) : '2026-01-01';
    const from = query.dateFrom && query.dateFrom > minDate ? query.dateFrom : minDate;
    const to = query.dateTo ?? DEMO_TODAY;

    return db.expenses
      .filter((e) => {
        if (query.category && e.category !== query.category) return false;
        if (e.date < from || e.date > to) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async updateSettings(next: CompanySettings): Promise<CompanySettings> {
    await simulateNetwork();
    const db = readDb();
    db.settings = next;
    recordActivity(db, {
      type: 'settings_updated',
      entityId: 'settings',
      entityLabel: next.companyNameEn,
    });
    writeDb(db);
    return next;
  },

  quickSearch(query: string): {
    invoices: EnrichedInvoice[];
    customers: Customer[];
  } {
    const db = readDb();
    const q = query.trim().toLowerCase();
    const invoices = enrichInvoices(db.invoices, db.customers)
      .filter((inv) => {
        if (!q) return true;
        return `${inv.invoiceNumber} ${inv.customerNameAr} ${inv.customerNameEn}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 6);

    const customers = db.customers
      .filter((c) => {
        if (!q) return true;
        return `${c.code} ${c.nameAr} ${c.nameEn} ${c.cityEn} ${c.cityAr}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 5);

    return { invoices, customers };
  },
};
