import { DEMO_TODAY } from '@/data/seed';
import type { DateRangePreset } from '@/types/domain';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatUtcIso(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function periodToDateBounds(period: string): { dateFrom: string; dateTo: string } {
  if (period.includes('-Q')) {
    const [yearStr, qStr] = period.split('-Q');
    const year = Number(yearStr);
    const quarter = Number(qStr);
    if (year && quarter >= 1 && quarter <= 4) {
      const startMonth = (quarter - 1) * 3;
      const start = new Date(Date.UTC(year, startMonth, 1));
      const end = new Date(Date.UTC(year, startMonth + 3, 0));
      return {
        dateFrom: formatUtcIso(start),
        dateTo: formatUtcIso(end),
      };
    }
  }

  const [yearStr, monthStr] = period.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (year && month >= 1 && month <= 12) {
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 0));
    return {
      dateFrom: formatUtcIso(start),
      dateTo: formatUtcIso(end),
    };
  }

  return presetToDateBounds('12m');
}

export function presetToDateBounds(range: DateRangePreset): { dateFrom: string; dateTo: string } {
  const daysBack = range === '30d' ? 30 : range === '90d' ? 90 : range === '6m' ? 180 : 365;
  const end = new Date(`${DEMO_TODAY}T12:00:00Z`);
  const start = new Date(end.getTime() - daysBack * 86_400_000);
  return {
    dateFrom: formatUtcIso(start),
    dateTo: DEMO_TODAY,
  };
}

export type CashFlowDrillTarget =
  | {
      kind: 'invoices';
      search: {
        status: 'paid';
        dateFrom: string;
        dateTo: string;
        dateBasis: 'paid';
      };
    }
  | {
      kind: 'expenses';
      filter: {
        period: string;
        dateFrom: string;
        dateTo: string;
      };
    };

export function buildCashFlowDrillTarget(
  period: string,
  series: 'revenue' | 'expenses',
): CashFlowDrillTarget {
  const { dateFrom, dateTo } = periodToDateBounds(period);
  if (series === 'revenue') {
    return {
      kind: 'invoices',
      search: {
        status: 'paid',
        dateFrom,
        dateTo,
        dateBasis: 'paid',
      },
    };
  }
  return {
    kind: 'expenses',
    filter: { period, dateFrom, dateTo },
  };
}
