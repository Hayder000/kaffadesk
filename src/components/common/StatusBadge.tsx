import { AlertTriangle, Ban, CheckCircle2, FileText, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { InvoiceStatus } from '@/types/domain';

const STATUS_STYLES: Record<InvoiceStatus, string> = {
  paid: 'border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-text)]',
  sent: 'border-blue-200 bg-[var(--accent-soft)] text-[var(--accent-primary)] dark:border-blue-900',
  draft: 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  overdue: 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]',
  cancelled:
    'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)] line-through decoration-1',
};

const STATUS_ICONS: Record<InvoiceStatus, typeof CheckCircle2> = {
  paid: CheckCircle2,
  sent: Send,
  draft: FileText,
  overdue: AlertTriangle,
  cancelled: Ban,
};

export function StatusBadge({ status, className }: { status: InvoiceStatus; className?: string }) {
  const { t } = useTranslation();
  const Icon = STATUS_ICONS[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        STATUS_STYLES[status],
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t(`invoices.statuses.${status}`)}</span>
    </span>
  );
}
