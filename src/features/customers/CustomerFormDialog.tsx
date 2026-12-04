import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUpsertCustomerMutation } from '@/lib/mock-api/queries';
import type { Customer } from '@/types/domain';

const customerSchema = z.object({
  nameAr: z.string().min(2),
  nameEn: z.string().min(2),
  contactNameAr: z.string().min(2),
  contactNameEn: z.string().min(2),
  cityAr: z.string().min(2),
  cityEn: z.string().min(2),
  neighborhoodAr: z.string().min(2),
  neighborhoodEn: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email(),
  taxNumber: z.string().min(6),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
}) {
  const { t } = useTranslation();
  const upsertMutation = useUpsertCustomerMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      nameAr: '',
      nameEn: '',
      contactNameAr: '',
      contactNameEn: '',
      cityAr: 'عمّان',
      cityEn: 'Amman',
      neighborhoodAr: 'خلدا',
      neighborhoodEn: 'Khalda',
      phone: '+962 70 000 0250',
      email: 'accounts@example.jo',
      taxNumber: '900350120',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (customer) {
      reset({
        nameAr: customer.nameAr,
        nameEn: customer.nameEn,
        contactNameAr: customer.contactNameAr,
        contactNameEn: customer.contactNameEn,
        cityAr: customer.cityAr,
        cityEn: customer.cityEn,
        neighborhoodAr: customer.neighborhoodAr,
        neighborhoodEn: customer.neighborhoodEn,
        phone: customer.phone,
        email: customer.email,
        taxNumber: customer.taxNumber,
      });
    } else {
      reset({
        nameAr: '',
        nameEn: '',
        contactNameAr: '',
        contactNameEn: '',
        cityAr: 'عمّان',
        cityEn: 'Amman',
        neighborhoodAr: 'خلدا',
        neighborhoodEn: 'Khalda',
        phone: '+962 70 000 0250',
        email: 'accounts@example.jo',
        taxNumber: '900350120',
      });
    }
  }, [open, customer, reset]);

  const onSubmit = async (values: CustomerFormValues) => {
    await upsertMutation.mutateAsync({
      id: customer?.id,
      ...values,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('common.close')} className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {customer ? t('customers.editCustomer') : t('customers.addCustomer')}
          </DialogTitle>
          <DialogDescription>{t('customers.subtitle')}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          noValidate
        >
          <div className="space-y-1">
            <Label htmlFor="cust-name-ar">{t('customers.form.nameAr')}</Label>
            <Input
              id="cust-name-ar"
              dir="rtl"
              aria-invalid={Boolean(errors.nameAr)}
              {...register('nameAr')}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cust-name-en">{t('customers.form.nameEn')}</Label>
            <Input
              id="cust-name-en"
              dir="ltr"
              aria-invalid={Boolean(errors.nameEn)}
              {...register('nameEn')}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="cust-contact-ar">{t('customers.form.contactNameAr')}</Label>
            <Input id="cust-contact-ar" dir="rtl" {...register('contactNameAr')} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cust-contact-en">{t('customers.form.contactNameEn')}</Label>
            <Input id="cust-contact-en" dir="ltr" {...register('contactNameEn')} />
          </div>

          <div className="space-y-1">
            <Label htmlFor="cust-city-ar">{t('customers.form.cityAr')}</Label>
            <Input id="cust-city-ar" dir="rtl" {...register('cityAr')} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cust-city-en">{t('customers.form.cityEn')}</Label>
            <Input id="cust-city-en" dir="ltr" {...register('cityEn')} />
          </div>

          <div className="space-y-1">
            <Label htmlFor="cust-area-ar">{t('customers.form.neighborhoodAr')}</Label>
            <Input id="cust-area-ar" dir="rtl" {...register('neighborhoodAr')} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cust-area-en">{t('customers.form.neighborhoodEn')}</Label>
            <Input id="cust-area-en" dir="ltr" {...register('neighborhoodEn')} />
          </div>

          <div className="space-y-1">
            <Label htmlFor="cust-phone">{t('customers.form.phone')}</Label>
            <Input id="cust-phone" type="tel" inputMode="tel" dir="ltr" {...register('phone')} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cust-email">{t('customers.form.email')}</Label>
            <Input
              id="cust-email"
              type="email"
              dir="ltr"
              spellCheck={false}
              {...register('email')}
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="cust-tax">{t('customers.form.taxNumber')}</Label>
            <Input id="cust-tax" dir="ltr" {...register('taxNumber')} />
          </div>

          <div className="mt-2 flex items-center justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting || upsertMutation.isPending}>
              {isSubmitting || upsertMutation.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
