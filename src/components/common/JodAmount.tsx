import { useTranslation } from 'react-i18next';
import { formatJod } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Locale } from '@/types/domain';

export function JodAmount({
  fils,
  withCurrency = true,
  className,
}: {
  fils: number;
  withCurrency?: boolean;
  className?: string;
}) {
  const { i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';

  return (
    <bdi dir="ltr" className={cn('num-tabular inline-block whitespace-nowrap', className)}>
      {formatJod(fils, locale, { withCurrency })}
    </bdi>
  );
}
