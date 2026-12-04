import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
        accent:
          'border-blue-200 bg-[var(--accent-soft)] text-[var(--accent-primary)] dark:border-blue-900',
        success: 'border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-text)]',
        warning:
          'border-[var(--demo-banner-border)] bg-[var(--demo-banner-bg)] text-[var(--demo-banner-text)]',
        danger: 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
