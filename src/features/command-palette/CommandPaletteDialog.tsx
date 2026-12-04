import { useNavigate } from '@tanstack/react-router';
import { Command } from 'cmdk';
import {
  AlertTriangle,
  BarChart3,
  FilePlus2,
  FileText,
  Globe,
  LayoutDashboard,
  Settings,
  Shield,
  SunMoon,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { setAppLocale } from '@/i18n';
import { formatJod } from '@/lib/format';
import { mockApi } from '@/lib/mock-api/client';
import { getPermissions } from '@/lib/permissions';
import { useAppStore } from '@/stores/app-store';
import type { Locale } from '@/types/domain';

export function CommandPaletteDialog() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const navigate = useNavigate();

  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);
  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const switchRole = useAppStore((s) => s.switchRole);
  const simulateApiError = useAppStore((s) => s.simulateApiError);
  const setSimulateApiError = useAppStore((s) => s.setSimulateApiError);

  const [search, setSearch] = useState('');
  const permissions = getPermissions(user?.role);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const quickResults = useMemo(() => {
    if (!open || !user) return { invoices: [], customers: [] };
    return mockApi.quickSearch(search);
  }, [open, search, user]);

  const runAction = (fn: () => void) => {
    setOpen(false);
    setSearch('');
    fn();
  };

  const cycleTheme = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
  };

  if (!user) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch('');
      }}
    >
      <DialogContent closeLabel={t('common.close')} className="max-w-xl gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">{t('nav.commandPalette')}</DialogTitle>
        <DialogDescription className="sr-only">{t('command.placeholder')}</DialogDescription>
        <Command shouldFilter={false} className="flex flex-col bg-[var(--bg-surface)]">
          <div className="flex items-center border-b border-[var(--border-default)] px-3">
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder={t('command.placeholder')}
              className="h-12 w-full bg-transparent pe-8 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none md:text-sm"
            />
          </div>
          <Command.List className="max-h-80 overflow-y-auto overscroll-contain p-2">
            <Command.Empty className="py-8 text-center text-xs text-[var(--text-secondary)]">
              {t('command.empty')}
            </Command.Empty>

            <Command.Group
              heading={t('command.groupNav')}
              className="mb-2 text-[11px] font-medium text-[var(--text-muted)] [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              <CommandItem
                icon={LayoutDashboard}
                label={t('nav.dashboard')}
                onSelect={() => runAction(() => void navigate({ to: '/dashboard' }))}
              />
              <CommandItem
                icon={FileText}
                label={t('nav.invoices')}
                onSelect={() => runAction(() => void navigate({ to: '/invoices' }))}
              />
              <CommandItem
                icon={Users}
                label={t('nav.customers')}
                onSelect={() => runAction(() => void navigate({ to: '/customers' }))}
              />
              <CommandItem
                icon={BarChart3}
                label={t('nav.reports')}
                onSelect={() => runAction(() => void navigate({ to: '/reports' }))}
              />
              <CommandItem
                icon={Settings}
                label={t('nav.settings')}
                onSelect={() => runAction(() => void navigate({ to: '/settings' }))}
              />
            </Command.Group>

            <Command.Group
              heading={t('command.groupActions')}
              className="mb-2 text-[11px] font-medium text-[var(--text-muted)] [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              {permissions.canCreateInvoice ? (
                <CommandItem
                  icon={FilePlus2}
                  label={t('command.createInvoice')}
                  onSelect={() => runAction(() => void navigate({ to: '/invoices/new' }))}
                />
              ) : null}
              <CommandItem
                icon={Globe}
                label={t('command.toggleLanguage')}
                onSelect={() => runAction(() => setAppLocale(locale === 'ar' ? 'en' : 'ar'))}
              />
              <CommandItem
                icon={SunMoon}
                label={t('command.toggleTheme')}
                onSelect={() => runAction(cycleTheme)}
              />
              <CommandItem
                icon={Shield}
                label={t('command.switchOwner')}
                onSelect={() => runAction(() => switchRole('owner'))}
              />
              <CommandItem
                icon={Shield}
                label={t('command.switchAccountant')}
                onSelect={() => runAction(() => switchRole('accountant'))}
              />
              <CommandItem
                icon={Shield}
                label={t('command.switchViewer')}
                onSelect={() => runAction(() => switchRole('viewer'))}
              />
              <CommandItem
                icon={AlertTriangle}
                label={`${t('command.toggleErrorSim')} (${simulateApiError ? 'ON' : 'OFF'})`}
                onSelect={() => runAction(() => setSimulateApiError(!simulateApiError))}
              />
            </Command.Group>

            {quickResults.invoices.length > 0 ? (
              <Command.Group
                heading={t('command.groupInvoices')}
                className="mb-2 text-[11px] font-medium text-[var(--text-muted)] [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
              >
                {quickResults.invoices.map((inv) => (
                  <Command.Item
                    key={inv.id}
                    value={`${inv.invoiceNumber} ${inv.customerNameEn} ${inv.customerNameAr}`}
                    onSelect={() =>
                      runAction(
                        () =>
                          void navigate({
                            to: '/invoices/$invoiceId',
                            params: { invoiceId: inv.id },
                          }),
                      )
                    }
                    className="flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm text-[var(--text-primary)] aria-selected:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText
                        className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />
                      <bdi dir="ltr" className="font-mono-code text-xs font-medium">
                        {inv.invoiceNumber}
                      </bdi>
                      <span className="truncate text-xs text-[var(--text-secondary)]">
                        {locale === 'ar' ? inv.customerNameAr : inv.customerNameEn}
                      </span>
                    </span>
                    <bdi dir="ltr" className="num-tabular shrink-0 text-xs font-medium">
                      {formatJod(inv.totalFils, locale)}
                    </bdi>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}

            {quickResults.customers.length > 0 ? (
              <Command.Group
                heading={t('command.groupCustomers')}
                className="text-[11px] font-medium text-[var(--text-muted)] [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
              >
                {quickResults.customers.map((c) => (
                  <Command.Item
                    key={c.id}
                    value={`${c.code} ${c.nameEn} ${c.nameAr}`}
                    onSelect={() =>
                      runAction(
                        () =>
                          void navigate({
                            to: '/customers/$customerId',
                            params: { customerId: c.id },
                          }),
                      )
                    }
                    className="flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm text-[var(--text-primary)] aria-selected:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Users
                        className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{locale === 'ar' ? c.nameAr : c.nameEn}</span>
                    </span>
                    <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                      {locale === 'ar' ? c.cityAr : c.cityEn}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CommandItem({
  icon: Icon,
  label,
  onSelect,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-[var(--text-primary)] aria-selected:bg-[var(--bg-subtle)]"
    >
      <Icon className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
      <span>{label}</span>
    </Command.Item>
  );
}
