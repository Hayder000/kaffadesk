import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      'group inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  >
    <span className="inline-flex h-6 w-11 items-center rounded-full bg-[var(--border-strong)] p-0.5 transition-colors duration-150 group-data-[state=checked]:bg-[var(--accent-primary)]">
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ltr:group-data-[state=checked]:translate-x-5 ltr:group-data-[state=unchecked]:translate-x-0 rtl:group-data-[state=checked]:-translate-x-5 rtl:group-data-[state=unchecked]:translate-x-0',
        )}
      />
    </span>
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;
