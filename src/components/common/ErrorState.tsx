import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export function ErrorState({
  title,
  description,
  onRetry,
  isRetrying = false,
}: {
  title?: string;
  description?: string;
  onRetry: () => void;
  isRetrying?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--danger-text)]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-[var(--danger-text)]">
        {title ?? t('errors.loadTitle')}
      </h3>
      <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
        {description ?? t('errors.loadDesc')}
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-4 gap-2"
        onClick={onRetry}
        disabled={isRetrying}
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{t('common.retry')}</span>
      </Button>
    </div>
  );
}
