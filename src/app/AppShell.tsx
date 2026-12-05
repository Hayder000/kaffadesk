import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Footer } from '@/components/common/Footer';
import { LogoMark } from '@/components/common/LogoMark';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { CommandPaletteDialog } from '@/features/command-palette/CommandPaletteDialog';
import { setAppLocale } from '@/i18n';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/app-store';
import type { Locale, ThemeMode, UserRole } from '@/types/domain';

interface NavItemDef {
  to: '/dashboard' | '/invoices' | '/customers' | '/reports' | '/settings';
  labelKey: 'nav.dashboard' | 'nav.invoices' | 'nav.customers' | 'nav.reports' | 'nav.settings';
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItemDef[] = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/invoices', labelKey: 'nav.invoices', icon: FileText },
  { to: '/customers', labelKey: 'nav.customers', icon: Users },
  { to: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const switchRole = useAppStore((s) => s.switchRole);
  const signOut = useAppStore((s) => s.signOut);
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);
  const mobileNavOpen = useAppStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useAppStore((s) => s.setMobileNavOpen);
  const simulateApiError = useAppStore((s) => s.simulateApiError);
  const setSimulateApiError = useAppStore((s) => s.setSimulateApiError);

  const handleSignOut = () => {
    signOut();
    void navigate({ to: '/login' });
  };

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav aria-label={t('nav.menu')} className="flex flex-1 flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.to || (item.to !== '/dashboard' && pathname.startsWith(`${item.to}/`));
        return (
          <Link
            key={item.to}
            to={item.to}
            data-nav-item="true"
            onClick={onItemClick}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-10 items-center gap-2.5 rounded-md border-s-2 px-3 py-2 text-sm font-medium transition-colors duration-150',
              active
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">{t(item.labelKey)}</span>
            {item.to === '/settings' && user && user.role !== 'owner' ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  return (
    <div className="flex min-h-svh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-[var(--accent-primary)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        {t('app.skipToContent')}
      </a>

      {/* Demo mode banner */}
      <div className="no-print border-b border-[var(--demo-banner-border)] bg-[var(--demo-banner-bg)] px-3 py-1.5 text-xs text-[var(--demo-banner-text)] sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-start font-medium">{t('app.demoBanner')}</p>
          {simulateApiError ? (
            <button
              type="button"
              onClick={() => setSimulateApiError(false)}
              className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--danger-text)]"
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('app.simulatingErrorActive')}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden w-60 shrink-0 flex-col border-e border-[var(--border-default)] bg-[var(--bg-surface)] lg:flex">
          <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-default)] px-4">
            <LogoMark className="h-7 w-7 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-sm leading-tight font-bold">{t('app.name')}</div>
              <div className="truncate text-[11px] text-[var(--text-secondary)]">
                {locale === 'ar' ? 'شركة نبض للتوريدات' : 'Nabd Supplies LLC'}
              </div>
            </div>
          </div>

          {renderNavLinks()}

          {user ? (
            <div className="border-t border-[var(--border-default)] p-3">
              <div className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold">
                    {locale === 'ar' ? user.nameAr : user.nameEn}
                  </span>
                  <Badge variant="accent" className="text-[11px]">
                    {t(`roles.${user.role}`)}
                  </Badge>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                  {locale === 'ar' ? user.titleAr : user.titleEn}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="mt-2 h-8 w-full justify-start gap-2 px-2 text-xs text-[var(--text-secondary)]"
                >
                  <LogOut className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{t('nav.signOut')}</span>
                </Button>
              </div>
            </div>
          ) : null}
        </aside>

        {/* Mobile Drawer */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="start" closeLabel={t('common.close')}>
            <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-default)] px-4 pe-14">
              <LogoMark className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">{t('app.name')}</div>
                <div className="truncate text-[11px] text-[var(--text-secondary)]">
                  {t('app.tagline')}
                </div>
              </div>
            </div>
            {renderNavLinks(() => setMobileNavOpen(false))}
            {user ? (
              <div className="mt-auto border-t border-[var(--border-default)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <span className="truncate text-xs font-semibold">
                    {locale === 'ar' ? user.nameAr : user.nameEn}
                  </span>
                  <Badge variant="accent">{t(`roles.${user.role}`)}</Badge>
                </div>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  <span>{t('nav.signOut')}</span>
                </Button>
              </div>
            ) : null}
          </SheetContent>
        </Sheet>

        {/* Main workspace column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-3 backdrop-blur-sm sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label={t('nav.menu')}
                onClick={() => setMobileNavOpen(true)}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCommandOpen(true)}
                aria-label={t('nav.commandPalette')}
                className="h-9 gap-2 px-2.5 text-xs text-[var(--text-secondary)] sm:min-w-[14rem] sm:justify-between"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden truncate sm:inline">{t('nav.commandPalette')}</span>
                </span>
                <kbd className="font-mono-code hidden rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] sm:inline-block">
                  <bdi dir="ltr">Ctrl+K</bdi>
                </kbd>
              </Button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Role Switcher */}
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={t('roles.switchRole')}
                      className="h-9 gap-1.5 px-2.5 text-xs"
                    >
                      <Shield className="h-3.5 w-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
                      <span className="xs:inline hidden sm:inline">{t(`roles.${user.role}`)}</span>
                      <ChevronDown
                        className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuLabel>{t('roles.switchRole')}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {(['owner', 'accountant', 'viewer'] as UserRole[]).map((role) => (
                      <DropdownMenuItem
                        key={role}
                        onClick={() => switchRole(role)}
                        className="flex flex-col items-start gap-0.5 py-2"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-medium">{t(`roles.${role}`)}</span>
                          {user.role === role ? (
                            <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                          ) : null}
                        </div>
                        <span className="text-[11px] leading-snug text-[var(--text-secondary)]">
                          {t(`roles.${role}Desc`)}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}

              {/* Theme Switcher */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('common.themeLabel')}
                    className="h-9 w-9"
                  >
                    <ThemeIcon className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{t('common.themeLabel')}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                    <DropdownMenuItem
                      key={mode}
                      onClick={() => setTheme(mode)}
                      className="flex items-center justify-between gap-3"
                    >
                      <span>
                        {mode === 'light'
                          ? t('common.themeLight')
                          : mode === 'dark'
                            ? t('common.themeDark')
                            : t('common.themeSystem')}
                      </span>
                      {theme === mode ? (
                        <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                      ) : null}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Language Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAppLocale(locale === 'ar' ? 'en' : 'ar')}
                className="h-9 gap-1.5 px-2.5 text-xs font-medium"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('common.switchLanguage')}</span>
              </Button>
            </div>
          </header>

          <main
            id="main-content"
            className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 pb-24 sm:px-6 lg:pb-8"
          >
            <div key={pathname} className="kd-page-enter">
              {children}
            </div>
          </main>

          <Footer />
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label={t('nav.menu')}
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.to ||
            (item.to !== '/dashboard' && pathname.startsWith(`${item.to}/`));
          return (
            <Link
              key={item.to}
              to={item.to}
              data-nav-item="true"
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors',
                active
                  ? 'text-[var(--accent-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPaletteDialog />
    </div>
  );
}
