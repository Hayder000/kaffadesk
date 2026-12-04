import { useTranslation } from 'react-i18next';

export function App() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
        <h1 className="text-xl font-semibold">{t('app.name')}</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{t('app.tagline')}</p>
      </div>
    </main>
  );
}
