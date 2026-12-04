import type * as React from 'react';
import { useTranslation } from 'react-i18next';
import { formatJod } from '@/lib/format';
import type { Locale } from '@/types/domain';

export function RtlChartContainer({
  heightClass = 'h-64 sm:h-72',
  legend,
  children,
}: {
  heightClass?: string;
  legend?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      {legend ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">{legend}</div>
      ) : null}
      <div dir="ltr" className={`w-full min-w-0 ${heightClass}`}>
        {children}
      </div>
    </div>
  );
}

export interface ChartTooltipItem {
  name?: string | number;
  value?: unknown;
  color?: string;
  dataKey?: unknown;
}

export function JodChartTooltip({
  active,
  payload,
  label,
  formatLabel,
}: {
  active?: boolean;
  payload?: ReadonlyArray<ChartTooltipItem>;
  label?: string | number;
  formatLabel?: (label: string) => string;
}) {
  const { i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';

  if (!active || !payload || payload.length === 0) return null;

  const displayLabel =
    label !== undefined ? (formatLabel ? formatLabel(String(label)) : String(label)) : '';

  return (
    <div
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className="min-w-[11rem] rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] shadow-md"
    >
      {displayLabel ? (
        <p className="mb-1.5 border-b border-[var(--border-default)] pb-1 font-semibold">
          {displayLabel}
        </p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const numVal = typeof entry.value === 'number' ? entry.value : Number(entry.value ?? 0);
          const fils = Number.isFinite(numVal) ? Math.round(numVal * 1000) : 0;
          return (
            <div
              key={
                typeof entry.dataKey === 'string' || typeof entry.dataKey === 'number'
                  ? String(entry.dataKey)
                  : String(idx)
              }
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: entry.color ?? 'var(--accent-primary)' }}
                />
                <span>{entry.name !== undefined ? String(entry.name) : ''}</span>
              </span>
              <bdi dir="ltr" className="num-tabular font-medium text-[var(--text-primary)]">
                {formatJod(fils, locale)}
              </bdi>
            </div>
          );
        })}
      </div>
    </div>
  );
}
