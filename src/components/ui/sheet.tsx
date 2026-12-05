import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    side?: 'start' | 'end';
    closeLabel?: string;
  }
>(({ side = 'start', className, children, closeLabel = 'Close', ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="kd-overlay-animate fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px]" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'kd-sheet-animate fixed inset-y-0 z-50 flex w-72 max-w-[85%] flex-col overflow-y-auto overscroll-contain border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl',
        side === 'start' ? 'kd-sheet-start start-0 border-e' : 'kd-sheet-end end-0 border-s',
        className,
      )}
      {...props}
    >
      <DialogPrimitive.Close
        aria-label={closeLabel}
        className="absolute end-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </DialogPrimitive.Close>
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
SheetContent.displayName = 'SheetContent';
