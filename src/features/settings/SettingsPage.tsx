import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ErrorState } from '@/components/common/ErrorState';
import { DetailSkeleton } from '@/components/common/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { setAppLocale } from '@/i18n';
import {
  useResetDemoMutation,
  useSettingsQuery,
  useUpdateSettingsMutation,
} from '@/lib/mock-api/queries';
import { getPermissions } from '@/lib/permissions';
import { useAppStore } from '@/stores/app-store';
import type { Locale, ThemeMode } from '@/types/domain';

const settingsSchema = z.object({
  companyNameAr: z.string().min(2),
  companyNameEn: z.string().min(2),
  taxNumber: z.string().min(6),
  phone: z.string().min(8),
  email: z.string().email(),
  addressAr: z.string().min(4),
  addressEn: z.string().min(4),
  defaultTaxRatePercent: z.coerce.number().min(0).max(50),
  overdueAlerts: z.boolean(),
  overdueGraceDays: z.coerce.number().min(1).max(60),
  paymentToasts: z.boolean(),
  weeklyDigest: z.boolean(),
});

type SettingsInput = z.input<typeof settingsSchema>;
type SettingsParsed = z.output<typeof settingsSchema>;

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === 'en' ? 'en' : 'ar';

  const user = useAppStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const simulateApiError = useAppStore((s) => s.simulateApiError);
  const setSimulateApiError = useAppStore((s) => s.setSimulateApiError);
  const permissions = getPermissions(user?.role);

  const settingsQuery = useSettingsQuery();
  const updateMutation = useUpdateSettingsMutation();
  const resetMutation = useResetDemoMutation();
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<SettingsInput, unknown, SettingsParsed>({
    resolver: zodResolver(settingsSchema),
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    const s = settingsQuery.data;
    reset({
      companyNameAr: s.companyNameAr,
      companyNameEn: s.companyNameEn,
      taxNumber: s.taxNumber,
      phone: s.phone,
      email: s.email,
      addressAr: s.addressAr,
      addressEn: s.addressEn,
      defaultTaxRatePercent: s.defaultTaxRatePercent,
      overdueAlerts: s.notifications.overdueAlerts,
      overdueGraceDays: s.notifications.overdueGraceDays,
      paymentToasts: s.notifications.paymentToasts,
      weeklyDigest: s.notifications.weeklyDigest,
    });
  }, [settingsQuery.data, reset]);

  const onSubmit = async (data: SettingsParsed) => {
    if (!permissions.canEditSettings) return;
    await updateMutation.mutateAsync({
      companyNameAr: data.companyNameAr,
      companyNameEn: data.companyNameEn,
      taxNumber: data.taxNumber,
      phone: data.phone,
      email: data.email,
      addressAr: data.addressAr,
      addressEn: data.addressEn,
      defaultTaxRatePercent: data.defaultTaxRatePercent,
      notifications: {
        overdueAlerts: data.overdueAlerts,
        overdueGraceDays: data.overdueGraceDays,
        paymentToasts: data.paymentToasts,
        weeklyDigest: data.weeklyDigest,
      },
    });
  };

  if (settingsQuery.isLoading) {
    return <DetailSkeleton />;
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <ErrorState
        onRetry={() => void settingsQuery.refetch()}
        isRetrying={settingsQuery.isFetching}
      />
    );
  }

  const locked = !permissions.canEditSettings;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{t('settings.title')}</h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t('settings.subtitle')}</p>
        </div>
        {user ? <Badge variant="accent">{t(`roles.${user.role}`)}</Badge> : null}
      </div>

      {locked ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--demo-banner-border)] bg-[var(--demo-banner-bg)] px-4 py-3 text-xs text-[var(--demo-banner-text)]"
        >
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('settings.ownerOnlyNotice')}</span>
        </div>
      ) : null}

      {/* Local interface & demo fault simulation (editable by any role) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.preferencesSection')}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="settings-lang">{t('common.languageLabel')}</Label>
              <Select value={locale} onValueChange={(v) => setAppLocale(v as Locale)}>
                <SelectTrigger id="settings-lang">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">العربية</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-theme">{t('common.themeLabel')}</Label>
              <Select value={theme} onValueChange={(v) => setTheme(v as ThemeMode)}>
                <SelectTrigger id="settings-theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">{t('common.themeLight')}</SelectItem>
                  <SelectItem value="dark">{t('common.themeDark')}</SelectItem>
                  <SelectItem value="system">{t('common.themeSystem')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('settings.demoSection')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="sim-error-switch" className="text-sm text-[var(--text-primary)]">
                  {t('settings.simulateErrorLabel')}
                </Label>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t('settings.simulateErrorDesc')}
                </p>
              </div>
              <Switch
                id="sim-error-switch"
                checked={simulateApiError}
                onCheckedChange={setSimulateApiError}
              />
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-[var(--border-default)] pt-3 sm:flex-row sm:items-center">
              <div className="space-y-0.5">
                <div className="text-xs font-medium text-[var(--text-primary)]">
                  {t('settings.resetDataLabel')}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t('settings.resetDataDesc')}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!permissions.canResetDemo}
                onClick={() => setResetDialogOpen(true)}
                className="shrink-0 gap-1.5 text-[var(--danger-text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('settings.resetButton')}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Owner-only company & tax configuration form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>{t('settings.companySection')}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="co-name-ar">{t('settings.companyNameAr')}</Label>
              <Input id="co-name-ar" dir="rtl" disabled={locked} {...register('companyNameAr')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="co-name-en">{t('settings.companyNameEn')}</Label>
              <Input id="co-name-en" dir="ltr" disabled={locked} {...register('companyNameEn')} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="co-tax">{t('settings.taxNumber')}</Label>
              <Input id="co-tax" dir="ltr" disabled={locked} {...register('taxNumber')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="co-tax-rate">{t('settings.defaultTaxRate')}</Label>
              <Input
                id="co-tax-rate"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                max={50}
                dir="ltr"
                disabled={locked}
                {...register('defaultTaxRatePercent')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="co-phone">{t('settings.phone')}</Label>
              <Input id="co-phone" type="tel" dir="ltr" disabled={locked} {...register('phone')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="co-email">{t('settings.email')}</Label>
              <Input
                id="co-email"
                type="email"
                dir="ltr"
                spellCheck={false}
                disabled={locked}
                {...register('email')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="co-addr-ar">{t('settings.addressAr')}</Label>
              <Input id="co-addr-ar" dir="rtl" disabled={locked} {...register('addressAr')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="co-addr-en">{t('settings.addressEn')}</Label>
              <Input id="co-addr-en" dir="ltr" disabled={locked} {...register('addressEn')} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('settings.notificationsSection')}</CardTitle>
            <CardDescription>{t('settings.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="notif-overdue" className="text-sm text-[var(--text-primary)]">
                {t('settings.overdueAlerts')}
              </Label>
              <Controller
                control={control}
                name="overdueAlerts"
                render={({ field }) => (
                  <Switch
                    id="notif-overdue"
                    disabled={locked}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <Label htmlFor="notif-grace" className="text-sm text-[var(--text-primary)]">
                {t('settings.overdueGraceDays')}
              </Label>
              <Input
                id="notif-grace"
                type="number"
                inputMode="numeric"
                min={1}
                max={60}
                dir="ltr"
                disabled={locked}
                className="w-28"
                {...register('overdueGraceDays')}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="notif-toasts" className="text-sm text-[var(--text-primary)]">
                {t('settings.paymentToasts')}
              </Label>
              <Controller
                control={control}
                name="paymentToasts"
                render={({ field }) => (
                  <Switch
                    id="notif-toasts"
                    disabled={locked}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="notif-digest" className="text-sm text-[var(--text-primary)]">
                {t('settings.weeklyDigest')}
              </Label>
              <Controller
                control={control}
                name="weeklyDigest"
                render={({ field }) => (
                  <Switch
                    id="notif-digest"
                    disabled={locked}
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </CardContent>
        </Card>

        {!locked ? (
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting || updateMutation.isPending}>
              {isSubmitting || updateMutation.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        ) : null}
      </form>

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent closeLabel={t('common.close')}>
          <DialogHeader>
            <DialogTitle>{t('settings.resetConfirmTitle')}</DialogTitle>
            <DialogDescription>{t('settings.resetConfirmDesc')}</DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={resetMutation.isPending}
              onClick={() => {
                resetMutation.mutate(undefined, {
                  onSuccess: () => setResetDialogOpen(false),
                });
              }}
            >
              {t('settings.resetButton')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
