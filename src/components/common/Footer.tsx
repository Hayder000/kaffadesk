import { MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Footer() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language !== 'en';
  const waText = encodeURIComponent(
    isAr
      ? 'مرحباً، أستفسر عن نظام كفّة ديسك التجريبي للفوترة.'
      : 'Hello, inquiring about the KaffaDesk invoicing demo.',
  );

  return (
    <footer className="no-print mt-auto border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-4 text-xs text-[var(--text-secondary)] sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-medium text-[var(--text-primary)]">{t('footer.credit')}</span>
          <span className="text-[var(--text-muted)]">|</span>
          <span>{t('app.demoBadge')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`https://wa.me/962700000190?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 py-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <MessageCircle
              className="h-3.5 w-3.5 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span>{t('footer.whatsappLabel')}</span>
            <bdi dir="ltr" className="font-mono-code text-[11px]">
              +962 70 000 0190
            </bdi>
          </a>
        </div>
      </div>
    </footer>
  );
}
