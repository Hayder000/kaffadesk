import type { Locale } from '@/types/domain';

export function jodToFils(jod: number): number {
  if (!Number.isFinite(jod)) return 0;
  return Math.round(jod * 1000);
}

export function filsToJod(fils: number): number {
  return fils / 1000;
}

export function computeLineTotalFils(quantity: number, unitPriceFils: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPriceFils)) return 0;
  return Math.round(quantity * unitPriceFils);
}

export function computeInvoiceTotals(
  items: ReadonlyArray<{ quantity: number; unitPriceFils: number }>,
  taxRatePercent: number,
): { subtotalFils: number; taxFils: number; totalFils: number } {
  const subtotalFils = items.reduce(
    (sum, item) => sum + computeLineTotalFils(item.quantity, item.unitPriceFils),
    0,
  );
  const taxFils = Math.round((subtotalFils * taxRatePercent) / 100);
  const totalFils = subtotalFils + taxFils;
  return { subtotalFils, taxFils, totalFils };
}

export function formatJod(
  fils: number,
  locale: Locale,
  options: { withCurrency?: boolean } = {},
): string {
  const { withCurrency = true } = options;
  const formatter = new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
    numberingSystem: 'latn',
  });
  const formatted = formatter.format(filsToJod(fils));
  if (!withCurrency) return formatted;
  return locale === 'ar' ? `${formatted} د.أ` : `${formatted} JOD`;
}

export function formatNumber(value: number, locale: Locale, decimals = 0): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    numberingSystem: 'latn',
  }).format(value);
}

export function formatDate(
  isoDate: string,
  locale: Locale,
  style: 'short' | 'medium' = 'medium',
): string {
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00Z` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
    year: 'numeric',
    month: style === 'short' ? '2-digit' : 'short',
    day: '2-digit',
    numberingSystem: 'latn',
  }).format(parsed);
}

export function formatPeriodLabel(period: string, locale: Locale, includeYear = false): string {
  if (period.includes('-Q')) {
    const [year, qPart] = period.split('-Q');
    return locale === 'ar' ? `ر${qPart ?? ''} ${year ?? ''}` : `Q${qPart ?? ''} ${year ?? ''}`;
  }
  const [yearStr, monthStr] = period.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return period;
  const date = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
    month: 'short',
    ...(includeYear ? { year: '2-digit' } : {}),
    numberingSystem: 'latn',
  }).format(date);
}

export function formatCompactJodAxis(jod: number, locale: Locale): string {
  const abs = Math.abs(jod);
  if (abs >= 1000) {
    const kVal = Math.round(jod / 1000);
    const formatted = formatNumber(kVal, locale, 0);
    return locale === 'ar' ? `${formatted} ألف` : `${formatted}k`;
  }
  return formatNumber(Math.round(jod), locale, 0);
}
