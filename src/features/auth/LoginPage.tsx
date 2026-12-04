import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff, Globe, Lock, Mail, Moon, Monitor, ShieldCheck, Sun } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Footer } from '@/components/common/Footer';
import { LogoMark } from '@/components/common/LogoMark';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEMO_USERS, DEMO_USER_LIST } from '@/data/auth-users';
import { setAppLocale } from '@/i18n';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/app-store';
import type { Locale, UserRole } from '@/types/domain';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';
  const navigate = useNavigate();
  const signIn = useAppStore((s) => s.signIn);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);

  const [selectedRole, setSelectedRole] = useState<UserRole>('owner');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_USERS.owner.email,
      password: DEMO_USERS.owner.password,
    },
  });

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    const demoUser = DEMO_USERS[role];
    setValue('email', demoUser.email, { shouldValidate: true });
    setValue('password', demoUser.password, { shouldValidate: true });
    setAuthError(null);
  };

  const handleQuickEnter = (role: UserRole) => {
    const demoUser = DEMO_USERS[role];
    signIn(demoUser);
    void navigate({ to: redirectTo || '/dashboard' });
  };

  const onSubmit = (values: LoginFormValues) => {
    setAuthError(null);
    const matched = DEMO_USER_LIST.find(
      (u) =>
        u.email.toLowerCase() === values.email.trim().toLowerCase() &&
        u.password === values.password,
    );
    if (!matched) {
      setAuthError(t('auth.invalidCredentials'));
      return;
    }
    signIn(matched);
    void navigate({ to: redirectTo || '/dashboard' });
  };

  const cycleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light');
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  return (
    <div className="flex min-h-svh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Demo ribbon */}
      <div className="border-b border-[var(--demo-banner-border)] bg-[var(--demo-banner-bg)] px-4 py-1.5 text-center text-xs font-medium text-[var(--demo-banner-text)]">
        {t('app.demoBanner')}
      </div>

      {/* Top header */}
      <header className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-sm leading-tight font-bold">{t('app.name')}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{t('app.tagline')}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={cycleTheme}
              aria-label={t('common.themeLabel')}
            >
              <ThemeIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAppLocale(locale === 'ar' ? 'en' : 'ar')}
              className="gap-1.5"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.switchLanguage')}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-6">
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sign-in form */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="mb-1 flex items-center justify-between gap-2">
                <Badge variant="warning">{t('app.demoBadge')}</Badge>
              </div>
              <CardTitle className="text-lg">{t('auth.title')}</CardTitle>
              <CardDescription>{t('auth.subtitle')}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="login-email">{t('auth.emailLabel')}</Label>
                  <div dir="ltr" className="relative">
                    <Mail
                      className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-email"
                      type="email"
                      dir="ltr"
                      autoComplete="username"
                      spellCheck={false}
                      placeholder={t('auth.emailPlaceholder')}
                      className="ps-9 text-left"
                      aria-invalid={Boolean(errors.email)}
                      {...register('email')}
                    />
                  </div>
                  {errors.email ? (
                    <p role="alert" className="text-xs text-[var(--danger-text)]">
                      {t('validation.invalidEmail')}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="login-password">{t('auth.passwordLabel')}</Label>
                  <div dir="ltr" className="relative">
                    <Lock
                      className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      autoComplete="current-password"
                      placeholder={t('auth.passwordPlaceholder')}
                      className="ps-9 pe-12 text-left"
                      aria-invalid={Boolean(errors.password)}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                      className="absolute end-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {errors.password ? (
                    <p role="alert" className="text-xs text-[var(--danger-text)]">
                      {t('validation.required')}
                    </p>
                  ) : null}
                </div>

                {authError ? (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]"
                  >
                    {authError}
                  </div>
                ) : null}

                <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? t('auth.signingIn') : t('auth.signInCta')}
                </Button>

                <p className="border-t border-[var(--border-default)] pt-3 text-xs text-[var(--text-secondary)]">
                  {t('auth.companySample')}
                </p>
              </form>
            </CardContent>
          </Card>

          {/* Visible Demo Credentials & Role Picker */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <CardTitle>{t('auth.credentialsTitle')}</CardTitle>
              </div>
              <CardDescription>{t('auth.rolePickerLabel')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {DEMO_USER_LIST.map((demoUser) => {
                const isSelected = selectedRole === demoUser.role;
                return (
                  <div
                    key={demoUser.id}
                    className={cn(
                      'flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition-colors sm:flex-row sm:items-center',
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectRole(demoUser.role)}
                      className="min-w-0 flex-1 cursor-pointer text-start"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {t(`roles.${demoUser.role}`)}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">
                          ({locale === 'ar' ? demoUser.nameAr : demoUser.nameEn})
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {t(`roles.${demoUser.role}Desc`)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
                        <bdi dir="ltr" className="font-mono-code">
                          {demoUser.email}
                        </bdi>
                        <bdi dir="ltr" className="font-mono-code">
                          {demoUser.password}
                        </bdi>
                      </div>
                    </button>

                    <Button
                      variant={isSelected ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleQuickEnter(demoUser.role)}
                      className="shrink-0"
                    >
                      {t('auth.quickEnter')}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
